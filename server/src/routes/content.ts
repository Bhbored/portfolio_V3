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
    res.status(201).json(insertPersonalInfo(personalInfoSchema.parse(req.body)))
  }),
)
contentRouter.patch(
  "/personal-info/:id",
  requireAuth,
  asyncHandler((req, res) => {
    res.json(updatePersonalInfo(paramId(req), personalInfoPatchSchema.parse(req.body)))
  }),
)

contentRouter.get("/skill-categories", (_req, res) => {
  res.json(listCategories())
})
contentRouter.post(
  "/skill-categories",
  requireAuth,
  asyncHandler((req, res) => {
    res.status(201).json(insertCategory(categorySchema.parse(req.body)))
  }),
)
contentRouter.patch(
  "/skill-categories/:id",
  requireAuth,
  asyncHandler((req, res) => {
    res.json(updateCategory(paramId(req), categoryPatchSchema.parse(req.body)))
  }),
)
contentRouter.delete(
  "/skill-categories/:id",
  requireAuth,
  asyncHandler((req, res) => {
    deleteCategory(paramId(req))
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
    res.status(201).json(insertSkill(skillSchema.parse(req.body)))
  }),
)
contentRouter.patch(
  "/skills/:id",
  requireAuth,
  asyncHandler((req, res) => {
    res.json(updateSkill(paramId(req), skillPatchSchema.parse(req.body)))
  }),
)
contentRouter.delete(
  "/skills/:id",
  requireAuth,
  asyncHandler((req, res) => {
    deleteSkill(paramId(req))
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
    res.status(201).json(insertCertificate(certificateSchema.parse(req.body)))
  }),
)
contentRouter.patch(
  "/certificates/:id",
  requireAuth,
  asyncHandler((req, res) => {
    res.json(updateCertificate(paramId(req), certificatePatchSchema.parse(req.body)))
  }),
)
contentRouter.delete(
  "/certificates/:id",
  requireAuth,
  asyncHandler((req, res) => {
    deleteCertificate(paramId(req))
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
    res.status(201).json(createProject(projectSchema.parse(req.body)))
  }),
)
contentRouter.patch(
  "/projects/:id",
  requireAuth,
  asyncHandler((req, res) => {
    res.json(updateProject(paramId(req), projectPatchSchema.parse(req.body)))
  }),
)
contentRouter.delete(
  "/projects/:id",
  requireAuth,
  asyncHandler((req, res) => {
    deleteProject(paramId(req))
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
    res.status(201).json(insertExperience(experienceSchema.parse(req.body)))
  }),
)
contentRouter.patch(
  "/experiences/:id",
  requireAuth,
  asyncHandler((req, res) => {
    res.json(updateExperience(paramId(req), experiencePatchSchema.parse(req.body)))
  }),
)
contentRouter.delete(
  "/experiences/:id",
  requireAuth,
  asyncHandler((req, res) => {
    deleteExperience(paramId(req))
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
    res.status(201).json(insertEducation(educationSchema.parse(req.body)))
  }),
)
contentRouter.patch(
  "/educations/:id",
  requireAuth,
  asyncHandler((req, res) => {
    res.json(updateEducation(paramId(req), educationPatchSchema.parse(req.body)))
  }),
)
contentRouter.delete(
  "/educations/:id",
  requireAuth,
  asyncHandler((req, res) => {
    deleteEducation(paramId(req))
    res.status(204).end()
  }),
)
