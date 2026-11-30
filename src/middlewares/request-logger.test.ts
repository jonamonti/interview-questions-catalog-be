import { EventEmitter } from "node:events";
import requestLogger from "./request-logger";

let mockNodeEnv = "development";
jest.mock("../config", () => ({
  get NODE_ENV() {
    return mockNodeEnv;
  },
}));

const run = (headers: Record<string, string> = {}) => {
  const res = Object.assign(new EventEmitter(), { statusCode: 200 });
  const next = jest.fn();
  requestLogger(
    {
      method: "GET",
      originalUrl: "/api/x",
      ip: "203.0.113.7",
      headers,
    } as never,
    res as never,
    next,
  );
  res.emit("finish");
  return next;
};

beforeEach(() => jest.clearAllMocks());

describe("requestLogger", () => {
  it("logs the method, url, status, duration and client address when the response finishes", () => {
    // ARRANGE
    mockNodeEnv = "development";
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);

    // ACT
    const next = run();

    // ASSERT
    expect(next).toHaveBeenCalledWith();
    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(
        /^GET \/api\/x 200 \d+ms ip=203\.0\.113\.7 xff=""$/,
      ),
    );
    log.mockRestore();
  });

  it("logs the X-Forwarded-For chain when there is one", () => {
    // ARRANGE
    mockNodeEnv = "development";
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);

    // ACT
    run({ "x-forwarded-for": "198.51.100.1, 203.0.113.7" });

    // ASSERT
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('xff="198.51.100.1, 203.0.113.7"'),
    );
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
