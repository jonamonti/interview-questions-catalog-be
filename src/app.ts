import express from "express";
import errorHandler from "./middlewares/error-handler";
import apiRoutes from "./api.routes";
import requestLogger from "./middlewares/request-logger";
import requestId from "./middlewares/request-id";
import writeAudit from "./middlewares/write-audit";
import notFoundHandler from "./middlewares/not-found";
import cors from "cors";
import helmet from "helmet";
import { CORS_ORIGINS, ORIGIN_SECRET, TRUST_PROXY } from "./config";
import createOriginLock from "./middlewares/origin-lock";
import { SECURITY_TXT } from "./security-txt";
import {
  authFailureLimiter,
  globalLimiter,
  writeLimiter,
} from "./middlewares/rate-limit";

const app = express();

// Behind a reverse proxy, the client address comes from X-Forwarded-For.
app.set("trust proxy", TRUST_PROXY);

// The id comes first: every log line and every response carries it
app.use(requestId);
app.use(requestLogger);
// Security headers on every response, errors included; it also removes
// X-Powered-By. The Swagger UI page relaxes the CSP in openapi.routes.ts.
app.use(helmet());
// Only traffic that came through the CDN (it adds the secret header). Off when
// ORIGIN_SECRET is not set.
if (ORIGIN_SECRET !== undefined) app.use(createOriginLock(ORIGIN_SECRET));
// Where to report a security problem (RFC 9116)
app.get("/.well-known/security.txt", (_req, res) => {
  res.type("text/plain; charset=utf-8").send(SECURITY_TXT);
});
app.use(
  cors({
    origin: CORS_ORIGINS,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "x-api-key"],
  }),
);
// Rate limits come before the body parser, so a client over its limit costs
// almost nothing (its body is never read).
app.use("/api", globalLimiter, writeLimiter, authFailureLimiter);
app.use("/api", writeAudit);
// 64kb is enough for a 20,000-character answer plus title and tags. inflate: false rejects compressed bodies.
app.use(express.json({ limit: "64kb", inflate: false }));
app.use("/api", apiRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
