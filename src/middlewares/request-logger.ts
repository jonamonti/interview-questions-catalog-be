import type { RequestHandler } from "express";
import { logger } from "../utils/logger";
import { requestPath } from "../utils/request-path";

const requestLogger: RequestHandler = (req, res, next) => {
  const startedAt = Date.now();
  res.on("finish", () => {
    // `ip` is the address the rate limits use (it depends on TRUST_PROXY);
    // `xff` is the raw X-Forwarded-For chain, to check how many proxies sit in
    // front of the API. The query string is left out on purpose.
    logger.info("http.request", {
      requestId: req.requestId,
      method: req.method,
      path: requestPath(req),
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
      ip: req.ip,
      xff: req.headers["x-forwarded-for"] ?? "",
    });
  });
  next();
};

export default requestLogger;
