import { queryOptions } from "@tanstack/react-query"
import { api } from "../../shared/api/api"
import {
  STALE_TIME,
  asStringArray,
  asTimestamp,
  stripTimestamps,
} from "../../shared/api/query"
import type { Skill, SkillCategory, Writable } from "../../shared/types"

export type NewSkill = Writable<Skill>
export type NewCategory = Writable<SkillCategory>

export const skillKeys = {
  all: ["skills"] as const,
  list: () => [...skillKeys.all, "list"] as const,
  categories: () => [...skillKeys.all, "categories"] as const,
}

function normalizeSkill(row: Skill): Skill {
  return {
    ...row,
    icon: row.icon ?? 0,
    priority: Number(row.priority ?? 1),
    mastery_level: Number(row.mastery_level ?? 0),
    is_new: row.is_new ?? false,
    details: asStringArray(row.details),
    created_at: asTimestamp(row.created_at),
    updated_at: asTimestamp(row.updated_at),
  }
}

function normalizeCategory(row: SkillCategory): SkillCategory {
  return {
    ...row,
    priority: Number(row.priority ?? 1),
    created_at: asTimestamp(row.created_at),
    updated_at: asTimestamp(row.updated_at),
  }
}

export async function fetchSkills(): Promise<Skill[]> {
  const rows = await api<Skill[]>("/api/skills")
  return (rows ?? []).map(normalizeSkill)
}

export async function createSkill(row: NewSkill): Promise<Skill> {
  const data = await api<Skill>("/api/skills", {
    method: "POST",
    body: JSON.stringify(stripTimestamps(row)),
  })
  return normalizeSkill(data)
}

export async function updateSkill(id: string, row: NewSkill): Promise<Skill> {
  const data = await api<Skill>(`/api/skills/${id}`, {
    method: "PATCH",
    body: JSON.stringify(stripTimestamps(row)),
  })
  return normalizeSkill(data)
}

export async function deleteSkill(id: string): Promise<void> {
  await api(`/api/skills/${id}`, { method: "DELETE" })
}

export async function fetchSkillCategories(): Promise<SkillCategory[]> {
  const rows = await api<SkillCategory[]>("/api/skill-categories")
  return (rows ?? []).map(normalizeCategory)
}

export async function createCategory(row: NewCategory): Promise<SkillCategory> {
  const data = await api<SkillCategory>("/api/skill-categories", {
    method: "POST",
    body: JSON.stringify(stripTimestamps(row)),
  })
  return normalizeCategory(data)
}

export async function updateCategory(
  id: string,
  row: NewCategory,
): Promise<SkillCategory> {
  const data = await api<SkillCategory>(`/api/skill-categories/${id}`, {
    method: "PATCH",
    body: JSON.stringify(stripTimestamps(row)),
  })
  return normalizeCategory(data)
}

export async function deleteCategory(id: string): Promise<void> {
  await api(`/api/skill-categories/${id}`, { method: "DELETE" })
}

export function getSkillsByCategoryId(
  skills: Skill[],
  categoryId: string,
): Skill[] {
  return skills.filter((s) => s.skill_category_id === categoryId)
}

export const skillQueries = {
  list: () =>
    queryOptions({
      queryKey: skillKeys.list(),
      queryFn: fetchSkills,
      staleTime: STALE_TIME,
    }),
  categories: () =>
    queryOptions({
      queryKey: skillKeys.categories(),
      queryFn: fetchSkillCategories,
      staleTime: STALE_TIME,
    }),
}
