import { lazy, Suspense } from "react"
import { BrowserRouter, Outlet, Routes, Route } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Loader2 } from "lucide-react"
import MainLayout from "./app/shared/components/layout/MainLayout"
import EmptyLayout from "./app/shared/components/layout/EmptyLayout"
import { LandingProvider } from "./app/providers/LandingProvider"
import HeroSection from "./app/features/landing/HeroSection"
import { STALE_TIME } from "./app/shared/api/supabase-utils"

const SkillsSection = lazy(() => import("./app/features/skills/SkillsSection"))
const ProjectsSection = lazy(
  () => import("./app/features/projects/ProjectsSection"),
)
const CertificatesSection = lazy(
  () => import("./app/features/certificates/CertificatesSection"),
)
const ExperienceSection = lazy(
  () => import("./app/features/experience/ExperienceSection"),
)
const EducationSection = lazy(
  () => import("./app/features/education/EducationSection"),
)
const ContactSection = lazy(
  () => import("./app/features/contact/ContactSection"),
)
const ProjectDetailsPage = lazy(
  () => import("./app/features/projects/ProjectDetailsPage"),
)
const AdminRoutes = lazy(() => import("./app/routes/AdminRoutes"))
const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import("@tanstack/react-query-devtools").then((mod) => ({
        default: mod.ReactQueryDevtools,
      })),
    )
  : () => null

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

function RouteFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background">
      <Loader2
        className="size-8 animate-spin text-primary"
        aria-label="Loading"
      />
    </div>
  )
}

function SectionFallback() {
  return (
    <div className="flex min-h-48 items-center justify-center">
      <Loader2
        className="size-6 animate-spin text-primary"
        aria-label="Loading"
      />
    </div>
  )
}

function HomePage() {
  return (
    <div>
      <HeroSection />
      <Suspense fallback={<SectionFallback />}>
        <SkillsSection />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <ProjectsSection />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <ExperienceSection />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <CertificatesSection />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <EducationSection />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <ContactSection />
      </Suspense>
    </div>
  )
}

function PublicDataLayout() {
  return (
    <LandingProvider>
      <Outlet />
    </LandingProvider>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route element={<PublicDataLayout />}>
              <Route element={<MainLayout />}>
                <Route index element={<HomePage />} />
              </Route>
              <Route element={<EmptyLayout />}>
                <Route path="project/:id" element={<ProjectDetailsPage />} />
              </Route>
            </Route>
            <Route path="admin/*" element={<AdminRoutes />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      {import.meta.env.DEV ? (
        <Suspense fallback={null}>
          <ReactQueryDevtools initialIsOpen={false} />
        </Suspense>
      ) : null}
    </QueryClientProvider>
  )
}
