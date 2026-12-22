import express from "express";
import request from "supertest";
import createOriginLock from "./origin-lock";
import errorHandler from "./error-handler";
import { logger } from "../utils/logger";

jest.mock("../utils/logger", () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
  serializeError: (error: unknown) => ({ message: String(error) }),
}));

const secret =
  "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";

const buildApp = () => {
  const app = express();
  app.use((req, _res, next) => {
    req.requestId = "req-1234567";
    next();
  });
  app.use(createOriginLock(secret));
  app.get("/api/health", (_req, res) => void res.json({ ok: true }));
  app.get("/api/health/live", (_req, res) => void res.json({ ok: true }));
  app.get("/api/health/other", (_req, res) => void res.json({ ok: true }));
  app.get("/api/questions", (_req, res) => void res.json({ ok: true }));
  app.post("/api/questions", (_req, res) => void res.status(201).json({}));
  app.use(errorHandler);
  return app;
};

beforeEach(() => jest.clearAllMocks());

describe("origin lock", () => {
  it("answers a request that carries the secret", async () => {
    // ACT
    const response = await request(buildApp())
      .get("/api/questions")
      .set("x-origin-secret", secret);

    // ASSERT
    expect(response.status).toBe(200);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it("lets writes through when they carry the secret", async () => {
    // ACT
    const response = await request(buildApp())
      .post("/api/questions")
      .set("x-origin-secret", secret);

    // ASSERT
    expect(response.status).toBe(201);
  });

  it("answers 403 without the secret, in the standard error format", async () => {
    // ACT
    const response = await request(buildApp()).get("/api/questions");

    // ASSERT
    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      success: false,
      message: "Requests must come through the official address",
      error: { code: "FORBIDDEN" },
    });
  });

  it("answers 403 for a wrong secret, and the answer is the same", async () => {
    // ACT
    const missing = await request(buildApp()).get("/api/questions");
    const wrong = await request(buildApp())
      .get("/api/questions")
      .set("x-origin-secret", "not-the-secret");

    // ASSERT
    expect(wrong.status).toBe(403);
    expect(wrong.body).toEqual(missing.body);
  });

  it("blocks a write without the secret even with no other credentials", async () => {
    // ACT
    const response = await request(buildApp()).post("/api/questions");

    // ASSERT
    expect(response.status).toBe(403);
  });

  it("leaves the health check open, for the host's own checks", async () => {
    // ACT
    const response = await request(buildApp()).get("/api/health");

    // ASSERT
    expect(response.status).toBe(200);
  });

  it("leaves the live check open too, and only the two health paths", async () => {
    // ACT
    const live = await request(buildApp()).get("/api/health/live");
    const other = await request(buildApp()).get("/api/health/other");

    // ASSERT
    expect(live.status).toBe(200);
    expect(other.status).toBe(403);
  });

  it("does not let a query string open the exempt path", async () => {
    // ACT
    const response = await request(buildApp()).get(
      "/api/questions?x=/api/health",
    );

    // ASSERT
    expect(response.status).toBe(403);
  });

  it("logs the block with the reason and never the secret", async () => {
    // ACT
    await request(buildApp()).get("/api/questions");
    await request(buildApp())
      .get("/api/questions")
      .set("x-origin-secret", "guess-123");

    // ASSERT
    expect(logger.warn).toHaveBeenNthCalledWith(
      1,
      "security.origin_blocked",
      expect.objectContaining({
        requestId: "req-1234567",
        path: "/api/questions",
        reason: "missing_secret",
      }),
    );
    expect(logger.warn).toHaveBeenNthCalledWith(
      2,
      "security.origin_blocked",
      expect.objectContaining({ reason: "wrong_secret" }),
    );
    const logged = JSON.stringify(jest.mocked(logger.warn).mock.calls);
    expect(logged).not.toContain(secret);
    expect(logged).not.toContain("guess-123");
  });
});
