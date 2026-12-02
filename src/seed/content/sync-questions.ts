import type { CreateQuestionRequest } from "../../modules/question/schemas/create-question.schema";
import toSlug from "../../utils/to-slug";

export type ExistingQuestion = {
  id: number;
  title: string;
  answer: string;
  label: string | null;
  difficulty: string;
  tags: { slug: string }[];
};

export type SyncPlan = {
  create: CreateQuestionRequest[];
  update: { id: number; question: CreateQuestionRequest }[];
  unchanged: string[];
};

export type SyncResult = {
  created: number;
  updated: number;
  unchanged: number;
};

type SyncOptions = {
  baseUrl: string;
  apiKey: string;
  plan: SyncPlan;
  // Injectable so the tests do not really wait
  sleep?: (milliseconds: number) => Promise<void>;
  log?: (message: string) => void;
};

const PAGE_LIMIT = 100;
const MAX_RETRIES = 5;
const DEFAULT_RETRY_SECONDS = 60;

const slugsOf = (tags: string[]) => [...new Set(tags.map(toSlug))].sort();

const isSame = (wanted: CreateQuestionRequest, existing: ExistingQuestion) =>
  wanted.answer.trim() === existing.answer.trim() &&
  (wanted.label ?? null) === existing.label &&
  wanted.difficulty === existing.difficulty &&
  slugsOf(wanted.tags).join(",") ===
    existing.tags
      .map((tag) => tag.slug)
      .sort()
      .join(",");

// Decides what to do with each wanted question. Titles identify the questions:
// a missing title is created, a different one is updated, an equal one is left.
export const planSync = (
  wanted: CreateQuestionRequest[],
  existing: ExistingQuestion[],
): SyncPlan => {
  const byTitle = new Map(
    existing.map((question) => [question.title, question]),
  );
  const plan: SyncPlan = { create: [], update: [], unchanged: [] };

  for (const question of wanted) {
    const current = byTitle.get(question.title);
    if (!current) plan.create.push(question);
    else if (isSame(question, current)) plan.unchanged.push(question.title);
    else plan.update.push({ id: current.id, question });
  }

  return plan;
};

export const fetchExistingQuestions = async (
  baseUrl: string,
): Promise<ExistingQuestion[]> => {
  const questions: ExistingQuestion[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const response = await fetch(
      `${baseUrl}/api/questions?page=${page}&limit=${PAGE_LIMIT}`,
    );
    if (!response.ok) {
      throw new Error(`GET /api/questions failed with ${response.status}`);
    }
    const { data } = (await response.json()) as {
      data: {
        pagination: { totalPages: number };
        list: ExistingQuestion[];
      };
    };
    questions.push(...data.list);
    totalPages = data.pagination.totalPages;
    page += 1;
  }

  return questions;
};

const defaultSleep = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

// Applies the plan. The API limits writes per minute (429 with Retry-After), so
// a 429 is not an error: wait the time it asks for, then send the request again.
export const applySyncPlan = async ({
  baseUrl,
  apiKey,
  plan,
  sleep = defaultSleep,
  log = () => undefined,
}: SyncOptions): Promise<SyncResult> => {
  const send = async (method: string, path: string, body: unknown) => {
    for (let attempt = 0; ; attempt += 1) {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: { "Content-Type": "application/json", "x-api-key": apiKey },
        body: JSON.stringify(body),
      });
      if (response.ok) return;
      if (response.status === 429 && attempt < MAX_RETRIES) {
        const seconds =
          Number(response.headers?.get("retry-after")) || DEFAULT_RETRY_SECONDS;
        log(`  rate limited, waiting ${seconds} seconds`);
        await sleep(seconds * 1000);
        continue;
      }
      throw new Error(`${method} ${path} failed with ${response.status}`);
    }
  };

  for (const question of plan.create) {
    log(`create  ${question.title}`);
    await send("POST", "/api/questions", question);
  }
  for (const { id, question } of plan.update) {
    log(`update  ${question.title}`);
    const { answer, label, difficulty, tags } = question;
    // A file without a label removes the one the API has (the file is the truth)
    await send("PATCH", `/api/questions/${id}`, {
      answer,
      label: label ?? null,
      difficulty,
      tags,
    });
  }

  return {
    created: plan.create.length,
    updated: plan.update.length,
    unchanged: plan.unchanged.length,
  };
};
