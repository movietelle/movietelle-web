import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import { env } from "../env.js";

const { Pool } = pg;

function migrationsDirectory(): string {
  return path.resolve(process.cwd(), "migrations");
}

function migrationPool(): pg.Pool {
  const connectionString =
    env.postgres.databaseUrlUnpooled ?? env.postgres.databaseUrl;
  return new Pool({ connectionString });
}

export async function runMigrations(): Promise<void> {
  const pool = migrationPool();
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    const files = readdirSync(migrationsDirectory())
      .filter((name) => name.endsWith(".sql"))
      .toSorted((a, b) => a.localeCompare(b));
    for (const file of files) {
      const version = file.replace(/\.sql$/, "");
      const applied = await client.query(
        "SELECT 1 FROM schema_migrations WHERE version = $1",
        [version],
      );
      if (applied.rowCount && applied.rowCount > 0) {
        continue;
      }
      const sql = readFileSync(path.join(migrationsDirectory(), file), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query(
          "INSERT INTO schema_migrations (version) VALUES ($1)",
          [version],
        );
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } finally {
    client.release();
    await pool.end();
  }
}
