import app from "./app";
import { NODE_ENV, PORT } from "./config";
import { prisma } from "./db";
import { registerProcessHandlers } from "./shutdown";
import { logger } from "./utils/logger";

const server = app.listen(PORT, () => {
  logger.info("server.started", { port: PORT, env: NODE_ENV });
});

registerProcessHandlers({ server, disconnect: () => prisma.$disconnect() });
