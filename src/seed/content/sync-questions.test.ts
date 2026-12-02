import {
  applySyncPlan,
  fetchExistingQuestions,
  planSync,
  type ExistingQuestion,
} from "./sync-questions";

const baseUrl = "http://localhost:3000";
const apiKey = "test-api-key";

const wanted = (title: string, overrides = {}) => ({
  title,
  answer: "An answer.",
  difficulty: "easy" as const,
  tags: ["javascript", "closure"],
  ...overrides,
});

const existing = (
  id: number,
  title: string,
  overrides: Partial<ExistingQuestion> = {},
): ExistingQuestion => ({
  id,
  title,
  answer: "An answer.",
  label: null,
  difficulty: "easy",
  tags: [{ slug: "closure" }, { slug: "javascript" }],
  ...overrides,
});

const response = (status: number, body: unknown = {}, retryAfter?: string) =>
  ({
    ok: status < 400,
    status,
    json: async () => body,
    headers: { get: () => retryAfter ?? null },
  }) as unknown as Response;

const fetchMock = jest.spyOn(global, "fetch");

beforeEach(() => jest.resetAllMocks());

describe("planSync", () => {
  it("creates missing questions, updates different ones and leaves equal ones", () => {
    // ARRANGE
    const questions = [
      wanted("New?"),
      wanted("Changed?", { answer: "New." }),
      wanted("Same?"),
    ];
    const current = [existing(1, "Changed?"), existing(2, "Same?")];

    // ACT
    const plan = planSync(questions, current);

    // ASSERT
    expect(plan.create.map((q) => q.title)).toEqual(["New?"]);
    expect(plan.update).toEqual([{ id: 1, question: questions[1] }]);
    expect(plan.unchanged).toEqual(["Same?"]);
  });

  it("compares tags by slug and ignores their order", () => {
    // ARRANGE
    const questions = [wanted("Q?", { tags: ["Closure", "JavaScript"] })];

    // ACT
    const plan = planSync(questions, [existing(1, "Q?")]);

    // ASSERT
    expect(plan.unchanged).toEqual(["Q?"]);
  });

  it("detects an added, changed or removed label", () => {
    // ACT
    const added = planSync(
      [wanted("Q?", { label: "Closures" })],
      [existing(1, "Q?")],
    );
    const removed = planSync(
      [wanted("Q?")],
      [existing(1, "Q?", { label: "Closures" })],
    );
    const same = planSync(
      [wanted("Q?", { label: "Closures" })],
      [existing(1, "Q?", { label: "Closures" })],
    );

    // ASSERT
    expect(added.update).toHaveLength(1);
    expect(removed.update).toHaveLength(1);
    expect(same.unchanged).toEqual(["Q?"]);
  });

  it("detects a changed difficulty or tag set", () => {
    // ACT
    const byDifficulty = planSync(
      [wanted("Q?", { difficulty: "hard" })],
      [existing(1, "Q?")],
    );
    const byTags = planSync(
      [wanted("Q?", { tags: ["javascript"] })],
      [existing(1, "Q?")],
    );

    // ASSERT
    expect(byDifficulty.update).toHaveLength(1);
    expect(byTags.update).toHaveLength(1);
  });
});

describe("fetchExistingQuestions", () => {
  it("reads every page", async () => {
    // ARRANGE
    const page = (list: unknown[]) =>
      response(200, { data: { pagination: { totalPages: 2 }, list } });
    fetchMock
      .mockResolvedValueOnce(page([existing(1, "A?")]))
      .mockResolvedValueOnce(page([existing(2, "B?")]));

    // ACT
    const questions = await fetchExistingQuestions(baseUrl);

    // ASSERT
    expect(questions.map((q) => q.title)).toEqual(["A?", "B?"]);
  });
});

describe("applySyncPlan", () => {
  const plan = {
    create: [wanted("New?")],
    update: [{ id: 7, question: wanted("Changed?", { answer: "New." }) }],
    unchanged: ["Same?"],
  };

  it("posts new questions and patches changed ones", async () => {
    // ARRANGE
    fetchMock.mockResolvedValue(response(201));

    // ACT
    const result = await applySyncPlan({ baseUrl, apiKey, plan });

    // ASSERT
    expect(result).toEqual({ created: 1, updated: 1, unchanged: 1 });
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      `${baseUrl}/api/questions`,
      expect.objectContaining({ method: "POST" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `${baseUrl}/api/questions/7`,
      expect.objectContaining({
        method: "PATCH",
        headers: expect.objectContaining({ "x-api-key": apiKey }),
        body: JSON.stringify({
          answer: "New.",
          label: null,
          difficulty: "easy",
          tags: ["javascript", "closure"],
        }),
      }),
    );
  });

  it("waits for Retry-After on a 429 and sends the request again", async () => {
    // ARRANGE
    const sleep = jest.fn().mockResolvedValue(undefined);
    fetchMock
      .mockResolvedValueOnce(response(429, {}, "42"))
      .mockResolvedValue(response(201));

    // ACT
    const result = await applySyncPlan({
      baseUrl,
      apiKey,
      plan: { create: [wanted("New?")], update: [], unchanged: [] },
      sleep,
    });

    // ASSERT
    expect(sleep).toHaveBeenCalledWith(42000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.created).toBe(1);
  });

  it("gives up after too many 429 responses", async () => {
    // ARRANGE
    fetchMock.mockResolvedValue(response(429, {}, "1"));

    // ACT & ASSERT
    await expect(
      applySyncPlan({
        baseUrl,
        apiKey,
        plan: { create: [wanted("New?")], update: [], unchanged: [] },
        sleep: jest.fn().mockResolvedValue(undefined),
      }),
    ).rejects.toThrow("failed with 429");
  });

  it("stops on any other error", async () => {
    // ARRANGE
    fetchMock.mockResolvedValue(response(401));

    // ACT & ASSERT
    await expect(applySyncPlan({ baseUrl, apiKey, plan })).rejects.toThrow(
      "POST /api/questions failed with 401",
    );
  });
});
