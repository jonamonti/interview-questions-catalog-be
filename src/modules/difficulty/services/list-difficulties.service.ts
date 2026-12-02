import { apiDifficulty } from "../../../constants/difficulty.constants";
import toApiDifficulty from "../../../utils/to-api-difficulty";
import { countQuestionsByDifficulty } from "../repositories/difficulty-read.repository";
import type { DifficultyListResponse } from "../schemas/difficulty-list-response.schema";

// Always the three levels, easy to hard, with 0 for a level that has no
// questions, so the chips of the frontend never jump around.
const listDifficultiesService = async (): Promise<DifficultyListResponse> => {
  const rows = await countQuestionsByDifficulty();
  const counts = new Map(
    rows.map((row) => [toApiDifficulty(row.difficulty), row._count._all]),
  );
  return {
    list: apiDifficulty.map((difficulty) => ({
      difficulty,
      questionCount: counts.get(difficulty) ?? 0,
    })),
  };
};

export default listDifficultiesService;
