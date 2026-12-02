import { prisma } from "../../../db";
import type { Prisma } from "../../../generated/prisma/client";
import type { ListQuestionsQuery } from "../schemas/list-questions-query.schema";
import toDbDifficulty from "../../../utils/to-db-difficulty";
import { questionWithTagsInclude } from "./question-write.repository";

type QuestionFilter = Pick<
  ListQuestionsQuery,
  "tags" | "match" | "q" | "difficulty"
>;

// Prisma's `contains` does not escape the LIKE wildcards, so `%` and `_` typed
// by the user would match anything. PostgreSQL's escape character is `\`.
const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

const matchesWord = (word: string): Prisma.QuestionWhereInput => {
  const contains = escapeLike(word);
  return {
    OR: [
      { title: { contains, mode: "insensitive" } },
      { answer: { contains, mode: "insensitive" } },
    ],
  };
};

const buildWhere = ({
  tags,
  match,
  q,
  difficulty,
}: QuestionFilter): Prisma.QuestionWhereInput => {
  const conditions: Prisma.QuestionWhereInput[] = [];

  if (difficulty.length > 0) {
    conditions.push({ difficulty: { in: difficulty.map(toDbDifficulty) } });
  }

  // Every word has to appear, in the title or in the answer
  if (q) conditions.push(...q.split(/\s+/).map(matchesWord));

  if (tags.length > 0) {
    const hasTag = (slug: string): Prisma.QuestionWhereInput => ({
      questionTags: { some: { tag: { slug } } },
    });
    conditions.push(
      match === "all"
        ? { AND: tags.map(hasTag) }
        : { questionTags: { some: { tag: { slug: { in: tags } } } } },
    );
  }

  if (conditions.length === 0) return {};
  return conditions.length === 1 ? conditions[0] : { AND: conditions };
};

export const findQuestions = ({
  skip,
  take,
  filter,
}: {
  skip: number;
  take: number;
  filter: QuestionFilter;
}) =>
  prisma.question.findMany({
    where: buildWhere(filter),
    skip,
    take,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: questionWithTagsInclude,
  });

export const countQuestions = (filter: QuestionFilter) =>
  prisma.question.count({ where: buildWhere(filter) });

export const findQuestionById = (id: number) =>
  prisma.question.findFirstOrThrow({
    where: { id },
    include: questionWithTagsInclude,
  });
