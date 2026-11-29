import { queryOptions } from "@tanstack/react-query"
import { api } from "../../shared/api/api"
import {
  STALE_TIME,
  asStringArray,
  asTimestamp,
  stripTimestamps,
} from "../../shared/api/query"
import type { Project, ProjectCategory, Writable } from "../../shared/types"

export type NewProject = Writable<Project>

export const projectKeys = {
  all: ["projects"] as const,
  list: () => [...projectKeys.all, "list"] as const,
}

function normalizeProject(row: Project): Project {
  return {
    ...row,
    description: row.description ?? "",
    image_url: row.image_url ?? "",
    project_category: (row.project_category ?? 0) as ProjectCategory,
    hierarchy: Number(row.hierarchy ?? 0),
    github_url: row.github_url ?? "",
    live_url: row.live_url ?? "",
    technologies: asStringArray(row.technologies),
    key_features: asStringArray(row.key_features),
    screenshots: asStringArray(row.screenshots),
    created_at: asTimestamp(row.created_at),
    updated_at: asTimestamp(row.updated_at),
  }
}

export function sortProjectsByHierarchy(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => {
    const byHierarchy = a.hierarchy - b.hierarchy
    if (byHierarchy !== 0) return byHierarchy
    return (b.created_at || "").localeCompare(a.created_at || "")
  })
}

export async function fetchProjects(): Promise<Project[]> {
  const rows = await api<Project[]>("/api/projects")
  return sortProjectsByHierarchy((rows ?? []).map(normalizeProject))
}

export async function createProject(row: NewProject): Promise<Project> {
  const data = await api<Project>("/api/projects", {
    method: "POST",
    body: JSON.stringify(stripTimestamps(row)),
  })
  return normalizeProject(data)
}

export async function updateProject(
  id: string,
  row: NewProject,
): Promise<Project> {
  const data = await api<Project>(`/api/projects/${id}`, {
    method: "PATCH",
    body: JSON.stringify(stripTimestamps(row)),
  })
  return normalizeProject(data)
}

export async function deleteProject(id: string): Promise<void> {
  await api(`/api/projects/${id}`, { method: "DELETE" })
}

export const projectQueries = {
  list: () =>
    queryOptions({
      queryKey: projectKeys.list(),
      queryFn: fetchProjects,
      staleTime: STALE_TIME,
    }),
}
