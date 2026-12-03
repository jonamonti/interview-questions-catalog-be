export const MIN_API_KEY_LENGTH = 32;

// Phrases that come from examples or guesses. A key that contains one of them
// (compared in lowercase) is refused, so a placeholder padded or repeated to
// reach the minimum length does not get through. A random key will not contain
// one by chance.
const PLACEHOLDERS = [
  "some-api-key",
  "test-api-key",
  "your-api-key",
  "apikey",
  "changeme",
  "change-me",
  "secret",
  "password",
];

// In production a key must be long, not an example and not one repeated
// character. It throws with a message that names the variable and the rule but
// never prints the value. Outside production, any key is fine (the development
// and test keys are short on purpose).
export const assertStrongApiKey = (
  name: string,
  value: string,
  nodeEnv: string,
): void => {
  if (nodeEnv !== "production") return;

  if (value.length < MIN_API_KEY_LENGTH) {
    throw new Error(
      `In production ${name} must have at least ${MIN_API_KEY_LENGTH} characters (generate one with: openssl rand -hex 32)`,
    );
  }
  const lowercase = value.toLowerCase();
  if (PLACEHOLDERS.some((placeholder) => lowercase.includes(placeholder))) {
    throw new Error(
      `In production ${name} must not contain a placeholder from an example (generate one with: openssl rand -hex 32)`,
    );
  }
  if (new Set(value).size === 1) {
    throw new Error(
      `In production ${name} must not be one repeated character (generate one with: openssl rand -hex 32)`,
    );
  }
};
