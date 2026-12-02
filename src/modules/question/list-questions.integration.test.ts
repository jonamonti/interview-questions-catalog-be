import request from "supertest";
import app from "../../app";
import { prisma } from "../../db";
import { seedQuestion } from "../../test/factories";
import { resetDatabase } from "../../test/reset-database";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

const titlesOf = (body: { data: { list: { title: string }[] } }) =>
  body.data.list.map((question) => question.title);

describe("GET /api/questions", () => {
  it("returns an empty page when there are no questions", async () => {
    // ACT
    const response = await request(app).get("/api/questions");

    // ASSERT
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
      list: [],
    });
  });

  it("lists questions newest first with their tags", async () => {
    // ARRANGE
    await seedQuestion({ title: "Old", tags: ["javascript"] });
    await seedQuestion({ title: "New" });

    // ACT
    const response = await request(app).get("/api/questions");

    // ASSERT
    expect(response.status).toBe(200);
    expect(titlesOf(response.body)).toEqual(["New", "Old"]);
    expect(response.body.data.list[1].tags[0].slug).toBe("javascript");
  });

  it("includes the plain-text preview of every question", async () => {
    // ARRANGE
    await seedQuestion({ title: "A", answer: "First **bold** one.\n\nMore." });
    await seedQuestion({ title: "B", answer: "```js\nconst x = 1;\n```" });

    // ACT
    const response = await request(app).get("/api/questions");

    // ASSERT
    const previews = response.body.data.list.map(
      (question: { preview: string }) => question.preview,
    );
    expect(previews).toEqual(["const x = 1;", "First bold one."]);
  });

  it("paginates and reports the totals", async () => {
    // ARRANGE
    for (const title of ["Q1", "Q2", "Q3", "Q4", "Q5"]) {
      await seedQuestion({ title });
    }

    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ page: 2, limit: 2 });

    // ASSERT
    expect(response.status).toBe(200);
    expect(response.body.data.pagination).toEqual({
      page: 2,
      limit: 2,
      total: 5,
      totalPages: 3,
    });
    expect(titlesOf(response.body)).toEqual(["Q3", "Q2"]);
  });

  it("returns an empty list for a page past the end", async () => {
    // ARRANGE
    await seedQuestion();

    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ page: 5 });

    // ASSERT
    expect(response.status).toBe(200);
    expect(response.body.data.list).toEqual([]);
    expect(response.body.data.pagination.total).toBe(1);
  });

  it.each([
    { page: 0 },
    { limit: 0 },
    { limit: 101 },
    { page: "abc" },
    { foo: "bar" },
  ])("returns 400 for invalid query %j", async (query) => {
    // ACT
    const response = await request(app).get("/api/questions").query(query);

    // ASSERT
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("GET /api/questions - tag filtering", () => {
  beforeEach(async () => {
    await seedQuestion({ title: "A", tags: ["javascript", "react"] });
    await seedQuestion({ title: "B", tags: ["javascript"] });
    await seedQuestion({ title: "C", tags: ["react", "sql"] });
    await seedQuestion({ title: "D" });
  });

  it("filters by a single tag", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ tags: "javascript" });

    // ASSERT
    expect(titlesOf(response.body)).toEqual(["B", "A"]);
    expect(response.body.data.pagination.total).toBe(2);
  });

  it("match=any returns questions with at least one of the tags", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ tags: "javascript,react", match: "any" });

    // ASSERT
    expect(titlesOf(response.body)).toEqual(["C", "B", "A"]);
    expect(response.body.data.pagination.total).toBe(3);
  });

  it("defaults to match=any", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ tags: "javascript,react" });

    // ASSERT
    expect(titlesOf(response.body)).toEqual(["C", "B", "A"]);
  });

  it("match=all returns only questions with every tag", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ tags: "javascript,react", match: "all" });

    // ASSERT
    expect(titlesOf(response.body)).toEqual(["A"]);
    expect(response.body.data.pagination.total).toBe(1);
  });

  it("match=any ignores unknown tags", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ tags: "javascript,nope", match: "any" });

    // ASSERT
    expect(titlesOf(response.body)).toEqual(["B", "A"]);
  });

  it("match=all returns an empty list when a tag is unknown", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ tags: "javascript,nope", match: "all" });

    // ASSERT
    expect(response.status).toBe(200);
    expect(response.body.data.list).toEqual([]);
    expect(response.body.data.pagination).toMatchObject({
      total: 0,
      totalPages: 0,
    });
  });

  it("normalizes case, spaces and duplicates in tags", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ tags: " JavaScript, javascript,," });

    // ASSERT
    expect(titlesOf(response.body)).toEqual(["B", "A"]);
  });

  it("does not filter when tags is empty", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ tags: "" });

    // ASSERT
    expect(response.body.data.pagination.total).toBe(4);
  });

  it("paginates the filtered set", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ tags: "javascript,react", limit: 1, page: 2 });

    // ASSERT
    expect(titlesOf(response.body)).toEqual(["B"]);
    expect(response.body.data.pagination).toEqual({
      page: 2,
      limit: 1,
      total: 3,
      totalPages: 3,
    });
  });

  it("returns 400 for an invalid match value", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ match: "bogus" });

    // ASSERT
    expect(response.status).toBe(400);
    expect(response.body.error.details[0].path).toBe("match");
  });

  it("returns 400 for more than 10 tags", async () => {
    // ARRANGE
    const tags = Array.from({ length: 11 }, (_, index) => `t${index}`).join(
      ",",
    );

    // ACT
    const response = await request(app).get("/api/questions").query({ tags });

    // ASSERT
    expect(response.status).toBe(400);
    expect(response.body.error.details[0].path).toBe("tags");
  });
});

describe("GET /api/questions - text search", () => {
  beforeEach(async () => {
    await seedQuestion({
      title: "What is a Closure?",
      answer: "A function that keeps its scope.",
      tags: ["javascript"],
    });
    await seedQuestion({
      title: "How does Promise.all work?",
      answer: "It rejects as soon as one promise fails.",
      tags: ["javascript", "promise"],
    });
    await seedQuestion({
      title: "What is a primary key?",
      answer: "A column that identifies a row. 100% unique, no_nulls.",
      tags: ["sql"],
    });
  });

  it("matches the title, ignoring case", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ q: "CLOSURE" });

    // ASSERT
    expect(titlesOf(response.body)).toEqual(["What is a Closure?"]);
  });

  it("matches words in the answer", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ q: "rejects" });

    // ASSERT
    expect(titlesOf(response.body)).toEqual(["How does Promise.all work?"]);
  });

  it("requires every word, in any order and in either field", async () => {
    // ACT
    const both = await request(app)
      .get("/api/questions")
      .query({ q: "fails promise.all" });
    const missing = await request(app)
      .get("/api/questions")
      .query({ q: "promise closure" });

    // ASSERT
    expect(titlesOf(both.body)).toEqual(["How does Promise.all work?"]);
    expect(titlesOf(missing.body)).toEqual([]);
  });

  it("treats % and _ as plain characters", async () => {
    // ACT
    const percent = await request(app).get("/api/questions").query({ q: "%" });
    const underscore = await request(app)
      .get("/api/questions")
      .query({ q: "no_nulls" });
    const wildcard = await request(app)
      .get("/api/questions")
      .query({ q: "no_nu_ls" });

    // ASSERT
    expect(titlesOf(percent.body)).toEqual(["What is a primary key?"]);
    expect(titlesOf(underscore.body)).toEqual(["What is a primary key?"]);
    expect(titlesOf(wildcard.body)).toEqual([]);
  });

  it("combines with tags and match", async () => {
    // ACT
    const matching = await request(app)
      .get("/api/questions")
      .query({ q: "what", tags: "javascript" });
    const none = await request(app)
      .get("/api/questions")
      .query({ q: "what", tags: "promise", match: "all" });

    // ASSERT
    expect(titlesOf(matching.body)).toEqual(["What is a Closure?"]);
    expect(titlesOf(none.body)).toEqual([]);
  });

  it("reports pagination for the searched set", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ q: "what", limit: 1, page: 2 });

    // ASSERT
    expect(response.body.data.pagination).toEqual({
      page: 2,
      limit: 1,
      total: 2,
      totalPages: 2,
    });
    expect(titlesOf(response.body)).toEqual(["What is a Closure?"]);
  });

  it.each(["", "   "])("ignores a blank search (%j)", async (q) => {
    // ACT
    const response = await request(app).get("/api/questions").query({ q });

    // ASSERT
    expect(response.body.data.pagination.total).toBe(3);
  });

  it("returns 400 for a search that is too long", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ q: "a".repeat(101) });

    // ASSERT
    expect(response.status).toBe(400);
    expect(response.body.error.details[0].path).toBe("q");
  });
});

describe("GET /api/questions - difficulty filter", () => {
  beforeEach(async () => {
    await seedQuestion({
      title: "Easy one",
      difficulty: "easy",
      tags: ["javascript"],
    });
    await seedQuestion({
      title: "Medium one",
      difficulty: "medium",
      tags: ["javascript"],
    });
    await seedQuestion({
      title: "Hard one",
      difficulty: "hard",
      tags: ["sql"],
    });
  });

  it("returns only the questions of one level", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ difficulty: "hard" });

    // ASSERT
    expect(titlesOf(response.body)).toEqual(["Hard one"]);
  });

  it("returns the questions of several levels", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ difficulty: "easy,medium" });

    // ASSERT
    expect(titlesOf(response.body)).toEqual(["Medium one", "Easy one"]);
    expect(response.body.data.pagination.total).toBe(2);
  });

  it("combines with tags and the search", async () => {
    // ACT
    const withTag = await request(app)
      .get("/api/questions")
      .query({ difficulty: "easy,hard", tags: "javascript" });
    const withSearch = await request(app)
      .get("/api/questions")
      .query({ difficulty: "easy,medium", q: "medium" });

    // ASSERT
    expect(titlesOf(withTag.body)).toEqual(["Easy one"]);
    expect(titlesOf(withSearch.body)).toEqual(["Medium one"]);
  });

  it("reports pagination for the filtered set", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ difficulty: "easy,medium", limit: 1 });

    // ASSERT
    expect(response.body.data.pagination).toEqual({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2,
    });
  });

  it("rejects an unknown level with a validation error", async () => {
    // ACT
    const response = await request(app)
      .get("/api/questions")
      .query({ difficulty: "impossible" });

    // ASSERT
    expect(response.status).toBe(400);
    expect(response.body.error.details[0].path).toBe("difficulty.0");
  });
});

describe("label in the responses", () => {
  it("appears in the list and in the detail, null when missing", async () => {
    // ARRANGE
    const labelled = await seedQuestion({ title: "A", label: "Closures" });
    await seedQuestion({ title: "B" });

    // ACT
    const list = await request(app).get("/api/questions");
    const detail = await request(app).get(`/api/questions/${labelled.id}`);

    // ASSERT
    expect(
      list.body.data.list.map((q: { label: string | null }) => q.label),
    ).toEqual([null, "Closures"]);
    expect(detail.body.data.label).toBe("Closures");
  });
});
