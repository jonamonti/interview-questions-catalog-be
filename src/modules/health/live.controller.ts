import type { RequestHandler } from "express";
import { SuccessResponse } from "../../common/types/api-response.types";
import { httpStatus } from "../../constants/http-status.constants";
import type { LiveResponse } from "./schemas/live-response.schema";

// "The process is running", and nothing else: it does not touch the database.
// The host's health check and the uptime monitor call this every few seconds or
// minutes. When they called /api/health instead, each call ran a query, so the
// free database never went to sleep and used up its monthly compute hours
// (2026-12-21, INT-79). /api/health stays the check that includes the database,
// and is called rarely.
const liveController: RequestHandler = (_req, res) => {
  const body: SuccessResponse<LiveResponse> = {
    success: true,
    message: "Service is running",
    data: { status: "ok" },
  };
  res.status(httpStatus.OK).json(body);
};

export default liveController;
