import {
  describeTarget,
  findProblems,
  formatReport,
  readDbSecurityReport,
  type DbSecurityReport,
} from "./db-security-check";

const goodReport = (
  overrides: Partial<DbSecurityReport> = {},
): DbSecurityReport => ({
  user: "interview_app",
  isSuperuser: false,
  canCreateRoles: false,
  canCreateDatabases: false,
  ownedTables: 0,
  canCreateInPublicSchema: false,
  appTables: 3,
  writableAppTables: 3,
  tls: { enabled: true, version: "TLSv1.3" },
  isLocalHost: false,
  ...overrides,
});

describe("findProblems", () => {
  it("finds nothing wrong with a least-privilege user on an encrypted connection", () => {
    // ACT & ASSERT
    expect(findProblems(goodReport())).toEqual([]);
  });

  it.each([
    ["a superuser", { isSuperuser: true }, "superuser"],
    ["a user that can create roles", { canCreateRoles: true }, "create roles"],
    [
      "a user that can create databases",
      { canCreateDatabases: true },
      "create databases",
    ],
    ["the owner of tables", { ownedTables: 3 }, "owns 3 table(s)"],
    [
      "a user that can create objects in public",
      { canCreateInPublicSchema: true },
      "public schema",
    ],
    [
      "a user that cannot write every table",
      { writableAppTables: 1 },
      "cannot read and write 2 of the 3 tables",
    ],
    [
      "an unencrypted remote connection",
      { tls: { enabled: false, version: null } },
      "not encrypted",
    ],
  ])("reports %s", (_name, overrides, expected) => {
    // ACT
    const problems = findProblems(goodReport(overrides));

    // ASSERT
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(expected);
  });

  it("accepts a local database without TLS", () => {
    // ACT & ASSERT
    expect(
      findProblems(
        goodReport({
          tls: { enabled: false, version: null },
          isLocalHost: true,
        }),
      ),
    ).toEqual([]);
  });

  it("lists every problem of an owner account", () => {
    // ACT
    const problems = findProblems(
      goodReport({
        isSuperuser: true,
        canCreateRoles: true,
        canCreateDatabases: true,
        ownedTables: 4,
        canCreateInPublicSchema: true,
      }),
    );

    // ASSERT
    expect(problems).toHaveLength(5);
  });
});

describe("formatReport", () => {
  it("prints the user and the checks, never a connection string", () => {
    // ACT
    const text = formatReport(goodReport());

    // ASSERT
    expect(text).toContain("database user:            interview_app");
    expect(text).toContain("reads and writes tables:  3 of 3");
    expect(text).toContain("TLS:                      yes (TLSv1.3)");
    expect(text).not.toContain("postgresql://");
  });

  it("says when the database is local and has no TLS", () => {
    // ACT
    const text = formatReport(
      goodReport({ tls: { enabled: false, version: null }, isLocalHost: true }),
    );

    // ASSERT
    expect(text).toContain("no (local database)");
  });
});

describe("readDbSecurityReport", () => {
  it("builds the report from the four queries and detects a local host", async () => {
    // ARRANGE
    const answers = [
      [
        {
          name: "owner",
          rolsuper: true,
          rolcreaterole: true,
          rolcreatedb: false,
        },
      ],
      [{ n: 3 }],
      [{ can: true }],
      [{ total: 3, ok: 3 }],
    ];
    const query = jest.fn().mockImplementation(async () => answers.shift());

    // ACT
    const report = await readDbSecurityReport(
      query,
      "postgresql://owner:secret@localhost:5432/db",
      { enabled: false, version: null },
    );

    // ASSERT
    expect(query).toHaveBeenCalledTimes(4);
    expect(report).toEqual({
      user: "owner",
      isSuperuser: true,
      canCreateRoles: true,
      canCreateDatabases: false,
      ownedTables: 3,
      canCreateInPublicSchema: true,
      appTables: 3,
      writableAppTables: 3,
      tls: { enabled: false, version: null },
      isLocalHost: true,
    });
  });

  it("treats a remote host as remote", async () => {
    // ARRANGE
    const answers = [
      [
        {
          name: "app",
          rolsuper: false,
          rolcreaterole: false,
          rolcreatedb: false,
        },
      ],
      [{ n: 0 }],
      [{ can: false }],
      [{ total: 3, ok: 3 }],
    ];
    const query = jest.fn().mockImplementation(async () => answers.shift());

    // ACT
    const report = await readDbSecurityReport(
      query,
      "postgresql://app:secret@ep-example.neon.tech/db?sslmode=require",
      { enabled: true, version: "TLSv1.3" },
    );

    // ASSERT
    expect(report.isLocalHost).toBe(false);
    expect(report.tls).toEqual({ enabled: true, version: "TLSv1.3" });
    expect(findProblems(report)).toEqual([]);
  });
});

describe("describeTarget", () => {
  it("shows the host and the database, never the user or the password", () => {
    // ACT
    const text = describeTarget(
      "postgresql://interview_app:s3cret@ep-example.neon.tech/neondb?sslmode=require",
    );

    // ASSERT
    expect(text).toBe("ep-example.neon.tech/neondb");
    expect(text).not.toContain("s3cret");
    expect(text).not.toContain("interview_app");
  });

  it("includes the port when there is one", () => {
    // ACT & ASSERT
    expect(
      describeTarget(
        "postgresql://postgres:postgres@localhost:5432/interview_catalog",
      ),
    ).toBe("localhost:5432/interview_catalog");
  });

  it("does not throw on text that is not a connection string", () => {
    // ACT & ASSERT
    expect(describeTarget("not a url")).toBe("(not a valid connection string)");
  });
});
