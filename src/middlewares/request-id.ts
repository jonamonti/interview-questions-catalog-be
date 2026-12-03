import type { RequestHandler } from "express";
import { randomUUID } from "node:crypto";

// An id sent by a caller or a proxy is kept when it is short and plain, so a
// request can be followed across services. Anything else is replaced, so a
// caller cannot put odd characters (or a secret) into the logs.
const VALID_REQUEST_ID = /^[A-Za-z0-9._-]{8,64}$/;

const requestId: RequestHandler = (req, res, next) => {
  const incoming = req.header("x-request-id");
  req.requestId =
    incoming !== undefined && VALID_REQUEST_ID.test(incoming)
      ? incoming
      : randomUUID();
  res.setHeader("x-request-id", req.requestId);
  next();
};

export default requestId;
