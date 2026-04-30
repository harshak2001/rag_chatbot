import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { config } from "dotenv";

// Load .env.local (only relevant outside Next.js runtime, e.g. drizzle-kit).
config({ path: ".env.local" });

// Create the SQL client fresh on every import so Next.js hot-reloads and
// Neon free-tier wake-ups don't leave a stale module-level connection.
const sql = neon(process.env.NEON_DATABASE_URL!);

export const db = drizzle(sql);

// Export raw sql client for running statements that Drizzle doesn't wrap (e.g. ANALYZE).
export { sql };
