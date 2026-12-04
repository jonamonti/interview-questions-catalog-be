import dotenv from "dotenv";
import { assertSecureDatabaseUrl } from "./utils/assert-secure-database-url";
import { assertStrongApiKey } from "./utils/assert-strong-api-key";

dotenv.config({ quiet: true });

const required = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
};

const integer = (name: string, fallback: number, min: number): number => {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min) {
    throw new Error(`${name} must be an integer of at least ${min}`);
  }
  return value;
};

export const PORT = Number(process.env.PORT) || 3000;
export const NODE_ENV = process.env.NODE_ENV || "development";
export const DATABASE_URL = required("DATABASE_URL");
// Production must not talk to a remote database in the clear
assertSecureDatabaseUrl(DATABASE_URL, NODE_ENV);
export const API_KEY = required("API_KEY");
// During a key rotation the old key keeps working for a while (see "Rotating the
// API key" in the README). Empty or missing means no second key.
export const API_KEY_PREVIOUS = process.env.API_KEY_PREVIOUS || undefined;
// In production a weak or example key stops the API at start
assertStrongApiKey("API_KEY", API_KEY, NODE_ENV);
if (API_KEY_PREVIOUS !== undefined) {
  if (API_KEY_PREVIOUS === API_KEY) {
    throw new Error("API_KEY_PREVIOUS must be different from API_KEY");
  }
  assertStrongApiKey("API_KEY_PREVIOUS", API_KEY_PREVIOUS, NODE_ENV);
}
// Origin lock (see "Origin lock" in the README): when set, the API only answers
// requests that carry this value in the x-origin-secret header, which the CDN in
// front adds. Anyone calling the host address directly, around the CDN and its
// protections, gets a 403. Empty or missing means no lock (development, tests).
export const ORIGIN_SECRET = process.env.ORIGIN_SECRET || undefined;
if (ORIGIN_SECRET !== undefined) {
  if (ORIGIN_SECRET === API_KEY || ORIGIN_SECRET === API_KEY_PREVIOUS) {
    throw new Error("ORIGIN_SECRET must be different from the API keys");
  }
  assertStrongApiKey("ORIGIN_SECRET", ORIGIN_SECRET, NODE_ENV);
}
export const CORS_ORIGINS = (
  process.env.CORS_ORIGINS || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Number of reverse proxies in front of the API (0 when it faces clients
// directly). It decides which address counts as the client's, so the rate
// limits see real visitors and not the proxy.
export const TRUST_PROXY = integer("TRUST_PROXY", 0, 0);

// Rate limits per client address. The window is shared by the three limits.
export const RATE_LIMIT_WINDOW_MS = integer("RATE_LIMIT_WINDOW_MS", 60_000, 1);
// Every request to the API.
export const RATE_LIMIT_MAX = integer("RATE_LIMIT_MAX", 120, 1);
// POST, PATCH and DELETE requests.
export const RATE_LIMIT_WRITE_MAX = integer("RATE_LIMIT_WRITE_MAX", 20, 1);
// Write requests answered with 401 (a wrong or missing API key).
export const RATE_LIMIT_AUTH_FAIL_MAX = integer(
  "RATE_LIMIT_AUTH_FAIL_MAX",
  10,
  1,
);
