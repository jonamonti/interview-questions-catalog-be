import { z } from "zod";
import { apiDifficulty } from "../../../constants/difficulty.constants";
import toSlug from "../../../utils/to-slug";

const tagNameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(50)
  .refine((name) => toSlug(name) !== "", "Tag must contain letters or numbers");

export const questionTitleSchema = z.string().trim().min(1).max(200);
export const QUESTION_LABEL_MAX_LENGTH = 20;
export const questionLabelSchema = z
  .string()
  .trim()
  .min(1)
  .max(QUESTION_LABEL_MAX_LENGTH)
  .meta({
    description:
      "Optional short word or two for the tiles of the All questions grid, e.g. `Event loop`. Up to 20 characters",
    example: "Event loop",
  });
export const questionAnswerSchema = z.string().trim().min(1).max(20000);
export const questionTagsSchema = z
  .array(tagNameSchema)
  .max(10)
  .transform((names) => [...new Set(names)]);

export const createQuestionSchema = z
  .object({
    title: questionTitleSchema,
    answer: questionAnswerSchema,
    label: questionLabelSchema.optional(),
    difficulty: z.enum(apiDifficulty),
    tags: questionTagsSchema.default([]),
  })
  .strict()
  .meta({
    id: "CreateQuestion",
    description: "Body of POST /api/questions",
    example: {
      title: "What is a closure in JavaScript?",
      answer:
        "A function that **remembers** the scope it was created in.\n\n```js\nconst counter = () => {\n  let count = 0;\n  return () => ++count;\n};\n```",
      difficulty: "medium",
      tags: ["javascript", "closures"],
    },
  });

export type CreateQuestionRequest = z.infer<typeof createQuestionSchema>;
