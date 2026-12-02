import { updateQuestionSchema } from "./update-question.schema";

describe("updateQuestionSchema", () => {
  it("accepts a single field without adding defaults for the others", () => {
    // ACT & ASSERT
    expect(updateQuestionSchema.parse({ title: "New" })).toEqual({
      title: "New",
    });
  });

  it("accepts an empty tags list", () => {
    // ACT & ASSERT
    expect(updateQuestionSchema.parse({ tags: [] })).toEqual({ tags: [] });
  });

  it("normalizes tags like the create schema", () => {
    // ACT & ASSERT
    expect(
      updateQuestionSchema.parse({ tags: ["React", " react "] }).tags,
    ).toEqual(["react"]);
  });

  it("accepts a lowercase difficulty", () => {
    // ACT & ASSERT
    expect(updateQuestionSchema.parse({ difficulty: "hard" })).toEqual({
      difficulty: "hard",
    });
  });

  it("rejects an empty body", () => {
    // ACT
    const result = updateQuestionSchema.safeParse({});

    // ASSERT
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Send at least one field");
  });

  it.each([
    ["an unknown key", { foo: 1 }],
    ["an invalid difficulty", { difficulty: "impossible" }],
    ["an uppercase difficulty", { difficulty: "HARD" }],
    ["an empty title", { title: "" }],
    [
      "more than 10 tags",
      { tags: Array.from({ length: 11 }, (_, i) => `t${i}`) },
    ],
  ])("rejects %s", (_name, input) => {
    // ACT & ASSERT
    expect(updateQuestionSchema.safeParse(input).success).toBe(false);
  });
});

describe("updateQuestionSchema - answer length", () => {
  it("accepts 20,000 characters and rejects 20,001", () => {
    // ACT & ASSERT
    expect(
      updateQuestionSchema.safeParse({ answer: "a".repeat(20000) }).success,
    ).toBe(true);
    expect(
      updateQuestionSchema.safeParse({ answer: "a".repeat(20001) }).success,
    ).toBe(false);
  });
});

describe("updateQuestionSchema - label", () => {
  it("accepts a label and trims it", () => {
    // ACT & ASSERT
    expect(updateQuestionSchema.parse({ label: " Event loop " })).toEqual({
      label: "Event loop",
    });
  });

  it("accepts null to remove the label", () => {
    // ACT & ASSERT
    expect(updateQuestionSchema.parse({ label: null })).toEqual({
      label: null,
    });
  });

  it.each(["", "   ", "a".repeat(21)])("rejects the label %j", (label) => {
    // ACT & ASSERT
    expect(updateQuestionSchema.safeParse({ label }).success).toBe(false);
  });
});
