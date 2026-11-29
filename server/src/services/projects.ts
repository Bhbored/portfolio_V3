import { db } from "../db.ts"
import { HttpError } from "../errors.ts"
import {
  getProject,
  insertProjectRow,
  listProjects,
  setProjectHierarchy,
  updateProjectRow,
} from "../repositories/content.ts"

const HIERARCHY_TEMP = -1

function sortProjects<T extends { hierarchy: number; created_at: string }>(
  projects: T[],
): T[] {
  return [...projects].sort((a, b) => {
    const byHierarchy = a.hierarchy - b.hierarchy
    if (byHierarchy !== 0) return byHierarchy
    return (b.created_at || "").localeCompare(a.created_at || "")
  })
}

type ProjectInput = Parameters<typeof insertProjectRow>[0]

export function listSortedProjects() {
  return sortProjects(listProjects())
}

export function createProject(input: ProjectInput) {
  return db.transaction(() => {
    const projects = listProjects()
    const target = Math.max(1, input.hierarchy || 1)
    const occupant = projects.find((p) => p.hierarchy === target)
    if (occupant?.id) {
      setProjectHierarchy(occupant.id, projects.length + 1)
    }
    return insertProjectRow({ ...input, hierarchy: target })
  })()
}

export function updateProject(id: string, input: Partial<ProjectInput>) {
  return db.transaction(() => {
    const current = getProject(id)
    if (!current) throw new HttpError(404, "Project not found")
    if (input.hierarchy != null) {
      const target = Math.max(1, input.hierarchy)
      const previous = current.hierarchy
      if (target !== previous) {
        const occupant = listProjects().find(
          (p) => p.hierarchy === target && p.id !== id,
        )
        if (occupant?.id) {
          setProjectHierarchy(id, HIERARCHY_TEMP)
          setProjectHierarchy(occupant.id, previous)
        }
      }
      return updateProjectRow(id, { ...input, hierarchy: target })
    }
    return updateProjectRow(id, input)
  })()
}
