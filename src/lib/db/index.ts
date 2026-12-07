import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { hashPassword } from '@/lib/auth/password';
import { SCHEMA_SQL } from '@/lib/db/schema';

export interface InitialAdminOptions {
  username?: string;
  password?: string;
  realName?: string;
  codename?: string;
}

const globalForDb = globalThis as unknown as {
  __xmasDb?: Database.Database;
  __xmasDbPath?: string;
};

/**
 * Open and initialize a SQLite database with WAL, foreign keys, schema, and default party settings.
 */
export function createDatabase(dbPath: string): Database.Database {
  const isMemory = dbPath === ':memory:';
  const resolvedPath = isMemory ? dbPath : path.resolve(dbPath);

  if (!isMemory) {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new Database(resolvedPath);
  if (!isMemory) {
    db.pragma('journal_mode = WAL');
  }
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  db.exec(SCHEMA_SQL);
  db.prepare(`INSERT OR IGNORE INTO party_settings (id) VALUES (1)`).run();

  return db;
}

/**
 * Seed the initial postmaster admin account when no admin exists yet.
 */
export function ensureInitialAdmin(
  db: Database.Database,
  options?: InitialAdminOptions,
): boolean {
  const existingAdmin = db
    .prepare(`SELECT id FROM participants WHERE role = 'admin' LIMIT 1`)
    .get() as { id: string } | undefined;

  if (existingAdmin) {
    return false;
  }

  const username = (options?.username ?? process.env.ADMIN_INIT_USERNAME ?? '').trim();
  const password = (options?.password ?? process.env.ADMIN_INIT_PASSWORD ?? '').trim();
  const realName = (options?.realName ?? process.env.ADMIN_INIT_REAL_NAME ?? '邮局长').trim();
  const codename = (options?.codename ?? process.env.ADMIN_INIT_CODENAME ?? '圣诞邮局长').trim();

  if (!username || !password) {
    return false;
  }

  const conflict = db
    .prepare(`SELECT id FROM participants WHERE username = ? OR codename = ? LIMIT 1`)
    .get(username, codename) as { id: string } | undefined;

  if (conflict) {
    return false;
  }

  db.prepare(
    `INSERT INTO participants (id, real_name, username, codename, password_hash, role)
     VALUES (?, ?, ?, ?, ?, 'admin')`,
  ).run(randomUUID(), realName, username, codename, hashPassword(password));

  return true;
}

/**
 * Return the singleton SQLite database instance for server runtime handlers.
 */
export function getDb(): Database.Database {
  const dbPath = process.env.DATABASE_PATH?.trim() || './data/xmas-post.db';

  if (globalForDb.__xmasDb && globalForDb.__xmasDbPath === dbPath) {
    return globalForDb.__xmasDb;
  }

  if (globalForDb.__xmasDb) {
    globalForDb.__xmasDb.close();
  }

  const db = createDatabase(dbPath);
  ensureInitialAdmin(db);

  globalForDb.__xmasDb = db;
  globalForDb.__xmasDbPath = dbPath;

  return db;
}
