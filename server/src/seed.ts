import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { db } from "./db.ts"
import { serverRoot } from "./env.ts"
import { replaceAllContent } from "./repositories/content.ts"

type SeedFile = {
  personalInfo?: Record<string, unknown>
  categories: Record<string, unknown>[]
  certificates: Record<string, unknown>[]
  skills: Record<string, unknown>[]
  projects: Record<string, unknown>[]
  experiences: Record<string, unknown>[]
  educations: Record<string, unknown>[]
}

function isEmpty(): boolean {
  const projects = db.prepare("SELECT COUNT(*) AS n FROM projects").get() as {
    n: number
  }
  const info = db.prepare("SELECT COUNT(*) AS n FROM personal_info").get() as {
    n: number
  }
  return projects.n === 0 && info.n === 0
}

export function seedPublishedContent() {
  if (!isEmpty()) return
  const path = resolve(serverRoot, "seed", "content.json")
  if (!existsSync(path)) {
    console.warn("Published content tables are empty and server/seed/content.json is missing")
    return
  }
  const data = JSON.parse(readFileSync(path, "utf8")) as SeedFile
  replaceAllContent({
    personalInfo: data.personalInfo,
    categories: data.categories ?? [],
    certificates: data.certificates ?? [],
    skills: data.skills ?? [],
    projects: data.projects ?? [],
    experiences: data.experiences ?? [],
    educations: data.educations ?? [],
  })
  console.log("Loaded published content from server/seed/content.json")
}
