// Prisma 7 config. Env is loaded here for the Prisma CLI (migrate/seed/studio).
// Next.js loads .env.local natively at runtime, so we keep .env.local as the
// single source of truth and point the CLI at it too.
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config(); // fall back to .env if present

import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
