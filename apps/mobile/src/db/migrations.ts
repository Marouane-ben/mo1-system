/**
 * Database schema migration registry.
 * Never delete user tables during an app upgrade. Add a new numbered migration.
 */
import * as SQLite from "expo-sqlite";
export const DATABASE_SCHEMA_VERSION = 1;
type Migration = { version: number; up: (db: SQLite.SQLiteDatabase) => Promise<void> };
const migrations: Migration[] = [
  { version: 1, up: async db => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS config_history (id TEXT PRIMARY KEY NOT NULL, created_at TEXT NOT NULL, title TEXT NOT NULL, before_json TEXT NOT NULL, after_json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS config_templates (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL, config_json TEXT NOT NULL);
    `);
  } }
];
export async function migrateDatabase(db: SQLite.SQLiteDatabase) {
  const current = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  const version = current?.user_version ?? 0;
  for (const migration of migrations) {
    if (migration.version <= version) continue;
    await db.withTransactionAsync(async () => {
      await migration.up(db);
      await db.execAsync("PRAGMA user_version = " + migration.version);
    });
  }
}
