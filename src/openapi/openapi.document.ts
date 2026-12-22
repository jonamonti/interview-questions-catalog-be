import { z } from "zod";
import { createDocument } from "zod-openapi";
import {
  errorResponseSchema,
  successResponseSchema,
} from "../common/schemas/api-response.schema";
import { healthResponseSchema } from "../modules/health/schemas/health-response.schema";
import { liveResponseSchema } from "../modules/health/schemas/live-response.schema";
import { difficultyListResponseSchema } from "../modules/difficulty/schemas/difficulty-list-response.schema";
import { tagListResponseSchema } from "../modules/tag/schemas/tag-list-response.schema";
import { createQuestionSchema } from "../modules/question/schemas/create-question.schema";
import { questionIdParamsSchema } from "../modules/question/schemas/question-id-params.schema";
import { updateQuestionSchema } from "../modules/question/schemas/update-question.schema";
import { listQuestionsQuerySchema } from "../modules/question/schemas/list-questions-query.schema";
import {
  questionListResponseSchema,
  questionResponseSchema,
} from "../modules/question/schemas/question-response.schema";

const json = <T extends z.ZodType>(schema: T) => ({
  "application/json": { schema },
});

const errorResponse = (description: string) => ({
  description,
  content: json(errorResponseSchema),
});

const unauthorized = errorResponse("Missing or wrong API key");
const validationError = errorResponse("Invalid input");
const serverError = errorResponse("Unexpected server error");
const tooManyRequests = errorResponse(
  "Rate limit reached (RATE_LIMITED); wait for the seconds in the Retry-After header",
);
const payloadTooLarge = errorResponse(
  "Request body over 64 kB (PAYLOAD_TOO_LARGE)",
);
const unsupportedMediaType = errorResponse(
  "Compressed or unsupported request body (UNSUPPORTED_MEDIA_TYPE)",
);

export const openApiDocument = createDocument({
  openapi: "3.1.0",
  info: {
    title: "Interview Questions Catalog API",
    version: "1.0.0",
    description:
      "Public read endpoints. Write endpoints need the `x-api-key` header. Requests are rate limited per client address; over the limit the API answers 429 with a `Retry-After` header. Behind the CDN, a request that did not come through it is refused with 403 (FORBIDDEN).",
  },
  components: {
    securitySchemes: {
      ApiKeyAuth: { type: "apiKey", in: "header", name: "x-api-key" },
    },
  },
  paths: {
    "/api/health": {
      get: {
        tags: ["Health"],
        summary: "Check the API and the database",
        responses: {
          "200": {
            description: "API and database are reachable",
            content: json(
              successResponseSchema("HealthResponse", healthResponseSchema),
            ),
          },
          "429": tooManyRequests,
          "503": errorResponse("Database is unreachable"),
        },
      },
    },
    "/api/health/live": {
      get: {
        tags: ["Health"],
        summary:
          "Check that the API is running (does not query the database; for frequent checks)",
        responses: {
          "200": {
            description: "The API process is running",
            content: json(
              successResponseSchema("LiveResponse", liveResponseSchema),
            ),
          },
          "429": tooManyRequests,
        },
      },
    },
    "/api/questions": {
      get: {
        tags: ["Questions"],
        summary:
          "List questions, newest first, optionally searched and filtered by tags",
        requestParams: { query: listQuestionsQuerySchema },
        responses: {
          "200": {
            description: "A page of questions",
            content: json(
              successResponseSchema(
                "ListQuestionsResponse",
                questionListResponseSchema,
              ),
            ),
          },
          "400": validationError,
          "429": tooManyRequests,
          "500": serverError,
        },
      },
      post: {
        tags: ["Questions"],
        summary: "Create a question with tags",
        security: [{ ApiKeyAuth: [] }],
        requestBody: { content: json(createQuestionSchema) },
        responses: {
          "201": {
            description: "The created question",
            content: json(
              successResponseSchema(
                "CreateQuestionResponse",
                questionResponseSchema,
              ),
            ),
          },
          "400": validationError,
          "401": unauthorized,
          "409": errorResponse("A tag was created at the same time"),
          "413": payloadTooLarge,
          "415": unsupportedMediaType,
          "429": tooManyRequests,
          "500": serverError,
        },
      },
    },
    "/api/questions/{id}": {
      get: {
        tags: ["Questions"],
        summary: "Get one question with its full answer and tags",
        requestParams: { path: questionIdParamsSchema },
        responses: {
          "200": {
            description: "The question",
            content: json(
              successResponseSchema(
                "GetQuestionResponse",
                questionResponseSchema,
              ),
            ),
          },
          "400": validationError,
          "404": errorResponse("Question not found"),
          "429": tooManyRequests,
          "500": serverError,
        },
      },
      patch: {
        tags: ["Questions"],
        summary: "Update a question; tags, if sent, replace the current set",
        security: [{ ApiKeyAuth: [] }],
        requestParams: { path: questionIdParamsSchema },
        requestBody: { content: json(updateQuestionSchema) },
        responses: {
          "200": {
            description: "The updated question",
            content: json(
              successResponseSchema(
                "UpdateQuestionResponse",
                questionResponseSchema,
              ),
            ),
          },
          "400": validationError,
          "401": unauthorized,
          "404": errorResponse("Question not found"),
          "409": errorResponse("A tag was created at the same time"),
          "413": payloadTooLarge,
          "415": unsupportedMediaType,
          "429": tooManyRequests,
          "500": serverError,
        },
      },
      delete: {
        tags: ["Questions"],
        summary: "Delete a question; its tags stay",
        security: [{ ApiKeyAuth: [] }],
        requestParams: { path: questionIdParamsSchema },
        responses: {
          "204": { description: "Question deleted" },
          "400": validationError,
          "401": unauthorized,
          "404": errorResponse("Question not found"),
          "429": tooManyRequests,
          "500": serverError,
        },
      },
    },
    "/api/tags": {
      get: {
        tags: ["Tags"],
        summary:
          "List tags with their question counts, sorted by name; tags with no questions are left out",
        responses: {
          "200": {
            description: "Every tag in use",
            content: json(
              successResponseSchema("ListTagsResponse", tagListResponseSchema),
            ),
          },
          "429": tooManyRequests,
          "500": serverError,
        },
      },
    },
    "/api/difficulties": {
      get: {
        tags: ["Difficulties"],
        summary:
          "Number of questions per difficulty: always easy, medium and hard, with 0 for an empty level",
        responses: {
          "200": {
            description: "The three levels with their question counts",
            content: json(
              successResponseSchema(
                "ListDifficultiesResponse",
                difficultyListResponseSchema,
              ),
            ),
          },
          "429": tooManyRequests,
          "500": serverError,
        },
      },
    },
  },
});
