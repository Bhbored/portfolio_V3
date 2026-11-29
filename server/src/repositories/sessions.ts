import { db } from "../db.ts"
import { nowIso, newId } from "../lib/ids.ts"
import { hashToken, REFRESH_TOKEN_TTL_MS } from "../lib/tokens.ts"

export function createSession(adminId: string, refreshToken: string) {
  const id = newId()
  const expires = new Date(Date.now() + REFRESH_TOKEN_TTL_MS).toISOString()
  const now = nowIso()
  db.prepare(
    `INSERT INTO sessions (id, admin_id, refresh_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(id, adminId, hashToken(refreshToken), expires, now)
  return id
}

export function findSession(sessionId: string) {
  return db
    .prepare(
      `SELECT id, admin_id, expires_at FROM sessions WHERE id = ?`,
    )
    .get(sessionId) as
    | { id: string; admin_id: string; expires_at: string }
    | undefined
}

export function findSessionByRefreshToken(refreshToken: string) {
  return db
    .prepare(
      `SELECT id, admin_id, expires_at FROM sessions WHERE refresh_hash = ?`,
    )
    .get(hashToken(refreshToken)) as
    | { id: string; admin_id: string; expires_at: string }
    | undefined
}

export function rotateSession(sessionId: string, refreshToken: string) {
  const expires = new Date(Date.now() + REFRESH_TOKEN_TTL_MS).toISOString()
  db.prepare(
    `UPDATE sessions SET refresh_hash = ?, expires_at = ? WHERE id = ?`,
  ).run(hashToken(refreshToken), expires, sessionId)
}

export function deleteSession(sessionId: string) {
  db.prepare("DELETE FROM sessions WHERE id = ?").run(sessionId)
}

export function deleteSessionsForAdmin(adminId: string) {
  db.prepare("DELETE FROM sessions WHERE admin_id = ?").run(adminId)
}

export function isSessionActive(session: { expires_at: string } | undefined) {
  if (!session) return false
  return Date.parse(session.expires_at) > Date.now()
}
