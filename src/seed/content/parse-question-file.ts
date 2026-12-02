import {
  createQuestionSchema,
  type CreateQuestionRequest,
} from "../../modules/question/schemas/create-question.schema";

export type QuestionFile = {
  slug: string;
  language: string;
  verified: string;
  question: CreateQuestionRequest;
};

const REQUIRED_KEYS = [
  "slug",
  "language",
  "title",
  "difficulty",
  "tags",
  "verified",
] as const;
// May be left out of a file
const OPTIONAL_KEYS = ["label"] as const;

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

// The header is not YAML: every line is `key: value`, split at the first colon,
// so a title can contain colons and quotes. Tags are written as `[a, b, c]`.
const parseHeader = (header: string, fileName: string) => {
  const values: Record<string, string> = {};
  for (const line of header.split(/\r?\n/)) {
    const separator = line.indexOf(":");
    if (separator === -1) {
      throw new Error(`${fileName}: header line without a colon: "${line}"`);
    }
    const key = line.slice(0, separator).trim();
    if (![...REQUIRED_KEYS, ...OPTIONAL_KEYS].includes(key as never)) {
      throw new Error(`${fileName}: unknown header key "${key}"`);
    }
    values[key] = line.slice(separator + 1).trim();
  }
  for (const key of REQUIRED_KEYS) {
    if (!values[key])
      throw new Error(`${fileName}: missing header key "${key}"`);
  }
  return values;
};

const parseTags = (value: string, fileName: string) => {
  const match = value.match(/^\[(.*)\]$/);
  if (!match) throw new Error(`${fileName}: tags must look like [a, b, c]`);
  return match[1]
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
};

// Reads one `<slug>.<language>.md` file and checks it with the same schema the
// API uses for POST /api/questions, so a file that parses here is accepted there.
const parseQuestionFile = (fileName: string, text: string): QuestionFile => {
  const match = text.match(FRONT_MATTER);
  if (!match) throw new Error(`${fileName}: missing the --- header`);

  const header = parseHeader(match[1], fileName);
  if (fileName !== `${header.slug}.${header.language}.md`) {
    throw new Error(
      `${fileName}: the file name must be ${header.slug}.${header.language}.md`,
    );
  }

  const result = createQuestionSchema.safeParse({
    title: header.title,
    label: header.label,
    answer: match[2],
    difficulty: header.difficulty,
    tags: parseTags(header.tags, fileName),
  });
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`${fileName}: ${problems}`);
  }

  return {
    slug: header.slug,
    language: header.language,
    verified: header.verified,
    question: result.data,
  };
};

export default parseQuestionFile;
