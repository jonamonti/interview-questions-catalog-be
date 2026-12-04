// config.ts reads process.env when it is imported, so each case loads a fresh
// copy of it with its own environment.
const load = (env: Record<string, string | undefined>) => {
  const saved = { ...process.env };
  Object.assign(process.env, env);
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[key];
  }
  try {
    let loaded: typeof import("./config") | undefined;
    jest.isolateModules(() => {
      loaded = jest.requireActual<typeof import("./config")>("./config");
    });
    return loaded!;
  } finally {
    process.env = saved;
  }
};

const production = {
  NODE_ENV: "production",
  DATABASE_URL: "postgresql://app:secret@localhost:5432/db",
};
const strong =
  "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";
const other =
  "9f8e7d6c5b4a39281706f5e4d3c2b1a09f8e7d6c5b4a39281706f5e4d3c2b1a0";

describe("config - API keys", () => {
  it("starts in production with a strong key", () => {
    // ACT & ASSERT
    expect(load({ ...production, API_KEY: strong }).API_KEY).toBe(strong);
  });

  it.each([
    ["a short key", "short-key"],
    ["the placeholder of .env.example", "some-api-key"],
    ["one repeated character", "z".repeat(40)],
  ])("refuses to start in production with %s", (_name, key) => {
    // ACT & ASSERT
    expect(() => load({ ...production, API_KEY: key })).toThrow(/API_KEY/);
  });

  it("does not print the key when it refuses it", () => {
    // ACT
    let message = "";
    try {
      load({ ...production, API_KEY: "my-weak-key" });
    } catch (error) {
      message = (error as Error).message;
    }

    // ASSERT
    expect(message).toContain("API_KEY");
    expect(message).not.toContain("my-weak-key");
  });

  it.each(["development", "test"])(
    "keeps working with a short key in %s",
    (nodeEnv) => {
      // ACT & ASSERT
      expect(
        load({ ...production, NODE_ENV: nodeEnv, API_KEY: "short" }).API_KEY,
      ).toBe("short");
    },
  );

  it("accepts a second key for a rotation, and checks it like the first", () => {
    // ACT
    const config = load({
      ...production,
      API_KEY: strong,
      API_KEY_PREVIOUS: other,
    });

    // ASSERT
    expect(config.API_KEY_PREVIOUS).toBe(other);
    expect(() =>
      load({ ...production, API_KEY: strong, API_KEY_PREVIOUS: "weak" }),
    ).toThrow(/API_KEY_PREVIOUS/);
  });

  it("treats an empty API_KEY_PREVIOUS as no second key", () => {
    // ACT & ASSERT
    expect(
      load({ ...production, API_KEY: strong, API_KEY_PREVIOUS: "" })
        .API_KEY_PREVIOUS,
    ).toBeUndefined();
  });

  it("refuses a second key equal to the first", () => {
    // ACT & ASSERT
    expect(() =>
      load({ ...production, API_KEY: strong, API_KEY_PREVIOUS: strong }),
    ).toThrow("must be different");
  });
});

describe("config - origin lock", () => {
  it("is off when ORIGIN_SECRET is not set", () => {
    // ACT & ASSERT
    expect(
      load({ ...production, API_KEY: strong }).ORIGIN_SECRET,
    ).toBeUndefined();
  });

  it("accepts a strong secret in production", () => {
    // ACT & ASSERT
    expect(
      load({ ...production, API_KEY: strong, ORIGIN_SECRET: other })
        .ORIGIN_SECRET,
    ).toBe(other);
  });

  it("refuses a weak secret in production, without printing it", () => {
    // ACT
    let message = "";
    try {
      load({ ...production, API_KEY: strong, ORIGIN_SECRET: "weak-secret-x" });
    } catch (error) {
      message = (error as Error).message;
    }

    // ASSERT
    expect(message).toMatch(/ORIGIN_SECRET/);
    expect(message).not.toContain("weak-secret-x");
  });

  it("refuses a secret equal to the API key", () => {
    // ACT & ASSERT
    expect(() =>
      load({ ...production, API_KEY: strong, ORIGIN_SECRET: strong }),
    ).toThrow(/different/);
  });
});
