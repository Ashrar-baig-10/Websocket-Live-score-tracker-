import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: [".env.local", ".env"], quiet: true });

const directUrl = process.env.DATABASE_URL;

export default defineConfig({
  schema: "./src/db/schema.js",
  out: "./drizzle",
  dialect: "postgresql",
  ...(directUrl ? { dbCredentials: { url: directUrl } } : {}),
});
