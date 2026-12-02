import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import readContentQuestions from "./read-content-questions";

let dir: string;

const write = (name: string, slug: string, title: string, language = "en") =>
  writeFileSync(
    join(dir, name),
    `---\nslug: ${slug}\nlanguage: ${language}\ntitle: ${title}\ndifficulty: easy\ntags: [javascript, topic]\nverified: 2026-12-02\n---\n\nAnswer.\n`,
  );

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "content-"));
});

afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("readContentQuestions", () => {
  it("reads only the files of the language, in file name order", () => {
    // ARRANGE
    write("b-second.en.md", "b-second", "Second?");
    write("a-first.en.md", "a-first", "First?");
    write("a-first.es.md", "a-first", "¿Primero?", "es");
    writeFileSync(join(dir, "notes.txt"), "ignored");

    // ACT
    const files = readContentQuestions(dir, "en");

    // ASSERT
    expect(files.map((file) => file.slug)).toEqual(["a-first", "b-second"]);
  });

  it("rejects two questions with the same title", () => {
    // ARRANGE
    write("one.en.md", "one", "Same title?");
    write("two.en.md", "two", "Same title?");

    // ACT & ASSERT
    expect(() => readContentQuestions(dir, "en")).toThrow("Duplicate title");
  });

  it("names the invalid file", () => {
    // ARRANGE
    writeFileSync(join(dir, "broken.en.md"), "no header");

    // ACT & ASSERT
    expect(() => readContentQuestions(dir, "en")).toThrow("broken.en.md");
  });
});
