const TLS_MODES = ["require", "verify-ca", "verify-full"];

const isLocalHost = (hostname: string) =>
  ["localhost", "127.0.0.1", "[::1]", "::1"].includes(hostname);

// In production the connection to a remote database must ask for TLS
// (`sslmode=require` or stronger in the connection string). It throws with a
// clear message instead of starting an API that talks to its database in the
// clear. Local databases (the Docker one, or a proxy on the same machine) are
// exempt.
export const assertSecureDatabaseUrl = (
  databaseUrl: string,
  nodeEnv: string,
): void => {
  if (nodeEnv !== "production") return;

  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL is not a valid connection string");
  }
  if (isLocalHost(url.hostname)) return;

  const sslmode = url.searchParams.get("sslmode");
  if (sslmode === null || !TLS_MODES.includes(sslmode)) {
    throw new Error(
      "In production DATABASE_URL must ask for TLS: add ?sslmode=verify-full (or at least require) to the connection string",
    );
  }
};
