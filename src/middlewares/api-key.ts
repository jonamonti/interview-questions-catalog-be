import type { RequestHandler } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import { API_KEY, API_KEY_PREVIOUS } from "../config";
import { AppError } from "../utils/app-error";
import { httpStatus } from "../constants/http-status.constants";
import { errorCode } from "../constants/error-codes.constants";
import { logger } from "../utils/logger";
import { requestPath } from "../utils/request-path";

const hash = (value: string) => createHash("sha256").update(value).digest();
const acceptedKeyHashes = [API_KEY, API_KEY_PREVIOUS]
  .filter((key): key is string => key !== undefined)
  .map(hash);

const apiKey: RequestHandler = (req, res, next) => {
  const providedKey = req.header("x-api-key");
  // Every accepted key is compared (no early exit), so the time taken does not
  // tell which of the two a guess was closer to. Hashes have the same length,
  // which timingSafeEqual needs.
  const isValid =
    providedKey !== undefined &&
    providedKey !== "" &&
    acceptedKeyHashes
      .map((expected) => timingSafeEqual(hash(providedKey), expected))
      .some(Boolean);

  if (!isValid) {
    // Never the key that was sent, only whether there was one
    logger.warn("security.auth_failed", {
      requestId: req.requestId,
      method: req.method,
      path: requestPath(req),
      ip: req.ip,
      reason: providedKey ? "wrong_key" : "missing_key",
    });
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      errorCode.UNAUTHORIZED,
      "Invalid or missing API Key",
    );
  }

  // Lets the write audit know this write was authenticated
  res.locals.authenticated = true;
  next();
};

export default apiKey;
