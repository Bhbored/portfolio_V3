import { queryOptions } from "@tanstack/react-query"
import { api } from "../../shared/api/api"
import { STALE_TIME, asTimestamp, stripTimestamps } from "../../shared/api/query"
import type { Certificate, Skill, Writable } from "../../shared/types"

export type CertificateRow = Omit<Certificate, "top_skills">
export type NewCertificate = Writable<CertificateRow>

export const certificateKeys = {
  all: ["certificates"] as const,
  list: () => [...certificateKeys.all, "list"] as const,
}

function normalizeCertificate(row: CertificateRow): CertificateRow {
  return {
    ...row,
    year: row.year ?? "",
    link: row.link ?? null,
    priority: Number(row.priority ?? 1),
    created_at: asTimestamp(row.created_at),
    updated_at: asTimestamp(row.updated_at),
  }
}

export async function fetchCertificates(): Promise<CertificateRow[]> {
  const rows = await api<CertificateRow[]>("/api/certificates")
  return (rows ?? []).map(normalizeCertificate)
}

export async function createCertificate(
  row: NewCertificate,
): Promise<CertificateRow> {
  const data = await api<CertificateRow>("/api/certificates", {
    method: "POST",
    body: JSON.stringify(stripTimestamps(row)),
  })
  return normalizeCertificate(data)
}

export async function updateCertificate(
  id: string,
  row: NewCertificate,
): Promise<CertificateRow> {
  const data = await api<CertificateRow>(`/api/certificates/${id}`, {
    method: "PATCH",
    body: JSON.stringify(stripTimestamps(row)),
  })
  return normalizeCertificate(data)
}

export async function deleteCertificate(id: string): Promise<void> {
  await api(`/api/certificates/${id}`, { method: "DELETE" })
}

export function getTop3SkillsByCertificateId(
  skills: Skill[],
  certificateId: string,
): Skill[] {
  return skills
    .filter((s) => s.certificate_id === certificateId)
    .sort((a, b) => b.mastery_level - a.mastery_level)
    .slice(0, 3)
}

export function withCertificateTopSkills(
  certificates: CertificateRow[],
  skills: Skill[],
): Certificate[] {
  return certificates.map((cert) => ({
    ...cert,
    top_skills: getTop3SkillsByCertificateId(skills, cert.id),
  }))
}

export const certificateQueries = {
  list: () =>
    queryOptions({
      queryKey: certificateKeys.list(),
      queryFn: fetchCertificates,
      staleTime: STALE_TIME,
    }),
}
