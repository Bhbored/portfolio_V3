import { db } from "../db.ts";
import { newId, nowIso } from "../lib/ids.ts";

const AUTO_BACKUP_KEY = "auto_backup";
const BACKUP_PENDING_KEY = "backup_pending";
const CONTENT_INITIALIZED_KEY = "content_initialized";
const LOG_LIMIT = 200;

function setting(key: string) {
  return db.prepare("SELECT value FROM app_settings WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
}

function putSetting(key: string, value: string) {
  db.prepare(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  ).run(key, value);
}

export function isAutoBackupEnabled() {
  return setting(AUTO_BACKUP_KEY)?.value === "1";
}

export function setAutoBackupEnabled(enabled: boolean) {
  putSetting(AUTO_BACKUP_KEY, enabled ? "1" : "0");
}

export function isBackupPending() {
  return setting(BACKUP_PENDING_KEY)?.value === "1";
}

export function setBackupPending(pending: boolean) {
  putSetting(BACKUP_PENDING_KEY, pending ? "1" : "0");
}

export function isContentInitialized() {
  return setting(CONTENT_INITIALIZED_KEY)?.value === "1";
}

export function markContentInitialized() {
  putSetting(CONTENT_INITIALIZED_KEY, "1");
}

export function appendBackupLog(level: "info" | "error", message: string) {
  db.prepare(
    `INSERT INTO backup_logs (id, level, message, created_at) VALUES (?, ?, ?, ?)`,
  ).run(newId(), level, message, nowIso());
  db.exec(`
    DELETE FROM backup_logs WHERE rowid NOT IN (
      SELECT rowid FROM backup_logs ORDER BY created_at DESC, rowid DESC LIMIT ${LOG_LIMIT}
    )
  `);
}

export function listBackupLogs(limit = 80) {
  return db
    .prepare(
      `SELECT id, level, message, created_at FROM backup_logs
       ORDER BY created_at DESC, rowid DESC LIMIT ?`,
    )
    .all(limit) as {
    id: string;
    level: "info" | "error";
    message: string;
    created_at: string;
  }[];
}
