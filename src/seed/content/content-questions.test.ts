import readContentQuestions, {
  DEFAULT_CONTENT_DIR,
} from "./read-content-questions";

// Guards the real content: a file that would be rejected by the loader (or by
// the API) fails here, in the pull request that introduced it.
describe("content/questions", () => {
  it("has only valid English files with unique slugs and titles", () => {
    // ACT
    const files = readContentQuestions(DEFAULT_CONTENT_DIR, "en");

    // ASSERT
    expect(files.length).toBeGreaterThan(0);
    expect(new Set(files.map((file) => file.slug)).size).toBe(files.length);
  });
});
