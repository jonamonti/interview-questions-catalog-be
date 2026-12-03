import { EventEmitter } from "node:events";
import requestLogger from "./request-logger";

let mockNodeEnv = "development";
jest.mock("../config", () => ({
  get NODE_ENV() {
    return mockNodeEnv;
  },
}));

const run = (
  headers: Record<string, string> = {},
  url = "/api/x",
  requestId = "req-1234567",
) => {
  const res = Object.assign(new EventEmitter(), { statusCode: 200 });
  const next = jest.fn();
  requestLogger(
    {
      method: "GET",
      originalUrl: url,
      ip: "203.0.113.7",
      requestId,
      headers,
    } as never,
    res as never,
    next,
  );
  res.emit("finish");
  return next;
};

const loggedLine = (log: jest.SpyInstance) => JSON.parse(log.mock.calls[0][0]);

beforeEach(() => jest.clearAllMocks());

describe("requestLogger", () => {
  it("logs one JSON line with the request id, method, path, status, duration and client address", () => {
    // ARRANGE
    mockNodeEnv = "development";
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);

    // ACT
    const next = run();

    // ASSERT
    expect(next).toHaveBeenCalledWith();
    expect(log).toHaveBeenCalledTimes(1);
    expect(loggedLine(log)).toMatchObject({
      level: "info",
      event: "http.request",
      requestId: "req-1234567",
      method: "GET",
      path: "/api/x",
      status: 200,
      ip: "203.0.113.7",
      xff: "",
    });
    expect(typeof loggedLine(log).durationMs).toBe("number");
    log.mockRestore();
  });

  it("logs the X-Forwarded-For chain when there is one", () => {
    // ARRANGE
    mockNodeEnv = "development";
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);

    // ACT
    run({ "x-forwarded-for": "198.51.100.1, 203.0.113.7" });

    // ASSERT
    expect(loggedLine(log).xff).toBe("198.51.100.1, 203.0.113.7");
    log.mockRestore();
  });

  it("leaves the query string out of the log", () => {
    // ARRANGE
    mockNodeEnv = "development";
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);

    // ACT
    run({}, "/api/questions?q=what+i+searched&tags=js");

    // ASSERT
    expect(loggedLine(log).path).toBe("/api/questions");
    expect(JSON.stringify(loggedLine(log))).not.toContain("searched");
    log.mockRestore();
  });

  it("never logs headers such as the API key", () => {
    // ARRANGE
    mockNodeEnv = "development";
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);

    // ACT
    run({ "x-api-key": "super-secret-key-value", authorization: "Bearer abc" });

    // ASSERT
    const text = String(log.mock.calls[0][0]);
    expect(text).not.toContain("super-secret-key-value");
    expect(text).not.toContain("Bearer");
    log.mockRestore();
  });

  it("stays silent in the test environment", () => {
    // ARRANGE
    mockNodeEnv = "test";
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);

    // ACT
    const next = run();

    // ASSERT
    expect(next).toHaveBeenCalledWith();
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
