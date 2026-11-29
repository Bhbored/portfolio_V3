import { db } from "../db.ts"
import { HttpError } from "../errors.ts"
import { newId, nowIso } from "../lib/ids.ts"
import { stringifyJson } from "../lib/json.ts"
import {
  mapCategory,
  mapCertificate,
  mapEducation,
  mapExperience,
  mapPersonalInfo,
  mapProject,
  mapSkill,
} from "./mappers.ts"

type Row = Record<string, unknown>

function patchRow(
  table: string,
  id: string,
  input: Record<string, unknown>,
  options: {
    columns: readonly string[]
    jsonColumns?: readonly string[]
    boolColumns?: readonly string[]
    notFound: string
  },
): Row {
  const jsonSet = new Set(options.jsonColumns ?? [])
  const boolSet = new Set(options.boolColumns ?? [])
  const sets: string[] = []
  const values: unknown[] = []
  for (const key of options.columns) {
    if (!(key in input) || input[key] === undefined) continue
    sets.push(`${key} = ?`)
    const value = input[key]
    if (jsonSet.has(key)) values.push(stringifyJson(value))
    else if (boolSet.has(key)) values.push(value ? 1 : 0)
    else values.push(value)
  }
  if (sets.length === 0) {
    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id) as
      | Row
      | undefined
    if (!row) throw new HttpError(404, options.notFound)
    return row
  }
  sets.push("updated_at = ?")
  values.push(nowIso(), id)
  const result = db
    .prepare(`UPDATE ${table} SET ${sets.join(", ")} WHERE id = ?`)
    .run(...values)
  if (result.changes === 0) throw new HttpError(404, options.notFound)
  return db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id) as Row
}

export function getPersonalInfo() {
  const row = db.prepare("SELECT * FROM personal_info LIMIT 1").get() as Row | undefined
  return row ? mapPersonalInfo(row) : null
}

export function insertPersonalInfo(input: {
  name: string
  title: string
  email: string
  phone: string
  location: string
  summary: string
  headline: string
  profile_image: string
  is_available_for_work: boolean
  social: unknown
  languages: unknown
}) {
  const id = newId()
  const now = nowIso()
  db.prepare(
    `INSERT INTO personal_info (
      id, name, title, email, phone, location, summary, headline, profile_image,
      is_available_for_work, social, languages, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.name,
    input.title,
    input.email,
    input.phone,
    input.location,
    input.summary,
    input.headline,
    input.profile_image,
    input.is_available_for_work ? 1 : 0,
    stringifyJson(input.social),
    stringifyJson(input.languages),
    now,
    now,
  )
  return getPersonalInfo()
}

export function updatePersonalInfo(
  id: string,
  input: Partial<Parameters<typeof insertPersonalInfo>[0]>,
) {
  patchRow("personal_info", id, input, {
    columns: [
      "name",
      "title",
      "email",
      "phone",
      "location",
      "summary",
      "headline",
      "profile_image",
      "is_available_for_work",
      "social",
      "languages",
    ],
    jsonColumns: ["social", "languages"],
    boolColumns: ["is_available_for_work"],
    notFound: "Personal info not found",
  })
  return getPersonalInfo()
}

export function listCategories() {
  return (
    db
      .prepare(
        "SELECT * FROM skill_categories ORDER BY priority ASC, created_at DESC",
      )
      .all() as Row[]
  ).map(mapCategory)
}

export function insertCategory(input: { category: string; priority: number }) {
  const id = newId()
  const now = nowIso()
  db.prepare(
    `INSERT INTO skill_categories (id, category, priority, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(id, input.category, input.priority, now, now)
  return mapCategory(
    db.prepare("SELECT * FROM skill_categories WHERE id = ?").get(id) as Row,
  )
}

export function updateCategory(
  id: string,
  input: Partial<{ category: string; priority: number }>,
) {
  return mapCategory(
    patchRow("skill_categories", id, input, {
      columns: ["category", "priority"],
      notFound: "Category not found",
    }),
  )
}

export function deleteCategory(id: string) {
  const result = db.prepare("DELETE FROM skill_categories WHERE id = ?").run(id)
  if (result.changes === 0) throw new HttpError(404, "Category not found")
}

export function listSkills() {
  return (
    db
      .prepare(
        `SELECT * FROM skills
         ORDER BY skill_category_id IS NULL, skill_category_id ASC, priority ASC, created_at DESC`,
      )
      .all() as Row[]
  ).map(mapSkill)
}

export function insertSkill(input: {
  title: string
  icon: number
  priority: number
  skill_category_id: string | null
  certificate_id: string | null
  mastery_level: number
  is_new: boolean
  details: string[]
}) {
  const id = newId()
  const now = nowIso()
  db.prepare(
    `INSERT INTO skills (
      id, title, icon, priority, skill_category_id, certificate_id,
      mastery_level, is_new, details, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.title,
    input.icon,
    input.priority,
    input.skill_category_id,
    input.certificate_id,
    input.mastery_level,
    input.is_new ? 1 : 0,
    stringifyJson(input.details),
    now,
    now,
  )
  return mapSkill(db.prepare("SELECT * FROM skills WHERE id = ?").get(id) as Row)
}

export function updateSkill(
  id: string,
  input: Partial<Parameters<typeof insertSkill>[0]>,
) {
  return mapSkill(
    patchRow("skills", id, input, {
      columns: [
        "title",
        "icon",
        "priority",
        "skill_category_id",
        "certificate_id",
        "mastery_level",
        "is_new",
        "details",
      ],
      jsonColumns: ["details"],
      boolColumns: ["is_new"],
      notFound: "Skill not found",
    }),
  )
}

export function deleteSkill(id: string) {
  const result = db.prepare("DELETE FROM skills WHERE id = ?").run(id)
  if (result.changes === 0) throw new HttpError(404, "Skill not found")
}

export function listCertificates() {
  return (
    db
      .prepare("SELECT * FROM certificates ORDER BY priority ASC, created_at DESC")
      .all() as Row[]
  ).map(mapCertificate)
}

export function insertCertificate(input: {
  title: string
  issuer: string
  year: string
  link: string | null
  priority: number
}) {
  const id = newId()
  const now = nowIso()
  db.prepare(
    `INSERT INTO certificates (id, title, issuer, year, link, priority, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, input.title, input.issuer, input.year, input.link, input.priority, now, now)
  return mapCertificate(
    db.prepare("SELECT * FROM certificates WHERE id = ?").get(id) as Row,
  )
}

export function updateCertificate(
  id: string,
  input: Partial<Parameters<typeof insertCertificate>[0]>,
) {
  return mapCertificate(
    patchRow("certificates", id, input, {
      columns: ["title", "issuer", "year", "link", "priority"],
      notFound: "Certificate not found",
    }),
  )
}

export function deleteCertificate(id: string) {
  const result = db.prepare("DELETE FROM certificates WHERE id = ?").run(id)
  if (result.changes === 0) throw new HttpError(404, "Certificate not found")
}

export function listProjects() {
  return (db.prepare("SELECT * FROM projects").all() as Row[]).map(mapProject)
}

export function getProject(id: string) {
  const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as Row | undefined
  return row ? mapProject(row) : null
}

export function insertProjectRow(input: {
  title: string
  description: string
  image_url: string
  project_category: number
  hierarchy: number
  github_url: string
  live_url: string
  technologies: string[]
  key_features: string[]
  screenshots: string[]
}) {
  const id = newId()
  const now = nowIso()
  db.prepare(
    `INSERT INTO projects (
      id, title, description, image_url, project_category, hierarchy,
      github_url, live_url, technologies, key_features, screenshots, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.title,
    input.description,
    input.image_url,
    input.project_category,
    input.hierarchy,
    input.github_url,
    input.live_url,
    stringifyJson(input.technologies),
    stringifyJson(input.key_features),
    stringifyJson(input.screenshots),
    now,
    now,
  )
  return getProject(id)!
}

export function updateProjectRow(
  id: string,
  input: Partial<Parameters<typeof insertProjectRow>[0]>,
) {
  patchRow("projects", id, input, {
    columns: [
      "title",
      "description",
      "image_url",
      "project_category",
      "hierarchy",
      "github_url",
      "live_url",
      "technologies",
      "key_features",
      "screenshots",
    ],
    jsonColumns: ["technologies", "key_features", "screenshots"],
    notFound: "Project not found",
  })
  return getProject(id)!
}

export function setProjectHierarchy(id: string, hierarchy: number) {
  db.prepare("UPDATE projects SET hierarchy = ?, updated_at = ? WHERE id = ?").run(
    hierarchy,
    nowIso(),
    id,
  )
}

export function deleteProject(id: string) {
  const result = db.prepare("DELETE FROM projects WHERE id = ?").run(id)
  if (result.changes === 0) throw new HttpError(404, "Project not found")
}

export function listExperiences() {
  return (
    db
      .prepare("SELECT * FROM experiences ORDER BY priority ASC, created_at DESC")
      .all() as Row[]
  ).map(mapExperience)
}

export function insertExperience(input: {
  title: string
  company: string
  period: string
  priority: number
  description: string[]
}) {
  const id = newId()
  const now = nowIso()
  db.prepare(
    `INSERT INTO experiences (id, title, company, period, priority, description, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.title,
    input.company,
    input.period,
    input.priority,
    stringifyJson(input.description),
    now,
    now,
  )
  return mapExperience(
    db.prepare("SELECT * FROM experiences WHERE id = ?").get(id) as Row,
  )
}

export function updateExperience(
  id: string,
  input: Partial<Parameters<typeof insertExperience>[0]>,
) {
  return mapExperience(
    patchRow("experiences", id, input, {
      columns: ["title", "company", "period", "priority", "description"],
      jsonColumns: ["description"],
      notFound: "Experience not found",
    }),
  )
}

export function deleteExperience(id: string) {
  const result = db.prepare("DELETE FROM experiences WHERE id = ?").run(id)
  if (result.changes === 0) throw new HttpError(404, "Experience not found")
}

export function listEducations() {
  return (
    db.prepare("SELECT * FROM educations ORDER BY created_at DESC").all() as Row[]
  ).map(mapEducation)
}

export function insertEducation(input: {
  title: string
  issuer: string
  year: string
}) {
  const id = newId()
  const now = nowIso()
  db.prepare(
    `INSERT INTO educations (id, title, issuer, year, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, input.title, input.issuer, input.year, now, now)
  return mapEducation(
    db.prepare("SELECT * FROM educations WHERE id = ?").get(id) as Row,
  )
}

export function updateEducation(
  id: string,
  input: Partial<Parameters<typeof insertEducation>[0]>,
) {
  return mapEducation(
    patchRow("educations", id, input, {
      columns: ["title", "issuer", "year"],
      notFound: "Education not found",
    }),
  )
}

export function deleteEducation(id: string) {
  const result = db.prepare("DELETE FROM educations WHERE id = ?").run(id)
  if (result.changes === 0) throw new HttpError(404, "Education not found")
}

export function findAdminByEmail(email: string) {
  return db
    .prepare("SELECT id, email, password_hash FROM admins WHERE email = ?")
    .get(email.toLowerCase()) as
    | { id: string; email: string; password_hash: string }
    | undefined
}

export function replaceAllContent(tables: {
  personalInfo?: Row
  categories: Row[]
  certificates: Row[]
  skills: Row[]
  projects: Row[]
  experiences: Row[]
  educations: Row[]
}) {
  db.transaction(() => {
    db.exec(`
      DELETE FROM skills;
      DELETE FROM skill_categories;
      DELETE FROM certificates;
      DELETE FROM projects;
      DELETE FROM experiences;
      DELETE FROM educations;
      DELETE FROM personal_info;
    `)
    if (tables.personalInfo) {
      const row = tables.personalInfo
      db.prepare(
        `INSERT INTO personal_info (
          id, name, title, email, phone, location, summary, headline, profile_image,
          is_available_for_work, social, languages, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        row.id,
        row.name,
        row.title,
        row.email,
        row.phone,
        row.location,
        row.summary,
        row.headline,
        row.profile_image,
        row.is_available_for_work,
        row.social,
        row.languages,
        row.created_at,
        row.updated_at,
      )
    }
    const insertCategory = db.prepare(
      `INSERT INTO skill_categories (id, category, priority, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
    )
    for (const row of tables.categories) {
      insertCategory.run(row.id, row.category, row.priority, row.created_at, row.updated_at)
    }
    const insertCert = db.prepare(
      `INSERT INTO certificates (id, title, issuer, year, link, priority, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const row of tables.certificates) {
      insertCert.run(
        row.id,
        row.title,
        row.issuer,
        row.year,
        row.link,
        row.priority,
        row.created_at,
        row.updated_at,
      )
    }
    const insertSkillStmt = db.prepare(
      `INSERT INTO skills (
        id, title, icon, priority, skill_category_id, certificate_id,
        mastery_level, is_new, details, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const row of tables.skills) {
      insertSkillStmt.run(
        row.id,
        row.title,
        row.icon,
        row.priority,
        row.skill_category_id,
        row.certificate_id,
        row.mastery_level,
        row.is_new,
        row.details,
        row.created_at,
        row.updated_at,
      )
    }
    const insertProject = db.prepare(
      `INSERT INTO projects (
        id, title, description, image_url, project_category, hierarchy,
        github_url, live_url, technologies, key_features, screenshots, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const row of tables.projects) {
      insertProject.run(
        row.id,
        row.title,
        row.description,
        row.image_url,
        row.project_category,
        row.hierarchy,
        row.github_url,
        row.live_url,
        row.technologies,
        row.key_features,
        row.screenshots,
        row.created_at,
        row.updated_at,
      )
    }
    const insertExp = db.prepare(
      `INSERT INTO experiences (id, title, company, period, priority, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const row of tables.experiences) {
      insertExp.run(
        row.id,
        row.title,
        row.company,
        row.period,
        row.priority,
        row.description,
        row.created_at,
        row.updated_at,
      )
    }
    const insertEdu = db.prepare(
      `INSERT INTO educations (id, title, issuer, year, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
    )
    for (const row of tables.educations) {
      insertEdu.run(row.id, row.title, row.issuer, row.year, row.created_at, row.updated_at)
    }
  })()
}
