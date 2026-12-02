import { z } from "zod";
import { paginationQuerySchema } from "../../../common/schemas/pagination.schema";
import { apiDifficulty } from "../../../constants/difficulty.constants";

const tagSlugsSchema = z
  .string()
  .transform((value) => [
    ...new Set(
      value
        .split(",")
        .map((slug) => slug.trim().toLowerCase())
        .filter(Boolean),
    ),
  ])
  .pipe(z.array(z.string().max(50)).max(10))
  .meta({
    description: "Comma-separated tag slugs, e.g. `javascript,closures`",
    example: "javascript,closures",
  });

const difficultyLevelsSchema = z
  .string()
  .transform((value) => [
    ...new Set(
      value
        .split(",")
        .map((level) => level.trim().toLowerCase())
        .filter(Boolean),
    ),
  ])
  .pipe(z.array(z.enum(apiDifficulty)))
  .meta({
    description:
      "Comma-separated levels, a question matches when it has one of them: `easy`, `medium`, `hard`. E.g. `medium,hard`",
    example: "medium,hard",
  });

// Words are matched one by one, so the number of words is bounded too
const MAX_SEARCH_LENGTH = 100;
const MAX_SEARCH_WORDS = 8;

const searchSchema = z
  .string()
  .trim()
  .max(MAX_SEARCH_LENGTH)
  .transform((value) => (value === "" ? undefined : value))
  .refine(
    (value) =>
      value === undefined || value.split(/\s+/).length <= MAX_SEARCH_WORDS,
    `At most ${MAX_SEARCH_WORDS} words`,
  )
  .optional()
  .meta({
    description:
      "Search text. Case-insensitive; every word must appear in the title or in the answer. Blank means no search. Up to 100 characters and 8 words",
    example: "promise fails",
  });

export const listQuestionsQuerySchema = paginationQuerySchema
  .extend({
    q: searchSchema,
    difficulty: difficultyLevelsSchema.default([]),
    tags: tagSlugsSchema.default([]),
    match: z.enum(["any", "all"]).default("any").meta({
      description:
        "`any`: at least one of the tags. `all`: every one of the tags",
    }),
  })
  .meta({
    id: "ListQuestionsQuery",
    description:
      "Pagination, text search, difficulty and tag filtering for GET /api/questions",
  });

export type ListQuestionsQuery = z.infer<typeof listQuestionsQuerySchema>;
