import { listQuestionsQuerySchema } from "./list-questions-query.schema";

describe("listQuestionsQuerySchema", () => {
  it("applies the defaults", () => {
    // ACT & ASSERT
    expect(listQuestionsQuerySchema.parse({})).toEqual({
      page: 1,
      limit: 10,
      tags: [],
      match: "any",
      difficulty: [],
    });
  });

  it("normalizes the difficulty levels", () => {
    // ACT
    const result = listQuestionsQuerySchema.parse({
      difficulty: " Hard, easy,,hard ",
    });

    // ASSERT
    expect(result.difficulty).toEqual(["hard", "easy"]);
  });

  it("treats an empty difficulty as no filter", () => {
    // ACT & ASSERT
    expect(
      listQuestionsQuerySchema.parse({ difficulty: "" }).difficulty,
    ).toEqual([]);
  });

  it("rejects an unknown difficulty level", () => {
    // ACT & ASSERT
    expect(
      listQuestionsQuerySchema.safeParse({ difficulty: "easy,impossible" })
        .success,
    ).toBe(false);
  });

  it("trims the search text", () => {
    // ACT & ASSERT
    expect(listQuestionsQuerySchema.parse({ q: "  promise  fails " }).q).toBe(
      "promise  fails",
    );
  });

  it.each(["", "   "])("treats a blank search (%j) as no search", (q) => {
    // ACT & ASSERT
    expect(listQuestionsQuerySchema.parse({ q }).q).toBeUndefined();
  });

  it.each([
    ["more than 100 characters", { q: "a".repeat(101) }],
    ["more than 8 words", { q: "a b c d e f g h i" }],
  ])("rejects a search with %s", (_name, input) => {
    // ACT & ASSERT
    expect(listQuestionsQuerySchema.safeParse(input).success).toBe(false);
  });

  it("trims, lowercases, drops empties and de-duplicates the tags", () => {
    // ACT
    const result = listQuestionsQuerySchema.parse({
      tags: " JavaScript, react,,javascript ",
    });

    // ASSERT
    expect(result.tags).toEqual(["javascript", "react"]);
  });

  it("treats an empty tags string as no filter", () => {
    // ACT & ASSERT
    expect(listQuestionsQuerySchema.parse({ tags: "" }).tags).toEqual([]);
  });

  it("accepts match=all", () => {
    // ACT & ASSERT
    expect(listQuestionsQuerySchema.parse({ match: "all" }).match).toBe("all");
  });

  it("keeps the pagination rules", () => {
    // ACT & ASSERT
    expect(listQuestionsQuerySchema.safeParse({ limit: 101 }).success).toBe(
      false,
    );
    expect(listQuestionsQuerySchema.parse({ page: "2" }).page).toBe(2);
  });

  it.each([
    ["an invalid match", { match: "bogus" }],
    ["an unknown key", { foo: "bar" }],
    ["more than 10 tags", { tags: "a,b,c,d,e,f,g,h,i,j,k" }],
    ["a tag longer than 50 characters", { tags: "a".repeat(51) }],
  ])("rejects %s", (_name, input) => {
    // ACT & ASSERT
    expect(listQuestionsQuerySchema.safeParse(input).success).toBe(false);
  });
});
