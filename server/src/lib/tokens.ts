import { createHash, randomBytes } from "node:crypto"

export const ACCESS_TOKEN_TTL = "15m"
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex")
}

export function newRefreshToken(): string {
  return randomBytes(32).toString("base64url")
}
