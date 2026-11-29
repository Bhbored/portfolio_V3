export function resolveMediaUrl(url: string | null | undefined): string {
  return url?.trim() ?? "";
}

export function projectSlug(title: string): string {
  return title.toLowerCase().trim().replace(/\s+/g, "-");
}
