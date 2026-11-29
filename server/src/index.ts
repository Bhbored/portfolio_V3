import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { closeDb } from "./db.ts";
import { env } from "./env.ts";
import { errorHandler } from "./middleware/error.ts";
import { seedPublishedContent } from "./seed.ts";
import { authRouter } from "./routes/auth.ts";
import { backupsRouter } from "./routes/backups.ts";
import { contentRouter } from "./routes/content.ts";
import { uploadsRouter } from "./routes/uploads.ts";
import { clearBackupTimer, resumePendingBackup } from "./services/backup.ts";

seedPublishedContent();
resumePendingBackup();

const app = express();
if (env.trustProxy) app.set("trust proxy", env.trustProxy);

app.use(helmet());
app.use(cors({ origin: env.allowedOrigins, credentials: true }));
app.use(compression());
app.use(express.json({ limit: "1mb" }));
app.use((req, res, next) => {
  const started = Date.now();
  res.on("finish", () => {
    console.log(
      `${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - started}ms`,
    );
  });
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/uploads", uploadsRouter);
app.use("/api/backups", backupsRouter);
app.use("/api", contentRouter);

app.use(errorHandler);

const server = app.listen(env.port, () => {
  console.log(`API listening on http://localhost:${env.port}`);
});

function shutdown() {
  clearBackupTimer();
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
