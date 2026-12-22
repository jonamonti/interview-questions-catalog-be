import type { RequestHandler } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import { AppError } from "../utils/app-error";
import { httpStatus } from "../constants/http-status.constants";
import { errorCode } from "../constants/error-codes.constants";
import { logger } from "../utils/logger";
import { requestPath } from "../utils/request-path";

export const ORIGIN_SECRET_HEADER = "x-origin-secret";
// The host's own health check calls the service directly, without the CDN. Both
// health paths are open: /api/health (with the database) and /api/health/live
// (without it).
export const ORIGIN_LOCK_EXEMPT_PATHS: readonly string[] = [
  "/api/health",
  "/api/health/live",
];

const hash = (value: string) => createHash("sha256").update(value).digest();

// Refuses every request that did not come through the CDN, so the CDN's
// protections (WAF, bot rules, edge rate limits) cannot be skipped by calling
// the host address directly. The CDN adds the secret header to every request it
// forwards. The comparison is constant-time, the answer never says why, and the
// secret is never logged.
const createOriginLock = (secret: string): RequestHandler => {
  const expected = hash(secret);
  return (req, _res, next) => {
    if (ORIGIN_LOCK_EXEMPT_PATHS.includes(requestPath(req))) return next();

    const provided = req.header(ORIGIN_SECRET_HEADER);
    const isValid =
      provided !== undefined &&
      provided !== "" &&
      timingSafeEqual(hash(provided), expected);
    if (isValid) return next();

    logger.warn("security.origin_blocked", {
      requestId: req.requestId,
      method: req.method,
      path: requestPath(req),
      ip: req.ip,
      reason: provided ? "wrong_secret" : "missing_secret",
    });
    throw new AppError(
      httpStatus.FORBIDDEN,
      errorCode.FORBIDDEN,
      "Requests must come through the official address",
    );
  };
};

export default createOriginLock;
