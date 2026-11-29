import { resetAdminFromEnv, closeDb } from "../src/db.ts"
import { env } from "../src/env.ts"

resetAdminFromEnv()
console.log(`Admin credentials reset for ${env.adminEmail}`)
closeDb()
