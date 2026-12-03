import { z } from "zod";

export const MAX_QUESTION_ID = 2_147_483_647;

export const questionIdParamsSchema = z
  .object({
    // The id column is a 32-bit integer: a bigger number would reach the
    // database and come back as a 500, so it is refused here with a 400
    id: z.coerce
      .number()
      .int()
      .positive()
      .max(MAX_QUESTION_ID)
      .meta({ example: 1 }),
  })
  .strict()
  .meta({ id: "QuestionIdParams" });

export type QuestionIdParams = z.infer<typeof questionIdParamsSchema>;
