import { z } from "zod";
import { apiDifficulty } from "../../../constants/difficulty.constants";

export const difficultyWithCountSchema = z
  .object({
    difficulty: z.enum(apiDifficulty),
    questionCount: z.number().int().min(0),
  })
  .meta({
    id: "DifficultyWithCount",
    example: { difficulty: "medium", questionCount: 18 },
  });

export const difficultyListResponseSchema = z
  .object({ list: z.array(difficultyWithCountSchema) })
  .meta({ id: "DifficultyList" });

export type DifficultyWithCount = z.infer<typeof difficultyWithCountSchema>;
export type DifficultyListResponse = z.infer<
  typeof difficultyListResponseSchema
>;
