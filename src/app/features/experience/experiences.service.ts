import { queryOptions } from "@tanstack/react-query"
import { api } from "../../shared/api/api"
import {
  STALE_TIME,
  asStringArray,
  asTimestamp,
  stripTimestamps,
} from "../../shared/api/query"
import type { Experience, Writable } from "../../shared/types"

export type NewExperience = Writable<Experience>

export const experienceKeys = {
  all: ["experiences"] as const,
  list: () => [...experienceKeys.all, "list"] as const,
}

function normalizeExperience(row: Experience): Experience {
  return {
    ...row,
    period: row.period ?? "",
    priority: Number(row.priority ?? 1),
    description: asStringArray(row.description),
    created_at: asTimestamp(row.created_at),
    updated_at: asTimestamp(row.updated_at),
  }
}

export async function fetchExperiences(): Promise<Experience[]> {
  const rows = await api<Experience[]>("/api/experiences")
  return (rows ?? []).map(normalizeExperience)
}

export async function createExperience(
  row: NewExperience,
): Promise<Experience> {
  const data = await api<Experience>("/api/experiences", {
    method: "POST",
    body: JSON.stringify(stripTimestamps(row)),
  })
  return normalizeExperience(data)
}

export async function updateExperience(
  id: string,
  row: NewExperience,
): Promise<Experience> {
  const data = await api<Experience>(`/api/experiences/${id}`, {
    method: "PATCH",
    body: JSON.stringify(stripTimestamps(row)),
  })
  return normalizeExperience(data)
}

export async function deleteExperience(id: string): Promise<void> {
  await api(`/api/experiences/${id}`, { method: "DELETE" })
}

export const experienceQueries = {
  list: () =>
    queryOptions({
      queryKey: experienceKeys.list(),
      queryFn: fetchExperiences,
      staleTime: STALE_TIME,
    }),
}
