import { Router } from "express";
import multer from "multer";
import { env } from "../env.ts";
import { HttpError } from "../errors.ts";
import { requireAuth } from "../middleware/auth.ts";
import { asyncHandler } from "../middleware/error.ts";
import { uploadToR2 } from "../lib/r2.ts";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

function uniqueName(original: string): string {
  const ext = original.includes(".")
    ? original.slice(original.lastIndexOf("."))
    : "";
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
}

function folderPath(raw: unknown): string {
  const base = env.r2BaseFolder || "portfolio";
  const value = typeof raw === "string" ? raw.trim() : "";
  const cleaned = value
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\.\./g, "");
  if (!cleaned || cleaned === base) return base;
  if (cleaned.startsWith(`${base}/`)) return cleaned;
  return `${base}/${cleaned}`;
}

export const uploadsRouter = Router();

uploadsRouter.post(
  "/",
  requireAuth,
  upload.single("file"),
  asyncHandler(async (req, res) => {
    const file = req.file;
    if (!file) throw new HttpError(400, "A file is required");
    const key = `${folderPath(req.body.folder)}/${uniqueName(file.originalname)}`;
    const imageUrl = await uploadToR2({
      key,
      body: file.buffer,
      contentType: file.mimetype || "application/octet-stream",
    });
    res.status(201).json({ imageUrl });
  }),
);
