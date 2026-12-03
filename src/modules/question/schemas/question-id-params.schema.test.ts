import {
  MAX_QUESTION_ID,
  questionIdParamsSchema,
} from "./question-id-params.schema";

describe("questionIdParamsSchema", () => {
  it("coerces a numeric string to a number", () => {
    // ACT & ASSERT
    expect(questionIdParamsSchema.parse({ id: "42" })).toEqual({ id: 42 });
  });

  it.each(["abc", "0", "-1", "1.5", ""])("rejects the id %j", (id) => {
    // ACT & ASSERT
    expect(questionIdParamsSchema.safeParse({ id }).success).toBe(false);
  });

  it("accepts the largest id the database can hold and refuses one more", () => {
    // ACT & ASSERT
    expect(
      questionIdParamsSchema.safeParse({ id: String(MAX_QUESTION_ID) }).success,
    ).toBe(true);
    expect(
      questionIdParamsSchema.safeParse({ id: String(MAX_QUESTION_ID + 1) })
        .success,
    ).toBe(false);
  });

  it("rejects unknown keys", () => {
    // ACT & ASSERT
    expect(questionIdParamsSchema.safeParse({ id: "1", foo: 1 }).success).toBe(
      false,
    );
  });
});
