import { parseJson } from "../lib/json.ts";
import { publicMediaList, publicMediaUrl } from "../lib/r2.ts";

type Row = Record<string, unknown>;

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function num(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function ts(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function mapPersonalInfo(row: Row) {
  return {
    id: str(row.id),
    name: str(row.name),
    title: str(row.title),
    email: str(row.email),
    phone: str(row.phone),
    location: str(row.location),
    summary: str(row.summary),
    headline: str(row.headline),
    profile_image: publicMediaUrl(row.profile_image),
    is_available_for_work: Boolean(row.is_available_for_work),
    social: parseJson(str(row.social, "{}"), { github: "", linkedin: "" }),
    languages: parseJson(
      str(row.languages, "[]"),
      [] as { name: string; proficiency: number }[],
    ),
    created_at: ts(row.created_at),
    updated_at: ts(row.updated_at),
  };
}

export function mapCategory(row: Row) {
  return {
    id: str(row.id),
    category: str(row.category),
    priority: num(row.priority, 1),
    created_at: ts(row.created_at),
    updated_at: ts(row.updated_at),
  };
}

export function mapSkill(row: Row) {
  return {
    id: str(row.id),
    title: str(row.title),
    icon: num(row.icon),
    priority: num(row.priority, 1),
    skill_category_id: row.skill_category_id
      ? str(row.skill_category_id)
      : null,
    certificate_id: row.certificate_id ? str(row.certificate_id) : null,
    mastery_level: num(row.mastery_level),
    is_new: Boolean(row.is_new),
    details: parseJson(str(row.details, "[]"), [] as string[]),
    created_at: ts(row.created_at),
    updated_at: ts(row.updated_at),
  };
}

export function mapCertificate(row: Row) {
  return {
    id: str(row.id),
    title: str(row.title),
    issuer: str(row.issuer),
    year: str(row.year),
    link: row.link == null ? null : str(row.link),
    priority: num(row.priority, 1),
    created_at: ts(row.created_at),
    updated_at: ts(row.updated_at),
  };
}

export function mapProject(row: Row) {
  return {
    id: str(row.id),
    title: str(row.title),
    description: str(row.description),
    image_url: publicMediaUrl(row.image_url),
    project_category: num(row.project_category),
    hierarchy: num(row.hierarchy, 1),
    github_url: str(row.github_url),
    live_url: str(row.live_url),
    technologies: parseJson(str(row.technologies, "[]"), [] as string[]),
    key_features: parseJson(str(row.key_features, "[]"), [] as string[]),
    screenshots: publicMediaList(
      parseJson(str(row.screenshots, "[]"), [] as string[]),
    ),
    created_at: ts(row.created_at),
    updated_at: ts(row.updated_at),
  };
}

export function mapExperience(row: Row) {
  return {
    id: str(row.id),
    title: str(row.title),
    company: str(row.company),
    period: str(row.period),
    priority: num(row.priority, 1),
    description: parseJson(str(row.description, "[]"), [] as string[]),
    created_at: ts(row.created_at),
    updated_at: ts(row.updated_at),
  };
}

export function mapEducation(row: Row) {
  return {
    id: str(row.id),
    title: str(row.title),
    issuer: str(row.issuer),
    year: str(row.year),
    created_at: ts(row.created_at),
    updated_at: ts(row.updated_at),
  };
}
