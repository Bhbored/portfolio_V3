import type { NextFunction, Request, Response } from "express"
import jwt from "jsonwebtoken"
import { env } from "../env.ts"
import { HttpError } from "../errors.ts"
import { ACCESS_TOKEN_TTL } from "../lib/tokens.ts"
import { findSession, isSessionActive } from "../repositories/sessions.ts"

export interface AuthPayload {
  sub: string
  email: string
  sid: string
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthPayload
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization
  const token = header?.startsWith("Bearer ") ? header.slice(7) : ""
  if (!token) {
    next(new HttpError(401, "Unauthorized"))
    return
  }
  try {
    const payload = jwt.verify(token, env.jwtSecret) as AuthPayload
    if (!payload.sid || !isSessionActive(findSession(payload.sid))) {
      next(new HttpError(401, "Unauthorized"))
      return
    }
    req.admin = payload
    next()
  } catch {
    next(new HttpError(401, "Unauthorized"))
  }
}

export function signAccessToken(admin: AuthPayload): string {
  return jwt.sign(admin, env.jwtSecret, { expiresIn: ACCESS_TOKEN_TTL })
}
