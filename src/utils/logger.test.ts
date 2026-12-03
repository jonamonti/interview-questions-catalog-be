import { logger, serializeError } from "./logger";

let mockNodeEnv = "development";
jest.mock("../config", () => ({
  get NODE_ENV() {
    return mockNodeEnv;
  },
  API_KEY: "the-current-api-key-0123456789",
  API_KEY_PREVIOUS: "the-old-api-key-9876543210",
  DATABASE_URL: "postgresql://app:db-password-xyz@host.example/db",
}));

const lastLine = (spy: jest.SpyInstance) =>
  String(spy.mock.calls[spy.mock.calls.length - 1][0]);

beforeEach(() => {
  mockNodeEnv = "development";
  jest.spyOn(console, "log").mockImplementation(() => undefined);
  jest.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => jest.restoreAllMocks());

describe("logger", () => {
  it("writes one JSON object per line with the level, the time and the event", () => {
    // ACT
    logger.info("http.request", { requestId: "r1", status: 200 });

    // ASSERT
    expect(console.log).toHaveBeenCalledTimes(1);
    const entry = JSON.parse(lastLine(console.log as never));
    expect(entry).toMatchObject({
      level: "info",
      event: "http.request",
      requestId: "r1",
      status: 200,
    });
    expect(new Date(entry.time).toString()).not.toBe("Invalid Date");
  });

  it("sends warnings to stdout and errors to stderr", () => {
    // ACT
    logger.warn("security.auth_failed");
    logger.error("http.error");

    // ASSERT
    expect(JSON.parse(lastLine(console.log as never)).level).toBe("warn");
    expect(JSON.parse(lastLine(console.error as never)).level).toBe("error");
  });

  it("replaces the API keys and the database password wherever they appear", () => {
    // ACT
    logger.error("http.error", {
      error: {
        message:
          "failed with key the-current-api-key-0123456789 and the-old-api-key-9876543210 on db-password-xyz",
      },
    });

    // ASSERT
    const line = lastLine(console.error as never);
    expect(line).not.toContain("the-current-api-key-0123456789");
    expect(line).not.toContain("the-old-api-key-9876543210");
    expect(line).not.toContain("db-password-xyz");
    expect(line).toContain("[redacted]");
  });

  it("is silent in the test environment", () => {
    // ARRANGE
    mockNodeEnv = "test";

    // ACT
    logger.info("anything");
    logger.error("anything");

    // ASSERT
    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});

describe("serializeError", () => {
  it("keeps the name, the message, the stack and the code of an Error", () => {
    // ARRANGE
    const error = Object.assign(new TypeError("bad"), { code: "E_BAD" });

    // ACT & ASSERT
    expect(serializeError(error)).toEqual({
      name: "TypeError",
      message: "bad",
      stack: error.stack,
      code: "E_BAD",
    });
  });

  it("turns anything else into a message", () => {
    // ACT & ASSERT
    expect(serializeError("a string")).toEqual({ message: "a string" });
  });
});
