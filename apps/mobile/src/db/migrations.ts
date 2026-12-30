import * as SQLite from "expo-sqlite";
/** Add new numbered migrations only; never drop user data during upgrades. */
type Migration={version:number;up:(db:SQLite.SQLiteDatabase)=>Promise<void>};
const migrations:Migration[]=[
 {version:1,up:async db=>{await db.execAsync(`
 CREATE TABLE IF NOT EXISTS metadata(key TEXT PRIMARY KEY NOT NULL,value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS config_history(id TEXT PRIMARY KEY NOT NULL,created_at TEXT NOT NULL,title TEXT NOT NULL,before_json TEXT NOT NULL,after_json TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS config_templates(id TEXT PRIMARY KEY NOT NULL,name TEXT NOT NULL,description TEXT NOT NULL,config_json TEXT NOT NULL);
 `);}},
 {version:2,up:async db=>{await db.execAsync("CREATE TABLE IF NOT EXISTS undone_changes(change_id TEXT PRIMARY KEY NOT NULL, undone_at TEXT NOT NULL);");}},
 {version:3,up:async db=>{await db.execAsync("CREATE TABLE IF NOT EXISTS life_progress(module_id TEXT NOT NULL,item_id TEXT NOT NULL,completed_at TEXT NOT NULL,PRIMARY KEY(module_id,item_id));");}},
 {version:4,up:async db=>{await db.execAsync("CREATE TABLE IF NOT EXISTS quest_completions(day_key TEXT NOT NULL,quest_id TEXT NOT NULL,xp INTEGER NOT NULL DEFAULT 0,gold INTEGER NOT NULL DEFAULT 0,completed_at TEXT NOT NULL,PRIMARY KEY(day_key,quest_id));");}},
 {version:5,up:async db=>{await db.execAsync("CREATE TABLE IF NOT EXISTS boss_challenge_rewards(week_key TEXT PRIMARY KEY NOT NULL,xp INTEGER NOT NULL DEFAULT 0,gold INTEGER NOT NULL DEFAULT 0,claimed_at TEXT NOT NULL);");}},
 {version:6,up:async db=>{await db.execAsync(`
 CREATE TABLE IF NOT EXISTS tasks(
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  due_date TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL
 );
 CREATE INDEX IF NOT EXISTS tasks_due_date_idx ON tasks(due_date);
 `);}}
];
export async function migrateDatabase(db:SQLite.SQLiteDatabase){const row=await db.getFirstAsync<{user_version:number}>("PRAGMA user_version");const current=row?.user_version??0;for(const m of migrations){if(m.version<=current)continue;await db.withTransactionAsync(async()=>{await m.up(db);await db.execAsync("PRAGMA user_version = "+m.version);});}}
