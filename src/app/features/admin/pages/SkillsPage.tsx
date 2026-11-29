import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  createSkill,
  deleteSkill,
  skillKeys,
  skillQueries,
  updateSkill,
} from "../../skills/skills.service";
import { getIcon } from "../../../shared/data/icons";
import { certificateQueries } from "../../certificates/certificates.service";
import PaginationControls from "../components/PaginationControls";
import type { Skill, Writable } from "../../../shared/types";
import SidePanel from "../../../shared/components/SidePanel";
import Dialog from "../../../shared/components/Dialog";
import { useToast } from "../../../shared/components/Toast";
import SkillForm from "../components/forms/SkillForm";
import {
  DataTableShell,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SelectField,
  TextField,
  thClass,
  tdClass,
  rowClass,
} from "../components/AdminForm";

const PAGE_SIZE = 10;
const emptySkill = (): Writable<Skill> => ({
  title: "",
  icon: 51,
  priority: 1,
  skill_category_id: null,
  certificate_id: null,
  mastery_level: 50,
  is_new: false,
  details: [],
});

export default function SkillsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { data: skills = [] } = useQuery(skillQueries.list());
  const { data: categories = [] } = useQuery(skillQueries.categories());
  const { data: certificates = [] } = useQuery(certificateQueries.list());
  const [page, setPage] = useState(1);
  const [panelOpen, setPanelOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [draft, setDraft] = useState<Writable<Skill>>(emptySkill);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const closePanel = useCallback(() => setPanelOpen(false), []);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [certificateFilter, setCertificateFilter] = useState<
    "all" | "with" | "without"
  >("all");
  const [newFilter, setNewFilter] = useState<"all" | "new" | "not-new">("all");
  const nextPriority = useMemo(() => {
    if (!draft.skill_category_id) return 1;
    const maxInCategory = skills
      .filter(
        (skill) =>
          skill.skill_category_id === draft.skill_category_id &&
          skill.id !== editingId,
      )
      .reduce((max, skill) => Math.max(max, skill.priority), 0);
    return maxInCategory + 1;
  }, [draft.skill_category_id, editingId, skills]);
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: skillKeys.all });
  const create = useMutation({
    mutationFn: () => createSkill(draft),
    onSuccess: async () => {
      await invalidate();
      toast.success({ title: "Skill created" });
      setPanelOpen(false);
      setPage(1);
    },
    onError: (error) =>
      toast.error({
        title: "Could not create skill",
        description: error instanceof Error ? error.message : "Unknown error",
      }),
  });
  const update = useMutation({
    mutationFn: ({ id, row }: { id: string; row: Writable<Skill> }) =>
      updateSkill(id, row),
    onSuccess: async () => {
      await invalidate();
      toast.success({ title: "Skill updated" });
      closePanel();
    },
    onError: (error) =>
      toast.error({
        title: "Could not update skill",
        description: error instanceof Error ? error.message : "Unknown error",
      }),
  });
  const remove = useMutation({
    mutationFn: deleteSkill,
    onSuccess: async () => {
      await invalidate();
      toast.success({ title: "Skill deleted" });
      setDeleteTarget(null);
    },
    onError: (error) =>
      toast.error({
        title: "Could not delete skill",
        description: error instanceof Error ? error.message : "Unknown error",
      }),
  });
  const filteredSkills = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return skills.filter((skill) => {
      const categoryName =
        categories.find((category) => category.id === skill.skill_category_id)
          ?.category ?? "";
      const matchesSearch =
        !term ||
        skill.title.toLowerCase().includes(term) ||
        categoryName.toLowerCase().includes(term) ||
        skill.details.some((detail) => detail.toLowerCase().includes(term));
      const matchesCategory =
        !categoryFilter || skill.skill_category_id === categoryFilter;
      const matchesCertificate =
        certificateFilter === "all" ||
        (certificateFilter === "with" && Boolean(skill.certificate_id)) ||
        (certificateFilter === "without" && !skill.certificate_id);
      const matchesNew =
        newFilter === "all" ||
        (newFilter === "new" && skill.is_new) ||
        (newFilter === "not-new" && !skill.is_new);
      return (
        matchesSearch && matchesCategory && matchesCertificate && matchesNew
      );
    });
  }, [skills, categories, searchTerm, categoryFilter, certificateFilter, newFilter]);
  const rows = filteredSkills.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => {
    setPage(1);
  }, [searchTerm, categoryFilter, certificateFilter, newFilter]);
  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredSkills.length / PAGE_SIZE));
    if (page > totalPages) setPage(totalPages);
  }, [filteredSkills.length, page]);
  const hasActiveFilters =
    searchTerm.trim().length > 0 ||
    categoryFilter.length > 0 ||
    certificateFilter !== "all" ||
    newFilter !== "all";
  const save = () =>
    mode === "create"
      ? create.mutate()
      : editingId && update.mutate({ id: editingId, row: draft });
  const openCreate = () => {
    setMode("create");
    setDraft(emptySkill());
    setEditingId(null);
    setPanelOpen(true);
  };
  const openEdit = (skill: Skill) => {
    const { id, created_at: _c, updated_at: _u, ...row } = skill;
    setMode("edit");
    setEditingId(id);
    setDraft(row);
    setPanelOpen(true);
  };
  return (
    <div className="space-y-6">
      <PageHeader
        title="Skills"
        description="Edit portfolio skills and their metadata."
        action={
          <PrimaryButton onClick={openCreate}>
            <Plus className="size-4" /> Add skill
          </PrimaryButton>
        }
      />
      <DataTableShell>
        <div className="grid gap-4 border-b border-white/10 px-4 py-4 sm:grid-cols-2 lg:grid-cols-5">
          <TextField
            label="Search"
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Title, category, details..."
          />
          <SelectField
            label="Category"
            value={categoryFilter}
            onChange={setCategoryFilter}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.category}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Certificate"
            value={certificateFilter}
            onChange={(value) =>
              setCertificateFilter(value as "all" | "with" | "without")
            }
          >
            <option value="all">All</option>
            <option value="with">With certificate</option>
            <option value="without">Without certificate</option>
          </SelectField>
          <SelectField
            label="Status"
            value={newFilter}
            onChange={(value) =>
              setNewFilter(value as "all" | "new" | "not-new")
            }
          >
            <option value="all">All</option>
            <option value="new">New only</option>
            <option value="not-new">Not new</option>
          </SelectField>
          <div className="flex items-end">
            <SecondaryButton
              disabled={!hasActiveFilters}
              onClick={() => {
                setSearchTerm("");
                setCategoryFilter("");
                setCertificateFilter("all");
                setNewFilter("all");
              }}
            >
              Clear filters
            </SecondaryButton>
          </div>
        </div>
      </DataTableShell>
      <DataTableShell>
        <div className="overflow-x-auto">
          <table className="w-full min-w-225 text-left">
            <thead>
              <tr className="border-b border-white/10">
                {[
                  "Icon",
                  "Title",
                  "Category",
                  "Priority",
                  "Certificate",
                  "Mastery",
                  "Details",
                  "Actions",
                ].map((header) => (
                  <th key={header} className={thClass}>
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((skill) => {
                const Icon = getIcon(skill.icon);
                return (
                  <tr key={skill.id} className={rowClass}>
                    <td className={tdClass}>
                      <Icon className="size-5 text-primary" />
                    </td>
                    <td className={tdClass}>{skill.title}</td>
                    <td className={tdClass}>
                      {categories.find(
                        (category) => category.id === skill.skill_category_id,
                      )?.category ?? "—"}
                    </td>
                    <td className={`${tdClass} tabular-nums`}>
                      {skill.priority}
                    </td>
                    <td className={tdClass}>
                      {certificates.find(
                        (certificate) =>
                          certificate.id === skill.certificate_id,
                      )?.title ?? "—"}
                    </td>
                    <td className={`${tdClass} tabular-nums`}>
                      {skill.mastery_level}%
                    </td>
                    <td className={tdClass}>
                      {skill.details.join(", ") || "—"}
                    </td>
                    <td className={tdClass}>
                      <button
                        type="button"
                        aria-label={`Edit ${skill.title}`}
                        onClick={() => openEdit(skill)}
                        className="mr-2 cursor-pointer text-primary"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${skill.title}`}
                        onClick={() =>
                          setDeleteTarget({ id: skill.id, label: skill.title })
                        }
                        className="cursor-pointer text-secondary"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className={`${tdClass} py-8 text-center text-on-surface-variant`}
                  >
                    No skills match current filters.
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
            totalItems={filteredSkills.length}
            onPageChange={setPage}
          />
        </div>
      </DataTableShell>
      <SidePanel
        open={panelOpen}
        onClose={closePanel}
        title={mode === "create" ? "Add skill" : "Edit skill"}
        widthClassName="w-full max-w-xl"
        footer={
          <div className="flex justify-end gap-3">
            <SecondaryButton onClick={closePanel}>
              Cancel
            </SecondaryButton>
            <PrimaryButton
              onClick={save}
              disabled={create.isPending || update.isPending}
            >
              {mode === "create" ? "Save skill" : "Save changes"}
            </PrimaryButton>
          </div>
        }
      >
        <SkillForm
          value={draft}
          onChange={setDraft}
          categories={categories}
          certificates={certificates}
          nextPriority={nextPriority}
          onUseNextPriority={() =>
            setDraft((current) => ({ ...current, priority: nextPriority }))
          }
        />
      </SidePanel>
      <Dialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete skill?"
        description={`This will permanently delete ${deleteTarget?.label ?? "this skill"}.`}
        variant="danger"
        confirmLabel="Delete"
        onConfirm={() => deleteTarget && remove.mutate(deleteTarget.id)}
        confirming={remove.isPending}
      />
    </div>
  );
}
