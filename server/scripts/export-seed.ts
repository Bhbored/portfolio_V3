import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { closeDb, db } from "../src/db.ts";
import { serverRoot } from "../src/env.ts";

const seed = {
  personalInfo: db.prepare("SELECT * FROM personal_info LIMIT 1").get() ?? null,
  categories: db.prepare("SELECT * FROM skill_categories").all(),
  certificates: db.prepare("SELECT * FROM certificates").all(),
  skills: db.prepare("SELECT * FROM skills").all(),
  projects: db.prepare("SELECT * FROM projects").all(),
  experiences: db.prepare("SELECT * FROM experiences").all(),
  educations: db.prepare("SELECT * FROM educations").all(),
};

const dir = resolve(serverRoot, "seed");
mkdirSync(dir, { recursive: true });
const path = resolve(dir, "content.json");
writeFileSync(path, `${JSON.stringify(seed, null, 2)}\n`);
console.log(`Wrote ${path}`);
closeDb();
