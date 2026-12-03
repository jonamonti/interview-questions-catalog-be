import dotenv from "dotenv";
import type { TLSSocket } from "node:tls";
import { Client } from "pg";
import {
  describeTarget,
  findProblems,
  formatReport,
  readDbSecurityReport,
} from "./db-security-check";

// npm run db:check
// Reads DATABASE_URL from the shell environment, or from the .env file when the
// shell has none (that is the local database), and prints where it connected,
// how the database user is set up and whether the connection uses TLS. It never
// prints the user, the password or the connection string, and it only reads.
// Exit code 1 when something is wrong.
const run = async () => {
  const fromShell = Boolean(process.env.DATABASE_URL);
  dotenv.config({ quiet: true });
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Set DATABASE_URL first");

  console.log(`connecting to:            ${describeTarget(connectionString)}`);
  console.log(
    `connection string from:   ${fromShell ? "your shell (DATABASE_URL)" : "the .env file (not your shell: did the paste work?)"}`,
  );

  const client = new Client({ connectionString });
  await client.connect();
  try {
    // The socket of the connection: encrypted (a TLSSocket) or not
    const socket = (client as unknown as { connection: { stream: TLSSocket } })
      .connection.stream;
    const report = await readDbSecurityReport(
      async <T>(sql: string) => (await client.query(sql)).rows as T[],
      connectionString,
      {
        enabled: socket.encrypted === true,
        version: socket.encrypted === true ? socket.getProtocol() : null,
      },
    );
    console.log(formatReport(report));

    const problems = findProblems(report);
    if (problems.length === 0) {
      console.log("\nOK: least-privilege user and an encrypted connection.");
      return;
    }
    console.log("\nProblems:");
    problems.forEach((problem) => console.log(`  - ${problem}`));
    process.exitCode = 1;
  } finally {
    await client.end();
  }
};

run().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
