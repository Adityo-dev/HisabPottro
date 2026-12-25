import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'hisabpottro.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS _migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const v1 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM _migrations WHERE version = 1'
  );
  if (!v1) {
    await db.runAsync(
      'INSERT INTO _migrations (version, name, applied_at) VALUES (?, ?, ?)',
      [1, 'foundation_bootstrap', new Date().toISOString()]
    );
  }

  const v2 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM _migrations WHERE version = 2'
  );
  if (!v2) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS shops (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        business_type TEXT NOT NULL,
        phone TEXT NOT NULL,
        address TEXT NOT NULL,
        currency_code TEXT NOT NULL DEFAULT 'BDT',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        full_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        role TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        pin_hash TEXT NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id)
      );

      CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
      CREATE INDEX IF NOT EXISTS idx_users_shop ON users(shop_id);
    `);

    await db.runAsync(
      'INSERT INTO _migrations (version, name, applied_at) VALUES (?, ?, ?)',
      [2, 'auth_shops_users', new Date().toISOString()]
    );
  }
}

async function bootstrapDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await runMigrations(db);
  dbInstance = db;
  return db;
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }
  if (!initPromise) {
    initPromise = bootstrapDatabase().catch((error) => {
      initPromise = null;
      throw error;
    });
  }
  return initPromise;
}

export async function resetDatabaseConnection(): Promise<void> {
  if (dbInstance) {
    await dbInstance.closeAsync();
    dbInstance = null;
  }
  initPromise = null;
}
