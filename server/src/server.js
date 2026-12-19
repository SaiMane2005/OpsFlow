import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { readEnv } from "./config/env.js";

async function start() {
  const config = readEnv();
  await connectDatabase(config.MONGODB_URI);

  const server = createApp(config).listen(config.PORT, () => {
    console.log(`OpsFlow server running on port ${config.PORT}`);
  });

  let shuttingDown = false;
  async function shutdown() {
    if (shuttingDown) return;
    shuttingDown = true;

    const timeout = setTimeout(() => {
      console.error("Server shutdown timed out");
      process.exit(1);
    }, 10000);
    timeout.unref();

    try {
      if (server.listening) await new Promise((resolve) => server.close(resolve));
      await disconnectDatabase();
    } catch {
      console.error("Server shutdown failed");
      process.exitCode = 1;
    } finally {
      clearTimeout(timeout);
    }
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  server.on("error", (error) => {
    console.error("HTTP server failed:", error.code ?? error.name);
    process.exitCode = 1;
    void shutdown();
  });
}

start().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
