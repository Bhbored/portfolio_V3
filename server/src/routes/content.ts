import { Router, type Request } from "express"
import { requireAuth } from "../middleware/auth.ts"
import { asyncHandler } from "../middleware/error.ts"
import {
  deleteCategory,
  deleteCertificate,
  deleteEducation,
  deleteExperience,
  deleteProject,
  deleteSkill,
  getPersonalInfo,
  insertCategory,
  insertCertificate,
  insertEducation,
  insertExperience,
  insertPersonalInfo,
  insertSkill,
  listCategories,
  listCertificates,
  listEducations,
  listExperiences,
  listSkills,
  updateCategory,
  updateCertificate,
  updateEducation,
  updateExperience,
  updatePersonalInfo,
  updateSkill,
} from "../repositories/content.ts"
import {
  categoryPatchSchema,
  categorySchema,
  certificatePatchSchema,
  certificateSchema,
  educationPatchSchema,
  educationSchema,
  experiencePatchSchema,
  experienceSchema,
  personalInfoPatchSchema,
  personalInfoSchema,
  projectPatchSchema,
  projectSchema,
  skillPatchSchema,
  skillSchema,
} from "../schemas.ts"
import { createProject, listSortedProjects, updateProject } from "../services/projects.ts"
import { noteContentChanged } from "../services/backup.ts"

function paramId(req: Request): string {
  const value = req.params.id
  return Array.isArray(value) ? value[0] : value
}

const EMPTY_PERSONAL_INFO = {
  name: "",
  title: "",
  email: "",
  phone: "",
  location: "",
  summary: "",
  headline: "",
  profile_image: "",
  is_available_for_work: false,
  social: { github: "", linkedin: "" },
  languages: [],
  created_at: "",
  updated_at: "",
}

export const contentRouter = Router()

contentRouter.get("/personal-info", (_req, res) => {
  res.json(getPersonalInfo() ?? EMPTY_PERSONAL_INFO)
})
contentRouter.post(
  "/personal-info",
  requireAuth,
  asyncHandler((req, res) => {
    const row = insertPersonalInfo(personalInfoSchema.parse(req.body))
    noteContentChanged()
    res.status(201).json(row)
  }),
)
contentRouter.patch(
  "/personal-info/:id",
  requireAuth,
  asyncHandler((req, res) => {
    const row = updatePersonalInfo(paramId(req), personalInfoPatchSchema.parse(req.body))
    noteContentChanged()
    res.json(row)
  }),
)

contentRouter.get("/skill-categories", (_req, res) => {
  res.json(listCategories())
})
contentRouter.post(
  "/skill-categories",
  requireAuth,
  asyncHandler((req, res) => {
    const row = insertCategory(categorySchema.parse(req.body))
    noteContentChanged()
    res.status(201).json(row)
  }),
)
contentRouter.patch(
  "/skill-categories/:id",
  requireAuth,
  asyncHandler((req, res) => {
    const row = updateCategory(paramId(req), categoryPatchSchema.parse(req.body))
    noteContentChanged()
    res.json(row)
  }),
)
contentRouter.delete(
  "/skill-categories/:id",
  requireAuth,
  asyncHandler((req, res) => {
    deleteCategory(paramId(req))
    noteContentChanged()
    res.status(204).end()
  }),
)

contentRouter.get("/skills", (_req, res) => {
  res.json(listSkills())
})
contentRouter.post(
  "/skills",
  requireAuth,
  asyncHandler((req, res) => {
    const row = insertSkill(skillSchema.parse(req.body))
    noteContentChanged()
    res.status(201).json(row)
  }),
)
contentRouter.patch(
  "/skills/:id",
  requireAuth,
  asyncHandler((req, res) => {
    const row = updateSkill(paramId(req), skillPatchSchema.parse(req.body))
    noteContentChanged()
    res.json(row)
  }),
)
contentRouter.delete(
  "/skills/:id",
  requireAuth,
  asyncHandler((req, res) => {
    deleteSkill(paramId(req))
    noteContentChanged()
    res.status(204).end()
  }),
)

contentRouter.get("/certificates", (_req, res) => {
  res.json(listCertificates())
})
contentRouter.post(
  "/certificates",
  requireAuth,
  asyncHandler((req, res) => {
    const row = insertCertificate(certificateSchema.parse(req.body))
    noteContentChanged()
    res.status(201).json(row)
  }),
)
contentRouter.patch(
  "/certificates/:id",
  requireAuth,
  asyncHandler((req, res) => {
    const row = updateCertificate(paramId(req), certificatePatchSchema.parse(req.body))
    noteContentChanged()
    res.json(row)
  }),
)
contentRouter.delete(
  "/certificates/:id",
  requireAuth,
  asyncHandler((req, res) => {
    deleteCertificate(paramId(req))
    noteContentChanged()
    res.status(204).end()
  }),
)

contentRouter.get("/projects", (_req, res) => {
  res.json(listSortedProjects())
})
contentRouter.post(
  "/projects",
  requireAuth,
  asyncHandler((req, res) => {
    const row = createProject(projectSchema.parse(req.body))
    noteContentChanged()
    res.status(201).json(row)
  }),
)
contentRouter.patch(
  "/projects/:id",
  requireAuth,
  asyncHandler((req, res) => {
    const row = updateProject(paramId(req), projectPatchSchema.parse(req.body))
    noteContentChanged()
    res.json(row)
  }),
)
contentRouter.delete(
  "/projects/:id",
  requireAuth,
  asyncHandler((req, res) => {
    deleteProject(paramId(req))
    noteContentChanged()
    res.status(204).end()
  }),
)

contentRouter.get("/experiences", (_req, res) => {
  res.json(listExperiences())
})
contentRouter.post(
  "/experiences",
  requireAuth,
  asyncHandler((req, res) => {
    const row = insertExperience(experienceSchema.parse(req.body))
    noteContentChanged()
    res.status(201).json(row)
  }),
)
contentRouter.patch(
  "/experiences/:id",
  requireAuth,
  asyncHandler((req, res) => {
    const row = updateExperience(paramId(req), experiencePatchSchema.parse(req.body))
    noteContentChanged()
    res.json(row)
  }),
)
contentRouter.delete(
  "/experiences/:id",
  requireAuth,
  asyncHandler((req, res) => {
    deleteExperience(paramId(req))
    noteContentChanged()
    res.status(204).end()
  }),
)

contentRouter.get("/educations", (_req, res) => {
  res.json(listEducations())
})
contentRouter.post(
  "/educations",
  requireAuth,
  asyncHandler((req, res) => {
    const row = insertEducation(educationSchema.parse(req.body))
    noteContentChanged()
    res.status(201).json(row)
  }),
)
contentRouter.patch(
  "/educations/:id",
  requireAuth,
  asyncHandler((req, res) => {
    const row = updateEducation(paramId(req), educationPatchSchema.parse(req.body))
    noteContentChanged()
    res.json(row)
  }),
)
contentRouter.delete(
  "/educations/:id",
  requireAuth,
  asyncHandler((req, res) => {
    deleteEducation(paramId(req))
    noteContentChanged()
    res.status(204).end()
  }),
)
