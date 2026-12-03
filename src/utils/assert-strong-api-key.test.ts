import {
  assertStrongApiKey,
  MIN_API_KEY_LENGTH,
} from "./assert-strong-api-key";

const strong =
  "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";

describe("assertStrongApiKey", () => {
  it("accepts a long random key in production", () => {
    // ACT & ASSERT
    expect(() =>
      assertStrongApiKey("API_KEY", strong, "production"),
    ).not.toThrow();
  });

  it("accepts a key of exactly the minimum length", () => {
    // ACT & ASSERT
    expect(() =>
      assertStrongApiKey(
        "API_KEY",
        "abcdefghijklmnopqrstuvwxyz012345",
        "production",
      ),
    ).not.toThrow();
    expect(MIN_API_KEY_LENGTH).toBe(32);
  });

  it("refuses a short key in production", () => {
    // ACT & ASSERT
    expect(() =>
      assertStrongApiKey("API_KEY", "short-key", "production"),
    ).toThrow("at least 32 characters");
  });

  it.each([
    "some-api-key-some-api-key-some-api-key",
    "Test-API-Key-0123456789-0123456789-0123",
    "prefix-0123456789-changeme-0123456789-x",
    "0123456789-0123456789-SECRET-0123456789",
    "0123456789-0123456789-0123-Password-012",
  ])("refuses a long key that contains a placeholder: %j", (key) => {
    // ACT & ASSERT
    expect(key.length).toBeGreaterThanOrEqual(MIN_API_KEY_LENGTH);
    expect(() => assertStrongApiKey("API_KEY", key, "production")).toThrow(
      "placeholder",
    );
  });

  it("refuses one repeated character even when long enough", () => {
    // ACT & ASSERT
    expect(() =>
      assertStrongApiKey("API_KEY", "a".repeat(40), "production"),
    ).toThrow("one repeated character");
  });

  it("names the variable it checks", () => {
    // ACT & ASSERT
    expect(() =>
      assertStrongApiKey("API_KEY_PREVIOUS", "x", "production"),
    ).toThrow("API_KEY_PREVIOUS");
  });

  it("never prints the value in the message", () => {
    // ARRANGE
    const value = "my-secret-but-short";

    // ACT
    let message = "";
    try {
      assertStrongApiKey("API_KEY", value, "production");
    } catch (error) {
      message = (error as Error).message;
    }

    // ASSERT
    expect(message).not.toBe("");
    expect(message).not.toContain(value);
  });

  it.each(["development", "test"])("accepts any key in %s", (nodeEnv) => {
    // ACT & ASSERT
    expect(() => assertStrongApiKey("API_KEY", "x", nodeEnv)).not.toThrow();
  });
});
