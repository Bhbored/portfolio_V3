import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Upload, HardDriveDownload } from "lucide-react";
import { useToast } from "../../../shared/components/Toast";
import { personalInfoKeys } from "../../landing/personal-info.service";
import { projectKeys } from "../../projects/projects.service";
import { skillKeys } from "../../skills/skills.service";
import { certificateKeys } from "../../certificates/certificates.service";
import { experienceKeys } from "../../experience/experiences.service";
import { educationKeys } from "../../education/educations.service";
import {
  backupKeys,
  backupQueries,
  downloadBackup,
  importBackupFile,
  updateBackupSettings,
  uploadBackupNow,
} from "../backups.service";
import {
  PageHeader,
  PrimaryButton,
  SecondaryButton,
} from "../components/AdminForm";

function fileName(key: string) {
  return key.split("/").pop() ?? key;
}

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function BackupsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  const settingsQuery = useQuery(backupQueries.settings());
  const filesQuery = useQuery(backupQueries.list());
  const logsQuery = useQuery(backupQueries.logs());

  const autoBackup = settingsQuery.data?.autoBackup ?? false;

  const invalidateBackups = async () => {
    await queryClient.invalidateQueries({ queryKey: backupKeys.all });
  };

  const invalidateContent = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: personalInfoKeys.all }),
      queryClient.invalidateQueries({ queryKey: projectKeys.all }),
      queryClient.invalidateQueries({ queryKey: skillKeys.all }),
      queryClient.invalidateQueries({ queryKey: certificateKeys.all }),
      queryClient.invalidateQueries({ queryKey: experienceKeys.all }),
      queryClient.invalidateQueries({ queryKey: educationKeys.all }),
    ]);
  };

  const download = useMutation({
    mutationFn: downloadBackup,
    onSuccess: ({ blob, filename }) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
      toast.success({ title: "Snapshot downloaded" });
    },
    onError: (error) => {
      toast.error({
        title: "Could not download snapshot",
        description: error instanceof Error ? error.message : "Unknown error",
      });
    },
  });

  const upload = useMutation({
    mutationFn: uploadBackupNow,
    onSuccess: async (result) => {
      await invalidateBackups();
      if (result.retentionWarning) {
        toast.warning({
          title: "Snapshot saved",
          description: result.retentionWarning,
        });
        return;
      }
      toast.success({
        title: "Uploaded to R2",
        description: result.key,
      });
    },
    onError: (error) => {
      toast.error({
        title: "Could not upload snapshot",
        description: error instanceof Error ? error.message : "Unknown error",
      });
    },
  });

  const toggle = useMutation({
    mutationFn: (next: boolean) => updateBackupSettings(next),
    onSuccess: async (result) => {
      queryClient.setQueryData(backupKeys.settings(), result);
      await invalidateBackups();
      toast.success({
        title: result.autoBackup ? "Auto-backup on" : "Auto-backup off",
      });
    },
    onError: (error) => {
      toast.error({
        title: "Could not update auto-backup",
        description: error instanceof Error ? error.message : "Unknown error",
      });
    },
  });

  const restore = useMutation({
    mutationFn: (file: File) => importBackupFile(file),
    onSuccess: async () => {
      setPendingFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await invalidateBackups();
      await invalidateContent();
      toast.success({ title: "Published content replaced from the v1 file" });
    },
    onError: (error) => {
      toast.error({
        title: "Could not import snapshot",
        description: error instanceof Error ? error.message : "Unknown error",
      });
    },
  });

  const logs = logsQuery.data ?? [];
  const seenLogId = useRef<string | undefined>(undefined);

  useEffect(() => {
    const latest = logs[0]?.id;
    if (!latest) return;
    const previous = seenLogId.current;
    seenLogId.current = latest;
    if (!previous || previous === latest) return;
    const fresh: typeof logs = [];
    for (const log of logs) {
      if (log.id === previous) break;
      fresh.push(log);
    }
    if (
      fresh.some((log) =>
        /uploaded |removed older backup |snapshot saved/i.test(log.message),
      )
    ) {
      void queryClient.invalidateQueries({ queryKey: backupKeys.list() });
    }
  }, [logs, queryClient]);
  const files = filesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Backups"
        description="Download a v1 JSON snapshot, upload it to R2, or replace published content from a file. Admin login is not part of the snapshot."
      />

      <section className="rounded-xl border border-white/10 bg-surface-container-high p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-headline text-lg font-bold text-on-surface">
              Snapshot
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              Current database as schemaVersion 1 JSON. The committed example
              lives at server/backups/examples/v1.json.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <SecondaryButton
              onClick={() => download.mutate()}
              disabled={download.isPending}
            >
              <Download className="size-4" aria-hidden />
              {download.isPending ? "Preparing…" : "Download JSON"}
            </SecondaryButton>
            <PrimaryButton
              onClick={() => upload.mutate()}
              disabled={upload.isPending}
            >
              <Upload className="size-4" aria-hidden />
              {upload.isPending ? "Uploading…" : "Upload now"}
            </PrimaryButton>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-white/10 bg-surface-container-high p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-headline text-lg font-bold text-on-surface">
              Auto-backup
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              When on, content edits wait 30 seconds after the last change, then
              upload one snapshot. The R2 folder keeps the latest 10 files.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={autoBackup}
            disabled={toggle.isPending || settingsQuery.isPending}
            onClick={() => toggle.mutate(!autoBackup)}
            className={`relative h-8 w-14 shrink-0 cursor-pointer rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${
              autoBackup
                ? "border-primary/50 bg-primary/30"
                : "border-outline-variant/40 bg-surface-container-low"
            }`}
          >
            <span className="sr-only">Automatic backup</span>
            <span
              className={`absolute top-1 size-6 rounded-full bg-on-surface transition-transform ${
                autoBackup ? "left-7" : "left-1"
              }`}
            />
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-white/10 bg-surface-container-high p-6">
        <h2 className="font-headline text-lg font-bold text-on-surface">
          Import
        </h2>
        <p className="mt-1 text-sm text-on-surface-variant">
          Choose a v1 JSON file from this computer. Import wipes published
          content and replaces it. R2 files are not a restore source.
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          aria-label="Backup JSON file"
          className="mt-4 block w-full cursor-pointer font-body text-sm text-on-surface-variant file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary/15 file:px-3 file:py-2 file:font-label file:text-xs file:uppercase file:tracking-widest file:text-primary"
          onChange={(event) => {
            setPendingFile(event.target.files?.[0] ?? null);
          }}
        />
        {pendingFile && (
          <div className="mt-4 rounded-md border border-secondary/30 bg-secondary/10 p-4">
            <p className="font-body text-sm text-on-surface">
              Replace published content with {pendingFile.name}? Profile,
              projects, skills, and the rest will be wiped. Admin login stays.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <PrimaryButton
                onClick={() => restore.mutate(pendingFile)}
                disabled={restore.isPending}
              >
                <HardDriveDownload className="size-4" aria-hidden />
                {restore.isPending ? "Importing…" : "Replace content"}
              </PrimaryButton>
              <SecondaryButton
                onClick={() => {
                  setPendingFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                disabled={restore.isPending}
              >
                Cancel
              </SecondaryButton>
            </div>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-white/10 bg-surface-container-high p-6">
          <h2 className="font-headline text-lg font-bold text-on-surface">
            R2 folder
          </h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            Private snapshot objects. Latest 10 recognized backups are kept.
          </p>
          {filesQuery.isError ? (
            <p className="mt-4 font-body text-sm text-secondary" role="alert">
              {filesQuery.error instanceof Error
                ? filesQuery.error.message
                : "Could not list backups"}
            </p>
          ) : files.length === 0 ? (
            <p className="mt-4 font-body text-sm text-on-surface-variant">
              No remote snapshots yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {files.map((file) => (
                <li
                  key={file.key}
                  className="flex items-baseline justify-between gap-3 rounded-md border border-white/5 bg-surface-container-low/50 px-3 py-2"
                >
                  <span className="truncate font-label text-sm text-on-surface">
                    {fileName(file.key)}
                  </span>
                  <time
                    className="shrink-0 font-body text-xs text-on-surface-variant"
                    dateTime={file.lastModified}
                  >
                    {formatWhen(file.lastModified)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-white/10 bg-surface-container-high p-6">
          <h2 className="font-headline text-lg font-bold text-on-surface">
            Activity
          </h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            Upload, prune, import, and switch events.
          </p>
          {logs.length === 0 ? (
            <p className="mt-4 font-body text-sm text-on-surface-variant">
              No backup events yet.
            </p>
          ) : (
            <ol className="mt-4 max-h-80 space-y-2 overflow-y-auto font-body text-sm">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className={`rounded-md px-3 py-2 ${
                    log.level === "error"
                      ? "bg-secondary/10 text-secondary"
                      : "bg-surface-container-low/50 text-on-surface-variant"
                  }`}
                >
                  <time
                    className="block text-xs uppercase tracking-widest"
                    dateTime={log.created_at}
                  >
                    {formatWhen(log.created_at)}
                  </time>
                  <span className="mt-1 block text-on-surface">
                    {log.message}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
