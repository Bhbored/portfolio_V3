import { queryOptions } from "@tanstack/react-query";
import { api, apiDownload } from "../../shared/api/api";
import { STALE_TIME } from "../../shared/api/query";

export interface BackupFile {
  key: string;
  lastModified: string;
  size: number;
}

export interface BackupLog {
  id: string;
  level: "info" | "error";
  message: string;
  created_at: string;
}

export interface BackupSettings {
  autoBackup: boolean;
}

export const backupKeys = {
  all: ["backups"] as const,
  list: () => [...backupKeys.all, "list"] as const,
  settings: () => [...backupKeys.all, "settings"] as const,
  logs: () => [...backupKeys.all, "logs"] as const,
};

export function fetchBackupFiles() {
  return api<BackupFile[]>("/api/backups");
}

export function fetchBackupSettings() {
  return api<BackupSettings>("/api/backups/settings");
}

export function fetchBackupLogs() {
  return api<BackupLog[]>("/api/backups/logs");
}

export function updateBackupSettings(autoBackup: boolean) {
  return api<BackupSettings>("/api/backups/settings", {
    method: "PATCH",
    body: JSON.stringify({ autoBackup }),
  });
}

export function uploadBackupNow() {
  return api<{
    key: string;
    exportedAt: string;
    retentionWarning?: string;
  }>("/api/backups/upload", {
    method: "POST",
  });
}

export function downloadBackup() {
  return apiDownload("/api/backups/export");
}

export function importBackupFile(file: File) {
  const body = new FormData();
  body.append("file", file);
  return api<{ schemaVersion: number; exportedAt: string }>(
    "/api/backups/import",
    {
      method: "POST",
      body,
    },
  );
}

export const backupQueries = {
  list: () =>
    queryOptions({
      queryKey: backupKeys.list(),
      queryFn: fetchBackupFiles,
      staleTime: STALE_TIME,
    }),
  settings: () =>
    queryOptions({
      queryKey: backupKeys.settings(),
      queryFn: fetchBackupSettings,
      staleTime: 0,
    }),
  logs: () =>
    queryOptions({
      queryKey: backupKeys.logs(),
      queryFn: fetchBackupLogs,
      staleTime: 0,
      refetchInterval: 5000,
    }),
};
