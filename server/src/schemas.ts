import { z } from "zod"

const jsonStringArray = z.array(z.string())

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
})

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
})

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
  .partial()

export const categorySchema = z.object({
  category: z.string().min(1),
  priority: z.number().int().min(1).optional().default(1),
})

export const categoryPatchSchema = z
  .object({
    category: z.string().min(1),
    priority: z.number().int().min(1),
  })
  .partial()

export const skillSchema = z.object({
  title: z.string().min(1),
  icon: z.number().int().optional().default(0),
  priority: z.number().int().min(1).optional().default(1),
  skill_category_id: z.string().nullable().optional().default(null),
  certificate_id: z.string().nullable().optional().default(null),
  mastery_level: z.number().int().min(0).max(100).optional().default(0),
  is_new: z.boolean().optional().default(false),
  details: jsonStringArray.optional().default([]),
})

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
  .partial()

export const certificateSchema = z.object({
  title: z.string().min(1),
  issuer: z.string().optional().default(""),
  year: z.string().optional().default(""),
  link: z.string().nullable().optional().default(null),
  priority: z.number().int().min(1).optional().default(1),
})

export const certificatePatchSchema = z
  .object({
    title: z.string().min(1),
    issuer: z.string(),
    year: z.string(),
    link: z.string().nullable(),
    priority: z.number().int().min(1),
  })
  .partial()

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
})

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
  .partial()

export const experienceSchema = z.object({
  title: z.string().min(1),
  company: z.string().optional().default(""),
  period: z.string().optional().default(""),
  priority: z.number().int().min(1).optional().default(1),
  description: jsonStringArray.optional().default([]),
})

export const experiencePatchSchema = z
  .object({
    title: z.string().min(1),
    company: z.string(),
    period: z.string(),
    priority: z.number().int().min(1),
    description: jsonStringArray,
  })
  .partial()

export const educationSchema = z.object({
  title: z.string().min(1),
  issuer: z.string().optional().default(""),
  year: z.string().optional().default(""),
})

export const educationPatchSchema = z
  .object({
    title: z.string().min(1),
    issuer: z.string(),
    year: z.string(),
  })
  .partial()
