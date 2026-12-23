import { assertSecureDatabaseUrl } from "./assert-secure-database-url";

const remote = "postgresql://app:secret@ep-example.neon.tech/db";

describe("assertSecureDatabaseUrl", () => {
  it.each(["require", "verify-ca", "verify-full"])(
    "accepts sslmode=%s in production",
    (mode) => {
      // ACT & ASSERT
      expect(() =>
        assertSecureDatabaseUrl(`${remote}?sslmode=${mode}`, "production"),
      ).not.toThrow();
    },
  );

  it("accepts sslmode next to other options", () => {
    // ACT & ASSERT
    expect(() =>
      assertSecureDatabaseUrl(
        `${remote}?channel_binding=require&sslmode=require`,
        "production",
      ),
    ).not.toThrow();
  });

  it.each([
    ["no sslmode", remote],
    ["sslmode=disable", `${remote}?sslmode=disable`],
    ["sslmode=prefer", `${remote}?sslmode=prefer`],
    ["sslmode=allow", `${remote}?sslmode=allow`],
  ])("refuses %s in production", (_name, url) => {
    // ACT & ASSERT
    expect(() => assertSecureDatabaseUrl(url, "production")).toThrow(
      "sslmode=verify-full",
    );
  });

  it("does not check outside production", () => {
    // ACT & ASSERT
    expect(() => assertSecureDatabaseUrl(remote, "development")).not.toThrow();
    expect(() => assertSecureDatabaseUrl(remote, "test")).not.toThrow();
  });

  it.each(["localhost", "127.0.0.1"])(
    "lets a local database without TLS through (%s)",
    (host) => {
      // ACT & ASSERT
      expect(() =>
        assertSecureDatabaseUrl(
          `postgresql://postgres:postgres@${host}:5432/db`,
          "production",
        ),
      ).not.toThrow();
    },
  );

  it("refuses a connection string that is not a URL", () => {
    // ACT & ASSERT
    expect(() => assertSecureDatabaseUrl("not a url", "production")).toThrow(
      "not a valid connection string",
    );
  });
});
