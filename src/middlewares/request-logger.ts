import type { RequestHandler } from "express";
import { NODE_ENV } from "../config";

const requestLogger: RequestHandler = (req, res, next) => {
  if (NODE_ENV === "test") {
    next();
    return;
  }
  const startedAt = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - startedAt;
    // `ip` is the address the rate limits use (it depends on TRUST_PROXY);
    // `xff` is the raw X-Forwarded-For chain, to check how many proxies sit in
    // front of the API.
    const forwarded = req.headers["x-forwarded-for"] ?? "";
    console.log(
      `${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms ip=${req.ip} xff="${forwarded}"`,
    );
  });
  next();
};

export default requestLogger;
