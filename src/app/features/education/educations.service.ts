import { queryOptions } from "@tanstack/react-query"
import { api } from "../../shared/api/api"
import { STALE_TIME, asTimestamp, stripTimestamps } from "../../shared/api/query"
import type { Education, Writable } from "../../shared/types"

export type NewEducation = Writable<Education>

export const educationKeys = {
  all: ["educations"] as const,
  list: () => [...educationKeys.all, "list"] as const,
}

function normalizeEducation(row: Education): Education {
  return {
    ...row,
    year: row.year ?? "",
    created_at: asTimestamp(row.created_at),
    updated_at: asTimestamp(row.updated_at),
  }
}

export async function fetchEducations(): Promise<Education[]> {
  const rows = await api<Education[]>("/api/educations")
  return (rows ?? []).map(normalizeEducation)
}

export async function createEducation(row: NewEducation): Promise<Education> {
  const data = await api<Education>("/api/educations", {
    method: "POST",
    body: JSON.stringify(stripTimestamps(row)),
  })
  return normalizeEducation(data)
}

export async function updateEducation(
  id: string,
  row: NewEducation,
): Promise<Education> {
  const data = await api<Education>(`/api/educations/${id}`, {
    method: "PATCH",
    body: JSON.stringify(stripTimestamps(row)),
  })
  return normalizeEducation(data)
}

export async function deleteEducation(id: string): Promise<void> {
  await api(`/api/educations/${id}`, { method: "DELETE" })
}

export const educationQueries = {
  list: () =>
    queryOptions({
      queryKey: educationKeys.list(),
      queryFn: fetchEducations,
      staleTime: STALE_TIME,
    }),
}
