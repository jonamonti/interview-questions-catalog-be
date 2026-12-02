import type { RequestHandler } from "express";
import type { SuccessResponse } from "../../../common/types/api-response.types";
import { httpStatus } from "../../../constants/http-status.constants";
import type { DifficultyListResponse } from "../schemas/difficulty-list-response.schema";
import listDifficultiesService from "../services/list-difficulties.service";

const listDifficultiesController: RequestHandler = async (_req, res) => {
  const data = await listDifficultiesService();
  const body: SuccessResponse<DifficultyListResponse> = {
    success: true,
    message: "Difficulties retrieved successfully",
    data,
  };
  res.status(httpStatus.OK).json(body);
};

export default listDifficultiesController;
