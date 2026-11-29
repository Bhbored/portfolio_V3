import { db } from "../db.ts";
import { HttpError } from "../errors.ts";
import { nowIso } from "../lib/ids.ts";
import {
  deleteBackupObject,
  listBackupPrefix,
  putBackupObject,
} from "../lib/r2.ts";
import { replaceAllContent } from "../repositories/content.ts";
import {
  appendBackupLog,
  isAutoBackupEnabled,
  isBackupPending,
  markContentInitialized,
  setAutoBackupEnabled,
  setBackupPending,
} from "../repositories/backups.ts";
import { backupV1Schema, type BackupV1 } from "../schemas.ts";

export const BACKUP_PREFIX = "snapshots/";
export const SNAPSHOT_KEY = /^snapshots\/v1-[^/]+\.json$/;
export const MAX_BACKUP_BYTES = 32 * 1024 * 1024;
const KEEP_COUNT = 10;
const DEBOUNCE_MS = 30_000;

let pendingTimer: ReturnType<typeof setTimeout> | null = null;
let uploadInFlight: Promise<void> | null = null;
let queuedRevision = false;

type SnapshotRow = Record<string, unknown>;

export function buildSnapshot(): BackupV1 {
  return backupV1Schema.parse({
    schemaVersion: 1,
    exportedAt: nowIso(),
    personalInfo:
      (db.prepare("SELECT * FROM personal_info LIMIT 1").get() as
        | SnapshotRow
        | undefined) ?? null,
    categories: db.prepare("SELECT * FROM skill_categories").all(),
    certificates: db.prepare("SELECT * FROM certificates").all(),
    skills: db.prepare("SELECT * FROM skills").all(),
    projects: db.prepare("SELECT * FROM projects").all(),
    experiences: db.prepare("SELECT * FROM experiences").all(),
    educations: db.prepare("SELECT * FROM educations").all(),
  });
}

export function serializeSnapshot(snapshot: BackupV1) {
  const body = `${JSON.stringify(snapshot, null, 2)}\n`;
  if (Buffer.byteLength(body) > MAX_BACKUP_BYTES) {
    throw new HttpError(
      413,
      `Snapshot exceeds ${MAX_BACKUP_BYTES / (1024 * 1024)} MiB`,
    );
  }
  return body;
}

export function parseBackupSnapshot(raw: unknown): BackupV1 {
  const parsed = backupV1Schema.safeParse(raw);
  if (!parsed.success) {
    const versionIssue = parsed.error.issues.find((issue) =>
      issue.path.includes("schemaVersion"),
    );
    throw new HttpError(
      400,
      versionIssue?.message ??
        parsed.error.issues[0]?.message ??
        "Invalid backup file",
    );
  }
  return parsed.data;
}

function isSnapshotKey(key: string) {
  return SNAPSHOT_KEY.test(key);
}

async function pruneOldBackups() {
  const objects = (await listBackupPrefix(BACKUP_PREFIX)).filter((item) =>
    isSnapshotKey(item.key),
  );
  const extra = objects.slice(KEEP_COUNT);
  for (const item of extra) {
    await deleteBackupObject(item.key);
    appendBackupLog("info", `Removed older backup ${item.key}`);
  }
}

export async function uploadSnapshot(reason: "manual" | "auto"): Promise<{
  key: string;
  snapshot: BackupV1;
  retentionWarning?: string;
}> {
  const snapshot = buildSnapshot();
  const body = serializeSnapshot(snapshot);
  const stamp = snapshot.exportedAt.replace(/[:.]/g, "-");
  const key = `${BACKUP_PREFIX}v1-${stamp}.json`;
  try {
    await putBackupObject({
      key,
      body: Buffer.from(body),
      contentType: "application/json",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Backup upload failed";
    appendBackupLog("error", message);
    throw error;
  }
  appendBackupLog(
    "info",
    reason === "auto" ? `Auto-backup uploaded ${key}` : `Uploaded ${key}`,
  );
  try {
    await pruneOldBackups();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not prune old backups";
    const retentionWarning = `Snapshot saved, but retention failed: ${message}`;
    appendBackupLog("error", retentionWarning);
    return { key, snapshot, retentionWarning };
  }
  return { key, snapshot };
}

export async function listRemoteBackups() {
  return (await listBackupPrefix(BACKUP_PREFIX)).filter((item) =>
    isSnapshotKey(item.key),
  );
}

export function importSnapshot(raw: unknown) {
  const snapshot = parseBackupSnapshot(raw);
  replaceAllContent({
    personalInfo: snapshot.personalInfo ?? undefined,
    categories: snapshot.categories,
    certificates: snapshot.certificates,
    skills: snapshot.skills,
    projects: snapshot.projects,
    experiences: snapshot.experiences,
    educations: snapshot.educations,
  });
  markContentInitialized();
  appendBackupLog("info", `Imported v1 snapshot from ${snapshot.exportedAt}`);
  return snapshot;
}

export function clearBackupTimer() {
  if (pendingTimer) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
}

function scheduleDebouncedUpload() {
  clearBackupTimer();
  pendingTimer = setTimeout(() => {
    pendingTimer = null;
    void runScheduledUpload().catch(() => {
      /* uploadSnapshot already logged; keep the API process alive */
    });
  }, DEBOUNCE_MS);
}

async function runScheduledUpload() {
  if (uploadInFlight) {
    queuedRevision = true;
    setBackupPending(true);
    return uploadInFlight;
  }
  uploadInFlight = (async () => {
    try {
      do {
        queuedRevision = false;
        await uploadSnapshot("auto");
        if (queuedRevision && isAutoBackupEnabled()) {
          setBackupPending(true);
          continue;
        }
        setBackupPending(false);
      } while (queuedRevision && isAutoBackupEnabled());
    } catch {
      /* logged in uploadSnapshot; pending flag stays so startup can retry */
    } finally {
      uploadInFlight = null;
    }
  })();
  return uploadInFlight;
}

export function noteContentChanged() {
  if (!isAutoBackupEnabled()) {
    clearBackupTimer();
    return;
  }
  setBackupPending(true);
  scheduleDebouncedUpload();
}

export function resumePendingBackup() {
  if (!isAutoBackupEnabled() || !isBackupPending()) return;
  scheduleDebouncedUpload();
}

export function updateAutoBackup(enabled: boolean) {
  setAutoBackupEnabled(enabled);
  appendBackupLog(
    "info",
    enabled ? "Auto-backup turned on" : "Auto-backup turned off",
  );
  if (!enabled) {
    clearBackupTimer();
    queuedRevision = false;
    setBackupPending(false);
  } else if (isBackupPending()) {
    scheduleDebouncedUpload();
  }
  return { autoBackup: enabled };
}
