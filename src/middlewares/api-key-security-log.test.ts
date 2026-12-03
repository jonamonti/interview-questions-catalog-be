import apiKey from "./api-key";
import { logger } from "../utils/logger";

jest.mock("../utils/logger", () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const request = (key?: string) =>
  ({
    header: jest.fn().mockReturnValue(key),
    method: "POST",
    originalUrl: "/api/questions?x=1",
    ip: "203.0.113.7",
    requestId: "req-1234567",
  }) as never;

beforeEach(() => jest.clearAllMocks());

describe("apiKey - security log and audit mark", () => {
  it("logs security.auth_failed for a wrong key, without the key", () => {
    // ACT
    expect(() =>
      apiKey(
        request("wrong-key-value-123"),
        { locals: {} } as never,
        jest.fn(),
      ),
    ).toThrow();

    // ASSERT
    expect(logger.warn).toHaveBeenCalledWith("security.auth_failed", {
      requestId: "req-1234567",
      method: "POST",
      path: "/api/questions",
      ip: "203.0.113.7",
      reason: "wrong_key",
    });
    expect(JSON.stringify(jest.mocked(logger.warn).mock.calls)).not.toContain(
      "wrong-key-value-123",
    );
  });

  it("says when the key is missing", () => {
    // ACT
    expect(() =>
      apiKey(request(undefined), { locals: {} } as never, jest.fn()),
    ).toThrow();

    // ASSERT
    expect(logger.warn).toHaveBeenCalledWith(
      "security.auth_failed",
      expect.objectContaining({ reason: "missing_key" }),
    );
  });

  it("marks a request with the right key as authenticated and logs nothing", () => {
    // ARRANGE
    const res = { locals: {} as Record<string, unknown> };
    const next = jest.fn();

    // ACT
    apiKey(request("test-api-key"), res as never, next);

    // ASSERT
    expect(res.locals.authenticated).toBe(true);
    expect(next).toHaveBeenCalledWith();
    expect(logger.warn).not.toHaveBeenCalled();
  });
});
