import { prisma } from "../../../db";

export const countQuestionsByDifficulty = () =>
  prisma.question.groupBy({
    by: ["difficulty"],
    _count: { _all: true },
  });
