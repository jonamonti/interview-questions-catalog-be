import "dotenv/config";
import { Client } from "pg";
import {
  findProblems,
  formatReport,
  readDbSecurityReport,
} from "./db-security-check";

// npm run db:check
// Reads DATABASE_URL from the environment (or .env) and prints how the
// connection and the database user are set up. It never prints the connection
// string, and it only reads. Exit code 1 when something is wrong.
const run = async () => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Set DATABASE_URL first");

  const client = new Client({ connectionString });
  await client.connect();
  try {
    const report = await readDbSecurityReport(
      async <T>(sql: string) => (await client.query(sql)).rows as T[],
      connectionString,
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
