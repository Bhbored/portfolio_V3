import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { hashSync } from "bcrypt";
import Database from "better-sqlite3";
import { env, serverRoot } from "./env.ts";
import { newId, nowIso } from "./lib/ids.ts";

mkdirSync(resolve(serverRoot, "data"), { recursive: true });

export const db = new Database(resolve(serverRoot, "data", "portfolio.db"));

db.pragma("journal_mode = WAL");
db.pragma("synchronous = NORMAL");
db.pragma("foreign_keys = ON");
db.pragma("cache_size = -32000");
db.pragma("temp_store = MEMORY");
db.pragma("mmap_size = 268435456");

function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS _schema_version (version INTEGER NOT NULL);

    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS personal_info (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL DEFAULT '',
      headline TEXT NOT NULL DEFAULT '',
      profile_image TEXT NOT NULL DEFAULT '',
      is_available_for_work INTEGER NOT NULL DEFAULT 0,
      social TEXT NOT NULL DEFAULT '{}',
      languages TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS skill_categories (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      priority INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL DEFAULT '',
      year TEXT NOT NULL DEFAULT '',
      link TEXT,
      priority INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS skills (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      icon INTEGER NOT NULL DEFAULT 0,
      priority INTEGER NOT NULL DEFAULT 1,
      skill_category_id TEXT REFERENCES skill_categories(id) ON DELETE SET NULL,
      certificate_id TEXT REFERENCES certificates(id) ON DELETE SET NULL,
      mastery_level INTEGER NOT NULL DEFAULT 0,
      is_new INTEGER NOT NULL DEFAULT 0,
      details TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      project_category INTEGER NOT NULL DEFAULT 0,
      hierarchy INTEGER NOT NULL DEFAULT 1,
      github_url TEXT NOT NULL DEFAULT '',
      live_url TEXT NOT NULL DEFAULT '',
      technologies TEXT NOT NULL DEFAULT '[]',
      key_features TEXT NOT NULL DEFAULT '[]',
      screenshots TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS experiences (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      company TEXT NOT NULL DEFAULT '',
      period TEXT NOT NULL DEFAULT '',
      priority INTEGER NOT NULL DEFAULT 1,
      description TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS educations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL DEFAULT '',
      year TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
      refresh_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS backup_logs (
      id TEXT PRIMARY KEY,
      level TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  db.prepare(
    "INSERT OR IGNORE INTO app_settings (key, value) VALUES ('auto_backup', '0')",
  ).run();
  db.prepare(
    "INSERT OR IGNORE INTO app_settings (key, value) VALUES ('backup_pending', '0')",
  ).run();

  const initialized = db
    .prepare("SELECT value FROM app_settings WHERE key = 'content_initialized'")
    .get() as { value: string } | undefined;
  if (initialized?.value !== "1") {
    const counts = db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM personal_info) +
          (SELECT COUNT(*) FROM projects) +
          (SELECT COUNT(*) FROM skills) +
          (SELECT COUNT(*) FROM skill_categories) +
          (SELECT COUNT(*) FROM certificates) +
          (SELECT COUNT(*) FROM experiences) +
          (SELECT COUNT(*) FROM educations) AS n`,
      )
      .get() as { n: number };
    if (counts.n > 0) {
      db.prepare(
        `INSERT INTO app_settings (key, value) VALUES ('content_initialized', '1')
         ON CONFLICT(key) DO UPDATE SET value = '1'`,
      ).run();
    }
  }

  const row = db.prepare("SELECT version FROM _schema_version").get() as
    | { version: number }
    | undefined;
  let version = row?.version ?? 0;
  const migrations: (() => void)[] = [];

  db.transaction(() => {
    for (let i = version; i < migrations.length; i++) {
      migrations[i]();
      version = i + 1;
    }
    if (row) {
      db.prepare("UPDATE _schema_version SET version = ?").run(version);
    } else {
      db.prepare("INSERT INTO _schema_version (version) VALUES (?)").run(
        version,
      );
    }
  })();
}

function seedAdmin() {
  const existing = db.prepare("SELECT id FROM admins LIMIT 1").get();
  if (existing) return;
  const now = nowIso();
  db.prepare(
    `INSERT INTO admins (id, email, password_hash, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(
    newId(),
    env.adminEmail.toLowerCase(),
    hashSync(env.adminPassword, 12),
    now,
    now,
  );
}

migrate();
seedAdmin();

export function resetAdminFromEnv() {
  const now = nowIso();
  const email = env.adminEmail.toLowerCase();
  const passwordHash = hashSync(env.adminPassword, 12);
  const existing = db.prepare("SELECT id FROM admins LIMIT 1").get() as
    | { id: string }
    | undefined;
  if (!existing) {
    db.prepare(
      `INSERT INTO admins (id, email, password_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(newId(), email, passwordHash, now, now);
    return;
  }
  db.prepare(
    `UPDATE admins SET email = ?, password_hash = ?, updated_at = ? WHERE id = ?`,
  ).run(email, passwordHash, now, existing.id);
  db.prepare("DELETE FROM sessions WHERE admin_id = ?").run(existing.id);
}

export function closeDb() {
  db.close();
}
