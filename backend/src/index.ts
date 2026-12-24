import "dotenv/config";
import { createApp } from "./app";
import { envServer } from "./config/env";
import { prisma } from "./lib/prisma";
import { isSetupRequired } from "./lib/setup";

async function bootstrap() {
  // Validate env at boot so missing keys fail fast
  const port = envServer.PORT;
  const app = createApp();

  const server = app.listen(port, () => {
    console.log(`\n🚀 Backend server running on http://localhost:${port}`);
    console.log(`   Environment: ${envServer.NODE_ENV}`);
    console.log(`   Auth URL:    ${envServer.BETTER_AUTH_URL}`);
    console.log(`   Frontend:    ${envServer.FRONTEND_URL}\n`);

    // Check first-time setup asynchronously so boot never hangs if DB is starting up
    isSetupRequired(true).catch(() => {});
  });

  const shutdown = async (signal: string) => {
    console.log(`\nReceived ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect().catch(() => {});
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

bootstrap().catch((error) => {
  console.error("Failed to start backend server:", error);
  process.exit(1);
});
