import type { Server } from "node:http";
import { logger, serializeError } from "./utils/logger";

type ShutdownOptions = {
  server: Pick<Server, "close" | "closeIdleConnections">;
  // Closes the database connections (Prisma)
  disconnect: () => Promise<void>;
  // How long in-flight requests get before the process is stopped anyway
  timeoutMs?: number;
  // The process, injectable so the tests do not stop the test runner
  proc?: Pick<NodeJS.Process, "on" | "exit">;
};

// Crash handling and a clean stop (INT-51).
//
// - SIGTERM (what a host sends on every deploy) and SIGINT: stop accepting new
//   connections, let the requests in flight finish, close the database
//   connections, then exit 0.
// - An unhandled rejection or an uncaught exception: log the error with its
//   stack, then do the same clean stop but exit 1, so the host restarts a
//   process that is in an unknown state. Nothing is swallowed.
// - If the requests do not finish in time, the process exits 1 anyway.
// Calling it again while it is stopping does nothing.
export const registerProcessHandlers = ({
  server,
  disconnect,
  timeoutMs = 10_000,
  proc = process,
}: ShutdownOptions) => {
  let stopping = false;

  const shutdown = (reason: string, exitCode: number) => {
    if (stopping) return;
    stopping = true;
    logger.info("process.shutdown", { reason, exitCode, timeoutMs });

    const forceTimer = setTimeout(() => {
      logger.error("process.shutdown_forced", { reason, timeoutMs });
      proc.exit(1);
    }, timeoutMs);
    // The timer alone must not keep the process alive
    forceTimer.unref();

    // Stops accepting connections and calls back when the last one has ended
    server.close(async (closeError) => {
      let code = exitCode;
      if (closeError) {
        logger.error("process.close_failed", {
          error: serializeError(closeError),
        });
        code = code || 1;
      }
      try {
        await disconnect();
      } catch (error) {
        logger.error("process.disconnect_failed", {
          error: serializeError(error),
        });
        code = code || 1;
      }
      clearTimeout(forceTimer);
      logger.info("process.stopped", { exitCode: code });
      proc.exit(code);
    });
    // Keep-alive connections with no request running would hold close() open
    server.closeIdleConnections();
  };

  proc.on("SIGTERM", () => shutdown("SIGTERM", 0));
  proc.on("SIGINT", () => shutdown("SIGINT", 0));
  proc.on("unhandledRejection", (reason: unknown) => {
    logger.error("process.unhandled_rejection", {
      error: serializeError(reason),
    });
    shutdown("unhandledRejection", 1);
  });
  proc.on("uncaughtException", (error: Error) => {
    logger.error("process.uncaught_exception", {
      error: serializeError(error),
    });
    shutdown("uncaughtException", 1);
  });

  return shutdown;
};
