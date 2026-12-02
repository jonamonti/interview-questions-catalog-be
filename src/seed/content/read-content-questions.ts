import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import parseQuestionFile, { type QuestionFile } from "./parse-question-file";

export const DEFAULT_CONTENT_DIR = join(process.cwd(), "content", "questions");

// Reads every `*.<language>.md` file of a folder, in file name order. It throws
// on the first invalid file, and when two files share a slug or a title.
const readContentQuestions = (
  dir: string,
  language: string,
): QuestionFile[] => {
  const files = readdirSync(dir)
    .filter((name) => name.endsWith(`.${language}.md`))
    .sort();

  const questions = files.map((name) =>
    parseQuestionFile(name, readFileSync(join(dir, name), "utf8")),
  );

  const slugs = new Set<string>();
  const titles = new Set<string>();
  for (const { slug, question } of questions) {
    if (slugs.has(slug)) throw new Error(`Duplicate slug: ${slug}`);
    if (titles.has(question.title)) {
      throw new Error(`Duplicate title: ${question.title}`);
    }
    slugs.add(slug);
    titles.add(question.title);
  }

  return questions;
};

export default readContentQuestions;
