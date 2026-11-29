import { config } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
config({ path: resolve(root, ".env"), quiet: true });

const PLACEHOLDER_SECRETS = new Set([
  "change-me",
  "change-me-to-a-long-random-string",
  "you@example.com",
]);

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

function optional(name: string, fallback = ""): string {
  return process.env[name]?.trim() || fallback;
}

function secret(name: string, minLength = 1): string {
  const value = required(name);
  if (PLACEHOLDER_SECRETS.has(value.toLowerCase())) {
    throw new Error(
      `${name} is still the example placeholder. Set a real value in server/.env`,
    );
  }
  if (value.length < minLength) {
    throw new Error(`${name} must be at least ${minLength} characters`);
  }
  return value;
}

const trustProxyRaw = optional("TRUST_PROXY");

export const env = {
  port: Number(optional("PORT", "3002")) || 3002,
  jwtSecret: secret("JWT_SECRET", 32),
  adminEmail: secret("ADMIN_EMAIL"),
  adminPassword: secret("ADMIN_PASSWORD", 8),
  allowedOrigins: optional(
    "ALLOWED_ORIGINS",
    "http://localhost:5173,http://localhost:4173",
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  trustProxy:
    trustProxyRaw === "1" || trustProxyRaw.toLowerCase() === "true" ? 1 : 0,
  r2AccessKey: optional("R2_ACCESS_KEY") || optional("R2_ACCESS_KEY_ID"),
  r2SecretKey: optional("R2_SECRET_KEY") || optional("R2_SECRET_ACCESS_KEY"),
  r2ServiceUrl: optional("R2_SERVICE_URL").replace(/\/+$/, ""),
  r2BucketName: optional("R2_BUCKET_NAME") || optional("R2_BUCKET"),
  r2PublicUrlBase: optional("R2_PUBLIC_URL_BASE").replace(/\/+$/, ""),
  r2BaseFolder: optional("R2_BASE_FOLDER", "portfolio").replace(
    /^\/+|\/+$/g,
    "",
  ),
};

export const serverRoot = root;
