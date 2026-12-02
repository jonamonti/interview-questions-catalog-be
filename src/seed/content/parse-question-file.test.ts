import parseQuestionFile from "./parse-question-file";

const file = (
  overrides: Record<string, string> = {},
  body = "Short answer.\n\nMore detail.",
) => {
  const header = {
    slug: "what-is-a-closure",
    language: "en",
    title: "What is a closure?",
    difficulty: "medium",
    tags: "[javascript, closure]",
    verified: "2026-12-02",
    ...overrides,
  };
  const lines = Object.entries(header).map(
    ([key, value]) => `${key}: ${value}`,
  );
  return `---\n${lines.join("\n")}\n---\n\n${body}\n`;
};

describe("parseQuestionFile", () => {
  it("reads the header and the answer", () => {
    // ACT
    const result = parseQuestionFile("what-is-a-closure.en.md", file());

    // ASSERT
    expect(result).toEqual({
      slug: "what-is-a-closure",
      language: "en",
      verified: "2026-12-02",
      question: {
        title: "What is a closure?",
        answer: "Short answer.\n\nMore detail.",
        difficulty: "medium",
        tags: ["javascript", "closure"],
      },
    });
  });

  it("reads the optional label", () => {
    // ACT
    const { question } = parseQuestionFile(
      "what-is-a-closure.en.md",
      file({ label: "Closures" }),
    );

    // ASSERT
    expect(question.label).toBe("Closures");
  });

  it("rejects a label that is too long", () => {
    // ACT & ASSERT
    expect(() =>
      parseQuestionFile(
        "what-is-a-closure.en.md",
        file({ label: "a".repeat(21) }),
      ),
    ).toThrow("label");
  });

  it("keeps colons and quotes in the title", () => {
    // ARRANGE
    const title = 'What is "callback hell": the pyramid?';

    // ACT
    const { question } = parseQuestionFile(
      "what-is-a-closure.en.md",
      file({ title }),
    );

    // ASSERT
    expect(question.title).toBe(title);
  });

  it.each([
    ["no header", "Just text"],
    ["an unknown key", file({ author: "me" })],
    ["a header line without a colon", file().replace("---\n", "---\noops\n")],
    ["a missing key", file({ verified: "" })],
    ["tags without brackets", file({ tags: "javascript, closure" })],
  ])("rejects a file with %s", (_label, text) => {
    // ACT & ASSERT
    expect(() => parseQuestionFile("what-is-a-closure.en.md", text)).toThrow(
      "what-is-a-closure.en.md",
    );
  });

  it("rejects a file name that does not match the slug and language", () => {
    // ACT & ASSERT
    expect(() => parseQuestionFile("other-name.en.md", file())).toThrow(
      "the file name must be what-is-a-closure.en.md",
    );
  });

  it("rejects what the API would reject", () => {
    // ACT & ASSERT
    expect(() =>
      parseQuestionFile(
        "what-is-a-closure.en.md",
        file({ difficulty: "impossible" }),
      ),
    ).toThrow("difficulty");
    expect(() =>
      parseQuestionFile("what-is-a-closure.en.md", file({}, "a".repeat(20001))),
    ).toThrow("answer");
  });
});
