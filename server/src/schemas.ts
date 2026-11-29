import { z } from "zod";

const jsonStringArray = z.array(z.string());

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const personalInfoSchema = z.object({
  name: z.string(),
  title: z.string(),
  email: z.string(),
  phone: z.string().optional().default(""),
  location: z.string().optional().default(""),
  summary: z.string().optional().default(""),
  headline: z.string().optional().default(""),
  profile_image: z.string().optional().default(""),
  is_available_for_work: z.boolean().optional().default(false),
  social: z
    .object({
      github: z.string().optional().default(""),
      linkedin: z.string().optional().default(""),
    })
    .optional()
    .default({ github: "", linkedin: "" }),
  languages: z
    .array(
      z.object({
        name: z.string(),
        proficiency: z.number().int().min(0).max(3),
      }),
    )
    .optional()
    .default([]),
});

export const personalInfoPatchSchema = z
  .object({
    name: z.string(),
    title: z.string(),
    email: z.string(),
    phone: z.string(),
    location: z.string(),
    summary: z.string(),
    headline: z.string(),
    profile_image: z.string(),
    is_available_for_work: z.boolean(),
    social: z.object({
      github: z.string().optional(),
      linkedin: z.string().optional(),
    }),
    languages: z.array(
      z.object({
        name: z.string(),
        proficiency: z.number().int().min(0).max(3),
      }),
    ),
  })
  .partial();

export const categorySchema = z.object({
  category: z.string().min(1),
  priority: z.number().int().min(1).optional().default(1),
});

export const categoryPatchSchema = z
  .object({
    category: z.string().min(1),
    priority: z.number().int().min(1),
  })
  .partial();

export const skillSchema = z.object({
  title: z.string().min(1),
  icon: z.number().int().optional().default(0),
  priority: z.number().int().min(1).optional().default(1),
  skill_category_id: z.string().nullable().optional().default(null),
  certificate_id: z.string().nullable().optional().default(null),
  mastery_level: z.number().int().min(0).max(100).optional().default(0),
  is_new: z.boolean().optional().default(false),
  details: jsonStringArray.optional().default([]),
});

export const skillPatchSchema = z
  .object({
    title: z.string().min(1),
    icon: z.number().int(),
    priority: z.number().int().min(1),
    skill_category_id: z.string().nullable(),
    certificate_id: z.string().nullable(),
    mastery_level: z.number().int().min(0).max(100),
    is_new: z.boolean(),
    details: jsonStringArray,
  })
  .partial();

export const certificateSchema = z.object({
  title: z.string().min(1),
  issuer: z.string().optional().default(""),
  year: z.string().optional().default(""),
  link: z.string().nullable().optional().default(null),
  priority: z.number().int().min(1).optional().default(1),
});

export const certificatePatchSchema = z
  .object({
    title: z.string().min(1),
    issuer: z.string(),
    year: z.string(),
    link: z.string().nullable(),
    priority: z.number().int().min(1),
  })
  .partial();

export const projectSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional().default(""),
  image_url: z.string().optional().default(""),
  project_category: z.number().int().optional().default(0),
  hierarchy: z.number().int().min(1).optional().default(1),
  github_url: z.string().optional().default(""),
  live_url: z.string().optional().default(""),
  technologies: jsonStringArray.optional().default([]),
  key_features: jsonStringArray.optional().default([]),
  screenshots: jsonStringArray.optional().default([]),
});

export const projectPatchSchema = z
  .object({
    title: z.string().min(1),
    description: z.string(),
    image_url: z.string(),
    project_category: z.number().int(),
    hierarchy: z.number().int().min(1),
    github_url: z.string(),
    live_url: z.string(),
    technologies: jsonStringArray,
    key_features: jsonStringArray,
    screenshots: jsonStringArray,
  })
  .partial();

export const experienceSchema = z.object({
  title: z.string().min(1),
  company: z.string().optional().default(""),
  period: z.string().optional().default(""),
  priority: z.number().int().min(1).optional().default(1),
  description: jsonStringArray.optional().default([]),
});

export const experiencePatchSchema = z
  .object({
    title: z.string().min(1),
    company: z.string(),
    period: z.string(),
    priority: z.number().int().min(1),
    description: jsonStringArray,
  })
  .partial();

export const educationSchema = z.object({
  title: z.string().min(1),
  issuer: z.string().optional().default(""),
  year: z.string().optional().default(""),
});

export const educationPatchSchema = z
  .object({
    title: z.string().min(1),
    issuer: z.string(),
    year: z.string(),
  })
  .partial();

function encodedJson<T>(schema: z.ZodType<T>, field: string) {
  return (value: unknown, ctx: z.RefinementCtx) => {
    let parsed: unknown = value;
    if (typeof value === "string") {
      try {
        parsed = JSON.parse(value);
      } catch {
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: `${field} is not valid JSON`,
        });
        return;
      }
    }
    const result = schema.safeParse(parsed);
    if (!result.success) {
      ctx.addIssue({
        code: "custom",
        path: [field],
        message: `${field} has an invalid shape`,
      });
    }
  };
}

const socialSnapshotSchema = z.object({
  github: z.string().optional(),
  linkedin: z.string().optional(),
});
const languageSnapshotSchema = z.array(
  z.object({
    name: z.string(),
    proficiency: z.number().int().min(0).max(3),
  }),
);

const snapshotPersonalInfoSchema = z
  .object({
    id: z.string().min(1),
    name: z.string(),
    title: z.string(),
    email: z.string(),
    phone: z.string(),
    location: z.string(),
    summary: z.string(),
    headline: z.string(),
    profile_image: z.string(),
    is_available_for_work: z.union([z.boolean(), z.number()]),
    social: z.unknown(),
    languages: z.unknown(),
    created_at: z.string().min(1),
    updated_at: z.string().min(1),
  })
  .passthrough()
  .superRefine((row, ctx) => {
    encodedJson(socialSnapshotSchema, "social")(row.social, ctx);
    encodedJson(languageSnapshotSchema, "languages")(row.languages, ctx);
  });

const snapshotCategorySchema = z
  .object({
    id: z.string().min(1),
    category: z.string().min(1),
    priority: z.number().int().min(1),
    created_at: z.string().min(1),
    updated_at: z.string().min(1),
  })
  .passthrough();

const snapshotCertificateSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    issuer: z.string(),
    year: z.string(),
    link: z.string().nullable(),
    priority: z.number().int().min(1),
    created_at: z.string().min(1),
    updated_at: z.string().min(1),
  })
  .passthrough();

const snapshotSkillSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    icon: z.number().int(),
    priority: z.number().int().min(1),
    skill_category_id: z.string().nullable(),
    certificate_id: z.string().nullable(),
    mastery_level: z.number().int().min(0).max(100),
    is_new: z.union([z.boolean(), z.number()]),
    details: z.unknown(),
    created_at: z.string().min(1),
    updated_at: z.string().min(1),
  })
  .passthrough()
  .superRefine((row, ctx) => {
    encodedJson(jsonStringArray, "details")(row.details, ctx);
  });

const snapshotProjectSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    description: z.string(),
    image_url: z.string(),
    project_category: z.number().int(),
    hierarchy: z.number().int().min(1),
    github_url: z.string(),
    live_url: z.string(),
    technologies: z.unknown(),
    key_features: z.unknown(),
    screenshots: z.unknown(),
    created_at: z.string().min(1),
    updated_at: z.string().min(1),
  })
  .passthrough()
  .superRefine((row, ctx) => {
    encodedJson(jsonStringArray, "technologies")(row.technologies, ctx);
    encodedJson(jsonStringArray, "key_features")(row.key_features, ctx);
    encodedJson(jsonStringArray, "screenshots")(row.screenshots, ctx);
  });

const snapshotExperienceSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    company: z.string(),
    period: z.string(),
    priority: z.number().int().min(1),
    description: z.unknown(),
    created_at: z.string().min(1),
    updated_at: z.string().min(1),
  })
  .passthrough()
  .superRefine((row, ctx) => {
    encodedJson(jsonStringArray, "description")(row.description, ctx);
  });

const snapshotEducationSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    issuer: z.string(),
    year: z.string(),
    created_at: z.string().min(1),
    updated_at: z.string().min(1),
  })
  .passthrough();

export const backupV1Schema = z.object({
  schemaVersion: z.literal(1, {
    error: "This backup service accepts schemaVersion 1 only",
  }),
  exportedAt: z.string().min(1),
  personalInfo: snapshotPersonalInfoSchema.nullable().optional(),
  categories: z.array(snapshotCategorySchema),
  certificates: z.array(snapshotCertificateSchema),
  skills: z.array(snapshotSkillSchema),
  projects: z.array(snapshotProjectSchema),
  experiences: z.array(snapshotExperienceSchema),
  educations: z.array(snapshotEducationSchema),
});

export type BackupV1 = z.infer<typeof backupV1Schema>;

export const backupSettingsPatchSchema = z.object({
  autoBackup: z.boolean(),
});
