import { Router } from "express"
import { compare } from "bcrypt"
import { rateLimit } from "express-rate-limit"
import { HttpError } from "../errors.ts"
import { asyncHandler } from "../middleware/error.ts"
import { requireAuth, signAccessToken } from "../middleware/auth.ts"
import { newRefreshToken } from "../lib/tokens.ts"
import { findAdminByEmail } from "../repositories/content.ts"
import { db } from "../db.ts"
import {
  createSession,
  deleteSession,
  findSessionByRefreshToken,
  isSessionActive,
  rotateSession,
} from "../repositories/sessions.ts"
import { loginSchema, refreshSchema } from "../schemas.ts"

export const authRouter = Router()

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
})

function issueTokens(admin: { id: string; email: string }, sessionId: string) {
  return {
    token: signAccessToken({
      sub: admin.id,
      email: admin.email,
      sid: sessionId,
    }),
    email: admin.email,
  }
}

authRouter.post(
  "/login",
  loginLimiter,
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body)
    const admin = findAdminByEmail(body.email)
    if (!admin) throw new HttpError(401, "Invalid email or password")
    const ok = await compare(body.password, admin.password_hash)
    if (!ok) throw new HttpError(401, "Invalid email or password")
    const refreshToken = newRefreshToken()
    const sid = createSession(admin.id, refreshToken)
    res.json({ ...issueTokens(admin, sid), refreshToken })
  }),
)

authRouter.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const body = refreshSchema.parse(req.body)
    const session = findSessionByRefreshToken(body.refreshToken)
    if (!isSessionActive(session) || !session) {
      throw new HttpError(401, "Unauthorized")
    }
    const admin = db
      .prepare("SELECT id, email FROM admins WHERE id = ?")
      .get(session.admin_id) as { id: string; email: string } | undefined
    if (!admin) throw new HttpError(401, "Unauthorized")
    const refreshToken = newRefreshToken()
    rotateSession(session.id, refreshToken)
    res.json({ ...issueTokens(admin, session.id), refreshToken })
  }),
)

authRouter.post(
  "/logout",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.admin?.sid) deleteSession(req.admin.sid)
    res.status(204).end()
  }),
)
