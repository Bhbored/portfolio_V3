import { getProjectCategoryName } from "../../../../../lib/project-category"
import {
  ProjectCategory,
  type Project,
  type Writable,
} from "../../../../shared/types"
import {
  ImageUploadField,
  MultiImageUploadField,
} from "../ImageUploadField"
import {
  SelectField,
  TagListField,
  TextAreaField,
  TextField,
} from "../AdminForm"

export default function ProjectForm({
  value,
  onChange,
  maxHierarchy,
  projects,
  editingId,
}: Readonly<{
  value: Writable<Project>
  onChange: (value: Writable<Project>) => void
  maxHierarchy: number
  projects: readonly Project[]
  editingId: string | null
}>) {
  const change = <K extends keyof Writable<Project>>(
    key: K,
    item: Writable<Project>[K],
  ) => onChange({ ...value, [key]: item })
  const folder =
    value.title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "projects"
  const hierarchyOptions = Array.from(
    { length: maxHierarchy },
    (_, i) => i + 1,
  )
  const swapWith = projects.find(
    (p) => p.id && p.id !== editingId && p.hierarchy === value.hierarchy,
  )
  return (
    <div className="space-y-5">
      <TextField
        label="Title"
        value={value.title}
        onChange={(item) => change("title", item)}
        required
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label="Category"
          value={value.project_category}
          onChange={(item) =>
            change("project_category", Number(item) as ProjectCategory)
          }
        >
          {Object.entries(ProjectCategory)
            .filter(([, item]) => typeof item === "number")
            .map(([name, item]) => (
              <option key={name} value={item}>
                {getProjectCategoryName(item as ProjectCategory)}
              </option>
            ))}
        </SelectField>
        <div>
          <SelectField
            label="Hierarchy (position)"
            value={value.hierarchy}
            onChange={(item) => change("hierarchy", Number(item))}
          >
            {hierarchyOptions.map((n) => {
              const owner = projects.find(
                (p) => p.id !== editingId && p.hierarchy === n,
              )
              return (
                <option key={n} value={n}>
                  {n}
                  {n === 1 ? " (first)" : n === maxHierarchy ? " (last)" : ""}
                  {owner ? ` — swap with ${owner.title}` : ""}
                </option>
              )
            })}
          </SelectField>
          {swapWith ? (
            <p className="mt-2 font-body text-xs text-on-surface-variant">
              Saving will swap positions with{" "}
              <span className="text-primary">{swapWith.title}</span>
              {editingId ? (
                <>
                  {" "}
                  (they take #
                  {projects.find((p) => p.id === editingId)?.hierarchy ?? "—"})
                </>
              ) : (
                <> (they move to #{maxHierarchy})</>
              )}
              .
            </p>
          ) : null}
        </div>
      </div>
      <TextAreaField
        label="Description"
        value={value.description}
        onChange={(item) => change("description", item)}
      />
      <ImageUploadField
        label="Cover image"
        value={value.image_url}
        onChange={(item) => change("image_url", item)}
        projectFolder={folder}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="GitHub URL"
          type="url"
          value={value.github_url}
          onChange={(item) => change("github_url", item)}
        />
        <TextField
          label="Live URL"
          type="url"
          value={value.live_url}
          onChange={(item) => change("live_url", item)}
        />
      </div>
      <TagListField
        label="Technologies"
        items={value.technologies}
        onChange={(items) => change("technologies", items)}
        placeholder="Technologies"
      />
      <TagListField
        label="Key features"
        items={value.key_features}
        onChange={(items) => change("key_features", items)}
        placeholder="Key features"
      />
      <MultiImageUploadField
        label="Screenshots"
        values={value.screenshots}
        onChange={(items) => change("screenshots", items)}
        projectFolder={folder}
      />
    </div>
  )
}
