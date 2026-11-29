import { Router } from "express";
import multer from "multer";
import { HttpError } from "../errors.ts";
import { requireAuth } from "../middleware/auth.ts";
import { asyncHandler } from "../middleware/error.ts";
import {
  appendBackupLog,
  isAutoBackupEnabled,
  listBackupLogs,
} from "../repositories/backups.ts";
import { backupSettingsPatchSchema } from "../schemas.ts";
import {
  buildSnapshot,
  importSnapshot,
  listRemoteBackups,
  MAX_BACKUP_BYTES,
  noteContentChanged,
  serializeSnapshot,
  updateAutoBackup,
  uploadSnapshot,
} from "../services/backup.ts";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BACKUP_BYTES },
});

export const backupsRouter = Router();

backupsRouter.use(requireAuth);

backupsRouter.get(
  "/export",
  asyncHandler((_req, res) => {
    const snapshot = buildSnapshot();
    const stamp = snapshot.exportedAt.replace(/[:.]/g, "-");
    res.setHeader("Content-Type", "application/json");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="portfolio-v1-${stamp}.json"`,
    );
    res.send(serializeSnapshot(snapshot));
  }),
);

backupsRouter.get(
  "/settings",
  asyncHandler((_req, res) => {
    res.json({ autoBackup: isAutoBackupEnabled() });
  }),
);

backupsRouter.patch(
  "/settings",
  asyncHandler((req, res) => {
    const body = backupSettingsPatchSchema.parse(req.body);
    res.json(updateAutoBackup(body.autoBackup));
  }),
);

backupsRouter.get(
  "/logs",
  asyncHandler((_req, res) => {
    res.json(listBackupLogs());
  }),
);

backupsRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.json(await listRemoteBackups());
  }),
);

backupsRouter.post(
  "/upload",
  asyncHandler(async (_req, res) => {
    const result = await uploadSnapshot("manual");
    res.status(201).json({
      key: result.key,
      exportedAt: result.snapshot.exportedAt,
      retentionWarning: result.retentionWarning,
    });
  }),
);

backupsRouter.post(
  "/import",
  upload.single("file"),
  asyncHandler((req, res) => {
    const file = req.file;
    if (!file) throw new HttpError(400, "A JSON backup file is required");
    let raw: unknown;
    try {
      raw = JSON.parse(file.buffer.toString("utf8"));
    } catch {
      throw new HttpError(400, "Backup file is not valid JSON");
    }
    try {
      const snapshot = importSnapshot(raw);
      noteContentChanged();
      res.json({
        schemaVersion: snapshot.schemaVersion,
        exportedAt: snapshot.exportedAt,
      });
    } catch (error) {
      if (error instanceof HttpError) {
        appendBackupLog("error", error.message);
      }
      throw error;
    }
  }),
);
