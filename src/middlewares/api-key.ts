import type { RequestHandler } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import { API_KEY, API_KEY_PREVIOUS } from "../config";
import { AppError } from "../utils/app-error";
import { httpStatus } from "../constants/http-status.constants";
import { errorCode } from "../constants/error-codes.constants";

const hash = (value: string) => createHash("sha256").update(value).digest();
const acceptedKeyHashes = [API_KEY, API_KEY_PREVIOUS]
  .filter((key): key is string => key !== undefined)
  .map(hash);

const apiKey: RequestHandler = (req, _res, next) => {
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
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      errorCode.UNAUTHORIZED,
      "Invalid or missing API Key",
    );
  }

  next();
};

export default apiKey;
