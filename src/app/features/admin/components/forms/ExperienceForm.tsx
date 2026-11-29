import type { Experience, Writable } from "../../../../shared/types"
import { TagListField, TextField } from "../AdminForm"

export default function ExperienceForm({
  value,
  onChange,
  nextPriority,
  onUseNextPriority,
}: Readonly<{
  value: Writable<Experience>
  onChange: (value: Writable<Experience>) => void
  nextPriority: number
  onUseNextPriority: () => void
}>) {
  const change = <K extends keyof Writable<Experience>>(
    key: K,
    item: Writable<Experience>[K],
  ) => onChange({ ...value, [key]: item })
  return (
    <div className="space-y-5">
      <TextField
        label="Title"
        value={value.title}
        onChange={(item) => change("title", item)}
        required
      />
      <TextField
        label="Company"
        value={value.company}
        onChange={(item) => change("company", item)}
        required
      />
      <TextField
        label="Period"
        value={value.period}
        onChange={(item) => change("period", item)}
      />
      <label className="block">
        <span className="mb-2 block font-label text-xs uppercase tracking-widest text-on-surface-variant">
          Priority
        </span>
        <input
          className="w-full rounded-md border border-outline-variant/40 bg-surface-container-low/40 px-3 py-3 font-body text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30"
          type="number"
          min={1}
          step={1}
          value={value.priority}
          onChange={(event) =>
            change("priority", Math.max(1, Number(event.target.value) || 1))
          }
        />
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="text-xs text-on-surface-variant">
            Next available priority: {nextPriority}
          </p>
          <button
            type="button"
            onClick={onUseNextPriority}
            className="cursor-pointer font-label text-xs uppercase tracking-widest text-primary hover:text-secondary"
          >
            Use next
          </button>
        </div>
      </label>
      <TagListField
        label="Description bullets"
        items={value.description}
        onChange={(items) => change("description", items)}
        placeholder="Add a bullet and press Enter"
      />
    </div>
  )
}
