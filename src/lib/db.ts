import { Pool } from "pg";

// PostgreSQL connection pool
const pool = new Pool({
  host: process.env.PG_HOST || "localhost",
  port: parseInt(process.env.PG_PORT || "5432"),
  user: process.env.PG_USER || "postgres",
  password: process.env.PG_PASSWORD || "ollo",
  database: process.env.PG_DATABASE || "bekasi_fiber_noc",
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

export default pool;

/**
 * Helper to run a query with automatic client release.
 */
export async function query(text: string, params?: unknown[]) {
  const result = await pool.query(text, params);
  return result;
}
