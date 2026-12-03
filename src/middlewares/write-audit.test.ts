import { EventEmitter } from "node:events";
import writeAudit from "./write-audit";
import { logger } from "../utils/logger";

jest.mock("../utils/logger", () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const run = (
  method: string,
  locals: Record<string, unknown>,
  status = 201,
  url = "/api/questions/7?x=1",
) => {
  const res = Object.assign(new EventEmitter(), { statusCode: status, locals });
  const next = jest.fn();
  writeAudit(
    {
      method,
      originalUrl: url,
      ip: "203.0.113.7",
      requestId: "req-1234567",
    } as never,
    res as never,
    next,
  );
  res.emit("finish");
  return next;
};

beforeEach(() => jest.clearAllMocks());

describe("writeAudit", () => {
  it("logs an authenticated write: method, path, id, result and address", () => {
    // ACT
    const next = run(
      "POST",
      { authenticated: true, resourceId: 33 },
      201,
      "/api/questions",
    );

    // ASSERT
    expect(next).toHaveBeenCalledWith();
    expect(logger.info).toHaveBeenCalledWith("security.write", {
      requestId: "req-1234567",
      method: "POST",
      path: "/api/questions",
      id: 33,
      status: 201,
      ok: true,
      ip: "203.0.113.7",
    });
  });

  it.each(["PATCH", "DELETE"])(
    "logs a %s and drops the query string",
    (method) => {
      // ACT
      run(method, { authenticated: true }, 200);

      // ASSERT
      expect(logger.info).toHaveBeenCalledWith(
        "security.write",
        expect.objectContaining({ method, path: "/api/questions/7" }),
      );
    },
  );

  it("marks a write that failed after the key check as not ok", () => {
    // ACT
    run("POST", { authenticated: true }, 400, "/api/questions");

    // ASSERT
    expect(logger.info).toHaveBeenCalledWith(
      "security.write",
      expect.objectContaining({ status: 400, ok: false }),
    );
  });

  it("does not log a write that never passed the key check (that is security.auth_failed)", () => {
    // ACT
    run("POST", {}, 401, "/api/questions");

    // ASSERT
    expect(logger.info).not.toHaveBeenCalled();
  });

  it.each(["GET", "HEAD", "OPTIONS"])("does not log a %s", (method) => {
    // ACT
    run(method, { authenticated: true }, 200);

    // ASSERT
    expect(logger.info).not.toHaveBeenCalled();
  });
});
