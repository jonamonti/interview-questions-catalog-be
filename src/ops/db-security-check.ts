// Checks how safely a database connection is set up (INT-52): is it encrypted,
// and does the database user have only the rights the API needs? It is run by
// hand with `npm run db:check` against the connection string you give it, so
// the production check never needs the secret to be written anywhere.

export type DbSecurityReport = {
  user: string;
  isSuperuser: boolean;
  canCreateRoles: boolean;
  canCreateDatabases: boolean;
  // Tables of the public schema owned by this user (it could drop or alter them)
  ownedTables: number;
  canCreateInPublicSchema: boolean;
  // The tables the API reads and writes (all but Prisma's own table) and how
  // many of them this user can read and write
  appTables: number;
  writableAppTables: number;
  tls: { enabled: boolean; version: string | null };
  isLocalHost: boolean;
};

type Query = <T>(sql: string) => Promise<T[]>;

const hostIsLocal = (connectionString: string) => {
  try {
    return ["localhost", "127.0.0.1", "[::1]", "::1"].includes(
      new URL(connectionString).hostname,
    );
  } catch {
    return false;
  }
};

// Where a connection string points, without the user and the password: the
// host and the database name are safe to print and make a mix-up between the
// local and the production database obvious.
export const describeTarget = (connectionString: string): string => {
  try {
    const url = new URL(connectionString);
    const database = url.pathname.replace(/^\//, "") || "(no database name)";
    return `${url.hostname}${url.port ? `:${url.port}` : ""}/${database}`;
  } catch {
    return "(not a valid connection string)";
  }
};

// What the client's own socket says about the connection. Read here, and not
// from the database (pg_stat_ssl), because a provider's proxy such as Neon's
// ends the TLS of the client, so the database only sees the link behind it.
export type ClientTls = { enabled: boolean; version: string | null };

export const readDbSecurityReport = async (
  query: Query,
  connectionString: string,
  tls: ClientTls,
): Promise<DbSecurityReport> => {
  const [role] = await query<{
    name: string;
    rolsuper: boolean;
    rolcreaterole: boolean;
    rolcreatedb: boolean;
  }>(
    `SELECT current_user AS name, rolsuper, rolcreaterole, rolcreatedb
       FROM pg_roles WHERE rolname = current_user`,
  );
  const [owned] = await query<{ n: number }>(
    `SELECT count(*)::int AS n FROM pg_tables
      WHERE schemaname = 'public' AND tableowner = current_user`,
  );
  const [create] = await query<{ can: boolean }>(
    `SELECT has_schema_privilege(current_user, 'public', 'CREATE') AS can`,
  );
  const [tables] = await query<{ total: number; ok: number }>(
    `SELECT count(*)::int AS total,
            (count(*) FILTER (WHERE has_table_privilege(
               current_user,
               format('%I.%I', schemaname, tablename),
               'SELECT') AND has_table_privilege(
               current_user,
               format('%I.%I', schemaname, tablename),
               'INSERT') AND has_table_privilege(
               current_user,
               format('%I.%I', schemaname, tablename),
               'UPDATE') AND has_table_privilege(
               current_user,
               format('%I.%I', schemaname, tablename),
               'DELETE')))::int AS ok
       FROM pg_tables
      WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`,
  );

  return {
    user: role.name,
    isSuperuser: role.rolsuper,
    canCreateRoles: role.rolcreaterole,
    canCreateDatabases: role.rolcreatedb,
    ownedTables: owned.n,
    canCreateInPublicSchema: create.can,
    appTables: tables.total,
    writableAppTables: tables.ok,
    tls,
    isLocalHost: hostIsLocal(connectionString),
  };
};

// What is wrong, in plain words. An empty list means the user is least-privilege
// and the connection is encrypted.
export const findProblems = (report: DbSecurityReport): string[] => {
  const problems: string[] = [];
  if (report.isSuperuser) problems.push("the user is a superuser");
  if (report.canCreateRoles) problems.push("the user can create roles");
  if (report.canCreateDatabases) problems.push("the user can create databases");
  if (report.ownedTables > 0)
    problems.push(
      `the user owns ${report.ownedTables} table(s), so it can drop or alter them (the app only needs to read and write rows)`,
    );
  if (report.canCreateInPublicSchema)
    problems.push("the user can create objects in the public schema");
  if (report.writableAppTables < report.appTables)
    problems.push(
      `the user cannot read and write ${report.appTables - report.writableAppTables} of the ${report.appTables} tables of the API`,
    );
  if (!report.tls.enabled && !report.isLocalHost)
    problems.push("the connection is not encrypted (no TLS)");
  return problems;
};

export const formatReport = (report: DbSecurityReport): string => {
  const yesNo = (value: boolean) => (value ? "yes" : "no");
  return [
    `database user:            ${report.user}`,
    `superuser:                ${yesNo(report.isSuperuser)}`,
    `can create roles:         ${yesNo(report.canCreateRoles)}`,
    `can create databases:     ${yesNo(report.canCreateDatabases)}`,
    `owns tables:              ${report.ownedTables}`,
    `can create in schema:     ${yesNo(report.canCreateInPublicSchema)}`,
    `reads and writes tables:  ${report.writableAppTables} of ${report.appTables}`,
    `TLS:                      ${report.tls.enabled ? `yes (${report.tls.version})` : report.isLocalHost ? "no (local database)" : "NO"}`,
  ].join("\n");
};
