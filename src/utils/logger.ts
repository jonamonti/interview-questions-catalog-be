import { API_KEY, API_KEY_PREVIOUS, DATABASE_URL, NODE_ENV } from "../config";

type Level = "info" | "warn" | "error";
type LogFields = Record<string, unknown>;

// An error as plain data, with its stack: for the log, never for a response.
export const serializeError = (error: unknown) =>
  error instanceof Error
    ? {
        name: error.name,
        message: error.message,
        stack: error.stack,
        code: "code" in error ? String(error.code) : undefined,
      }
    : { message: String(error) };

const databasePassword = (url: string | undefined) => {
  try {
    return url ? decodeURIComponent(new URL(url).password) : undefined;
  } catch {
    return undefined;
  }
};

// The secrets that must never reach a log line, even by accident (for example
// inside an error message): the API keys and the database password. Very short
// values are skipped, so a development key like "x" does not mangle the logs.
const secrets = () =>
  [API_KEY, API_KEY_PREVIOUS, databasePassword(DATABASE_URL)].filter(
    (value): value is string => typeof value === "string" && value.length >= 8,
  );

const redact = (line: string) =>
  secrets().reduce(
    (text, secret) => text.split(secret).join("[redacted]"),
    line,
  );

const write = (level: Level, event: string, fields: LogFields = {}) => {
  // The tests would only get noise; the ones about logging turn it on.
  if (NODE_ENV === "test") return;
  const line = redact(
    JSON.stringify({ level, time: new Date().toISOString(), event, ...fields }),
  );
  if (level === "error") console.error(line);
  else console.log(line);
};

// One JSON object per line, easy to read in the host's log viewer and to filter
// with a tool. `event` says what happened (http.request, security.auth_failed,
// http.error, process.shutdown...). Callers pass only plain facts: never a
// request body, a header, a key or personal data.
export const logger = {
  info: (event: string, fields?: LogFields) => write("info", event, fields),
  warn: (event: string, fields?: LogFields) => write("warn", event, fields),
  error: (event: string, fields?: LogFields) => write("error", event, fields),
};
