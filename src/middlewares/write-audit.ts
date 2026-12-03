import type { RequestHandler } from "express";
import { logger } from "../utils/logger";
import { requestPath } from "../utils/request-path";

const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];

// One `security.write` line for every write (POST, PATCH, DELETE) that passed
// the API key check: what was done, to which path (and id), and the result. It
// never has the key, the body or the title of a question. A request that fails
// the key check gets `security.auth_failed` instead (see api-key.ts).
const writeAudit: RequestHandler = (req, res, next) => {
  if (!SAFE_METHODS.includes(req.method)) {
    res.on("finish", () => {
      if (res.locals.authenticated !== true) return;
      logger.info("security.write", {
        requestId: req.requestId,
        method: req.method,
        path: requestPath(req),
        // A create has no id in its path: the controller records the new one
        id: res.locals.resourceId,
        status: res.statusCode,
        ok: res.statusCode < 400,
        ip: req.ip,
      });
    });
  }
  next();
};

export default writeAudit;
