import { parseArgs } from "node:util";
import { API_KEY } from "../config";
import readContentQuestions, {
  DEFAULT_CONTENT_DIR,
} from "./content/read-content-questions";
import {
  applySyncPlan,
  fetchExistingQuestions,
  planSync,
} from "./content/sync-questions";

const USAGE = `Loads the questions of content/questions into an API.

  npm run content:load -- [--url <api>] [--lang en] [--dir <folder>] [--apply]

  --url    API address, without /api (default http://localhost:3000)
  --lang   language of the files to load (default en)
  --dir    folder with the files (default content/questions)
  --apply  really create and update the questions; without it, only the plan is shown

The API key is read from the LOAD_API_KEY environment variable. For a local API
it can be left out (API_KEY from .env is used). For a remote API type it without
leaving it in your shell history:  read -s LOAD_API_KEY; export LOAD_API_KEY`;

const isLocal = (url: URL) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);

const run = async () => {
  const { values } = parseArgs({
    options: {
      url: { type: "string", default: "http://localhost:3000" },
      lang: { type: "string", default: "en" },
      dir: { type: "string", default: DEFAULT_CONTENT_DIR },
      apply: { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) {
    console.log(USAGE);
    return;
  }

  const baseUrl = new URL(values.url);
  if (baseUrl.protocol !== "https:" && !isLocal(baseUrl)) {
    throw new Error("A remote API must use https");
  }
  const target = baseUrl.origin;

  const files = readContentQuestions(values.dir, values.lang);
  console.log(`${files.length} valid files (${values.lang}) in ${values.dir}`);

  const plan = planSync(
    files.map((file) => file.question),
    await fetchExistingQuestions(target),
  );
  console.log(
    `Plan for ${target}: ${plan.create.length} to create, ` +
      `${plan.update.length} to update, ${plan.unchanged.length} unchanged`,
  );
  plan.create.forEach((question) => console.log(`  create  ${question.title}`));
  plan.update.forEach(({ question }) =>
    console.log(`  update  ${question.title}`),
  );

  if (!values.apply) {
    console.log("Nothing was written. Run again with --apply to do it.");
    return;
  }

  let apiKey = process.env.LOAD_API_KEY;
  if (!apiKey && isLocal(baseUrl)) apiKey = API_KEY;
  if (!apiKey) throw new Error("Set LOAD_API_KEY to write to a remote API");

  const result = await applySyncPlan({
    baseUrl: target,
    apiKey,
    plan,
    log: console.log,
  });
  console.log(
    `Done: ${result.created} created, ${result.updated} updated, ${result.unchanged} unchanged`,
  );
};

run().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
