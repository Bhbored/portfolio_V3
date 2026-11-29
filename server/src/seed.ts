import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { serverRoot } from "./env.ts";
import {
  isContentInitialized,
  markContentInitialized,
} from "./repositories/backups.ts";
import { replaceAllContent } from "./repositories/content.ts";
import { backupV1Schema } from "./schemas.ts";

export function seedPublishedContent() {
  if (isContentInitialized()) return;
  const path = resolve(serverRoot, "backups", "examples", "v1.json");
  if (!existsSync(path)) {
    console.warn(
      "Published content is not initialized and server/backups/examples/v1.json is missing",
    );
    return;
  }
  const parsed = backupV1Schema.safeParse(
    JSON.parse(readFileSync(path, "utf8")),
  );
  if (!parsed.success) {
    console.warn("server/backups/examples/v1.json is not a valid v1 snapshot");
    return;
  }
  const data = parsed.data;
  replaceAllContent({
    personalInfo: data.personalInfo ?? undefined,
    categories: data.categories,
    certificates: data.certificates,
    skills: data.skills,
    projects: data.projects,
    experiences: data.experiences,
    educations: data.educations,
  });
  markContentInitialized();
  console.log("Loaded published content from server/backups/examples/v1.json");
}
