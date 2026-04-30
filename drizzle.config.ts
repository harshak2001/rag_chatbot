import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";   // Imports Drizzle Kit config helper for type-safe configuration.

config({ path: ".env.local" });  // Loads environment variables from .env.local into process.env.

// Exports Drizzle Kit configuration used by drizzle-kit CLI commands.
export default defineConfig({
  // Folder where generated SQL migration files are written.
  out: "./migrations",
  // Path to the schema definition file Drizzle uses to detect changes.
  schema: "./src/lib/db/schema.ts",
  // Target SQL dialect for migration/query generation.
  dialect: "postgresql",
  // Credentials used to connect to the Postgres database.
  dbCredentials: {
    // Neon Postgres connection string from environment variables.
    url: process.env.NEON_DATABASE_URL!
  }
});
