import { EventEmitter } from "node:events";
import { registerProcessHandlers } from "./shutdown";
import { logger } from "./utils/logger";

jest.mock("./utils/logger", () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
  serializeError: (error: unknown) => ({ message: String(error) }),
}));

// A server whose close() calls back only when the test says the last request
// has ended
const setup = (options: { disconnect?: () => Promise<void> } = {}) => {
  const proc = Object.assign(new EventEmitter(), { exit: jest.fn() });
  let finishRequests: (error?: Error) => void = () => undefined;
  const server = {
    close: jest.fn((callback: (error?: Error) => void) => {
      finishRequests = callback;
    }),
    closeIdleConnections: jest.fn(),
  };
  const disconnect =
    options.disconnect ?? jest.fn().mockResolvedValue(undefined);
  const shutdown = registerProcessHandlers({
    server: server as never,
    disconnect,
    timeoutMs: 5000,
    proc: proc as never,
  });
  return {
    proc,
    server,
    disconnect,
    shutdown,
    finishRequests: (e?: Error) => finishRequests(e),
  };
};

const flush = () => new Promise((resolve) => setImmediate(resolve));

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ doNotFake: ["setImmediate"] });
});

afterEach(() => jest.useRealTimers());

describe("registerProcessHandlers - SIGTERM", () => {
  it("stops accepting connections, waits for the requests in flight, closes the database and exits 0", async () => {
    // ARRANGE
    const { proc, server, disconnect, finishRequests } = setup();

    // ACT
    proc.emit("SIGTERM");

    // ASSERT: stopping has started, but nothing has ended yet
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(server.closeIdleConnections).toHaveBeenCalledTimes(1);
    expect(disconnect).not.toHaveBeenCalled();
    expect(proc.exit).not.toHaveBeenCalled();

    // ACT: the last request ends
    finishRequests();
    await flush();

    // ASSERT
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(proc.exit).toHaveBeenCalledWith(0);
    expect(logger.info).toHaveBeenCalledWith(
      "process.shutdown",
      expect.objectContaining({ reason: "SIGTERM", exitCode: 0 }),
    );
    expect(logger.info).toHaveBeenCalledWith("process.stopped", {
      exitCode: 0,
    });
  });

  it("also stops cleanly on SIGINT", async () => {
    // ARRANGE
    const { proc, finishRequests } = setup();

    // ACT
    proc.emit("SIGINT");
    finishRequests();
    await flush();

    // ASSERT
    expect(proc.exit).toHaveBeenCalledWith(0);
  });

  it("does nothing the second time it is asked", async () => {
    // ARRANGE
    const { proc, server, finishRequests } = setup();

    // ACT
    proc.emit("SIGTERM");
    proc.emit("SIGTERM");
    proc.emit("SIGINT");
    finishRequests();
    await flush();

    // ASSERT
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(proc.exit).toHaveBeenCalledTimes(1);
  });

  it("exits 1 anyway when the requests do not finish in time", async () => {
    // ARRANGE
    const { proc } = setup();

    // ACT
    proc.emit("SIGTERM");
    jest.advanceTimersByTime(5000);

    // ASSERT
    expect(proc.exit).toHaveBeenCalledWith(1);
    expect(logger.error).toHaveBeenCalledWith(
      "process.shutdown_forced",
      expect.objectContaining({ reason: "SIGTERM" }),
    );
  });

  it("does not force the exit when everything ended in time", async () => {
    // ARRANGE
    const { proc, finishRequests } = setup();

    // ACT
    proc.emit("SIGTERM");
    finishRequests();
    await flush();
    jest.advanceTimersByTime(60_000);

    // ASSERT
    expect(proc.exit).toHaveBeenCalledTimes(1);
    expect(proc.exit).toHaveBeenCalledWith(0);
  });

  it("exits 1 and says so when closing the database fails", async () => {
    // ARRANGE
    const { proc, finishRequests } = setup({
      disconnect: jest.fn().mockRejectedValue(new Error("db down")),
    });

    // ACT
    proc.emit("SIGTERM");
    finishRequests();
    await flush();

    // ASSERT
    expect(logger.error).toHaveBeenCalledWith(
      "process.disconnect_failed",
      expect.anything(),
    );
    expect(proc.exit).toHaveBeenCalledWith(1);
  });

  it("exits 1 when the server fails to close", async () => {
    // ARRANGE
    const { proc, finishRequests } = setup();

    // ACT
    proc.emit("SIGTERM");
    finishRequests(new Error("not running"));
    await flush();

    // ASSERT
    expect(logger.error).toHaveBeenCalledWith(
      "process.close_failed",
      expect.anything(),
    );
    expect(proc.exit).toHaveBeenCalledWith(1);
  });
});

describe("registerProcessHandlers - crashes", () => {
  it("logs an unhandled rejection with its error, then stops cleanly with exit 1", async () => {
    // ARRANGE
    const { proc, finishRequests, disconnect } = setup();

    // ACT
    proc.emit("unhandledRejection", new Error("forgotten promise"));
    finishRequests();
    await flush();

    // ASSERT
    expect(logger.error).toHaveBeenCalledWith(
      "process.unhandled_rejection",
      expect.objectContaining({ error: expect.anything() }),
    );
    expect(disconnect).toHaveBeenCalled();
    expect(proc.exit).toHaveBeenCalledWith(1);
  });

  it("logs an uncaught exception with its error, then stops cleanly with exit 1", async () => {
    // ARRANGE
    const { proc, finishRequests } = setup();

    // ACT
    proc.emit("uncaughtException", new Error("boom"));
    finishRequests();
    await flush();

    // ASSERT
    expect(logger.error).toHaveBeenCalledWith(
      "process.uncaught_exception",
      expect.objectContaining({ error: expect.anything() }),
    );
    expect(proc.exit).toHaveBeenCalledWith(1);
  });
});
