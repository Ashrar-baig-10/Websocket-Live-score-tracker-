import { sql } from "drizzle-orm";
import { db, pool } from "../db.js";

try {
  const result = await db.execute(sql`SELECT version()`);
  console.log("Postgres version:", result.rows[0].version);
} finally {
  await pool.end();
}
