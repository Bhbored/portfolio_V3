import { api } from "../app/shared/api/api";

export function buildFolderPath(projectFolder: string): string {
  return projectFolder
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function uploadImage(
  file: File,
  projectFolder: string,
): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", buildFolderPath(projectFolder));

  const data = await api<{
    imageUrl?: string;
    url?: string;
    publicUrl?: string;
  }>("/api/uploads", { method: "POST", body: formData });
  const url = data.imageUrl ?? data.url ?? data.publicUrl;
  if (!url) {
    throw new Error("Upload succeeded but no image URL was returned");
  }
  return url;
}

export async function uploadImages(
  files: File[],
  projectFolder: string,
): Promise<string[]> {
  return Promise.all(files.map((file) => uploadImage(file, projectFolder)));
}
