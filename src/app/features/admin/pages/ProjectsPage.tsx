import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  createProject,
  deleteProject,
  projectKeys,
  projectQueries,
  sortProjectsByHierarchy,
  updateProject,
} from "../../projects/projects.service";
import { getProjectCategoryName } from "../../../../lib/project-category";
import {
  ProjectCategory,
  type Project,
  type Writable,
} from "../../../shared/types";
import SidePanel from "../../../shared/components/SidePanel";
import Dialog from "../../../shared/components/Dialog";
import { useToast } from "../../../shared/components/Toast";
import MediaImage from "../../../shared/components/MediaImage";
import PaginationControls from "../components/PaginationControls";
import ProjectForm from "../components/forms/ProjectForm";
import {
  DataTableShell,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  thClass,
  tdClass,
  rowClass,
} from "../components/AdminForm";

const PAGE_SIZE = 10;
const blankProject = (nextHierarchy = 1): Writable<Project> => ({
  title: "",
  description: "",
  image_url: "",
  project_category: ProjectCategory.WebApplication,
  hierarchy: nextHierarchy,
  github_url: "",
  live_url: "",
  technologies: [],
  key_features: [],
  screenshots: [],
});

export default function ProjectsPage() {
  const client = useQueryClient();
  const toast = useToast();
  const { data: projectsData = [] } = useQuery(projectQueries.list());
  const projects = sortProjectsByHierarchy(projectsData);
  const [page, setPage] = useState(1);
  const [panelOpen, setPanelOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [draft, setDraft] = useState<Writable<Project>>(blankProject);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const invalidate = () =>
    client.invalidateQueries({ queryKey: projectKeys.all });
  const fail = (error: unknown) =>
    toast.error({
      title: "Could not save project",
      description: error instanceof Error ? error.message : "Unknown error",
    });
  const create = useMutation({
    mutationFn: () => createProject(draft),
    onSuccess: async () => {
      await invalidate();
      toast.success({ title: "Project created" });
      setPanelOpen(false);
    },
    onError: fail,
  });
  const update = useMutation({
    mutationFn: () =>
      editingId
        ? updateProject(editingId, draft)
        : Promise.reject(new Error("No project selected")),
    onSuccess: async () => {
      await invalidate();
      toast.success({ title: "Project updated" });
      setPanelOpen(false);
    },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: deleteProject,
    onSuccess: async () => {
      await invalidate();
      toast.success({ title: "Project deleted" });
      setDeleteTarget(null);
    },
    onError: (error) =>
      toast.error({
        title: "Could not delete project",
        description: error instanceof Error ? error.message : "Unknown error",
      }),
  });
  const rows = projects.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const maxHierarchy =
    mode === "create" ? projects.length + 1 : Math.max(projects.length, 1);
  const openEdit = (project: Project) => {
    const { id, created_at: _c, updated_at: _u, ...item } = project;
    if (!id) return;
    setMode("edit");
    setEditingId(id);
    setDraft({ ...item, hierarchy: item.hierarchy || 1 });
    setPanelOpen(true);
  };
  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="Manage portfolio projects and their media."
        action={
          <PrimaryButton
            onClick={() => {
              setMode("create");
              setDraft(blankProject(1));
              setEditingId(null);
              setPanelOpen(true);
            }}
          >
            <Plus className="size-4" /> Add project
          </PrimaryButton>
        }
      />
      <DataTableShell>
        <div className="overflow-x-auto">
          <table className="w-full min-w-225 text-left">
            <thead>
              <tr className="border-b border-white/10">
                {[
                  "#",
                  "Image",
                  "Title",
                  "Category",
                  "Technologies",
                  "Actions",
                ].map((item) => (
                  <th key={item} className={thClass}>
                    {item}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((project) => (
                <tr key={project.id} className={rowClass}>
                  <td className={`${tdClass} tabular-nums`}>
                    {project.hierarchy}
                  </td>
                  <td className={tdClass}>
                    {project.image_url ? (
                      <MediaImage
                        src={project.image_url}
                        alt=""
                        frame="none"
                        className="size-12 rounded-lg"
                      />
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={tdClass}>
                    <p>{project.title}</p>
                    <p className="max-w-72 truncate text-xs text-on-surface-variant">
                      {project.description}
                    </p>
                  </td>
                  <td className={tdClass}>
                    {getProjectCategoryName(project.project_category)}
                  </td>
                  <td className={tdClass}>
                    {project.technologies.join(", ") || "—"}
                  </td>
                  <td className={tdClass}>
                    {project.id ? (
                      <>
                        <button
                          type="button"
                          className="mr-2 cursor-pointer text-primary"
                          onClick={() => openEdit(project)}
                          aria-label={`Edit ${project.title}`}
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          className="cursor-pointer text-secondary"
                          onClick={() =>
                            setDeleteTarget({
                              id: project.id!,
                              label: project.title,
                            })
                          }
                          aria-label={`Delete ${project.title}`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className={`${tdClass} py-8 text-center text-on-surface-variant`}
                  >
                    No projects yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <div className="px-4">
          <PaginationControls
            currentPage={page}
            pageSize={PAGE_SIZE}
            totalItems={projects.length}
            onPageChange={setPage}
          />
        </div>
      </DataTableShell>
      <SidePanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        title={mode === "create" ? "Add project" : "Edit project"}
        widthClassName="w-full max-w-2xl"
        footer={
          <div className="flex justify-end gap-3">
            <SecondaryButton onClick={() => setPanelOpen(false)}>
              Cancel
            </SecondaryButton>
            <PrimaryButton
              onClick={() =>
                mode === "create" ? create.mutate() : update.mutate()
              }
              disabled={create.isPending || update.isPending}
            >
              Save
            </PrimaryButton>
          </div>
        }
      >
        <ProjectForm
          value={draft}
          onChange={setDraft}
          maxHierarchy={maxHierarchy}
          projects={projects}
          editingId={editingId}
        />
      </SidePanel>
      <Dialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete project?"
        description={`This will permanently delete ${deleteTarget?.label ?? "this project"}.`}
        variant="danger"
        confirmLabel="Delete"
        onConfirm={() => deleteTarget && remove.mutate(deleteTarget.id)}
        confirming={remove.isPending}
      />
    </div>
  );
}
