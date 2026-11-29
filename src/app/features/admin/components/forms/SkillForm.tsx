import { createElement, useEffect, useMemo, useRef, useState } from "react";
import { getIcon, getIconOptions } from "../../../../shared/data/icons";
import type { Skill, Writable } from "../../../../shared/types";
import { SelectField, TagListField, TextField } from "../AdminForm";

export default function SkillForm({
  value,
  onChange,
  categories,
  certificates,
  nextPriority,
  onUseNextPriority,
}: Readonly<{
  value: Writable<Skill>;
  onChange: (value: Writable<Skill>) => void;
  categories: { id: string; category: string }[];
  certificates: { id: string; title: string }[];
  nextPriority: number;
  onUseNextPriority: () => void;
}>) {
  const [search, setSearch] = useState("");
  const [iconMenuOpen, setIconMenuOpen] = useState(false);
  const iconMenuRef = useRef<HTMLDivElement>(null);
  const options = useMemo(
    () =>
      getIconOptions().filter((option) =>
        option.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [search],
  );
  const selectedIcon = getIcon(value.icon);
  const selectedIconName =
    getIconOptions().find((option) => option.id === value.icon)?.name ??
    "Select icon";
  const change = <K extends keyof Writable<Skill>>(
    key: K,
    item: Writable<Skill>[K],
  ) => onChange({ ...value, [key]: item });
  useEffect(() => {
    if (!iconMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!iconMenuRef.current) return;
      if (!iconMenuRef.current.contains(event.target as Node)) {
        setIconMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [iconMenuOpen]);
  return (
    <div className="space-y-5">
      <TextField
        label="Title"
        value={value.title}
        onChange={(item) => change("title", item)}
        required
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <TextField
            label="Search icons"
            value={search}
            onChange={setSearch}
            placeholder="Search icon names"
          />
          <div className="flex items-center gap-2 text-sm text-primary">
            {createElement(selectedIcon, { className: "size-4" })} Selected icon
          </div>
          <div ref={iconMenuRef} className="relative">
            <label className="block">
              <span className="mb-2 block font-label text-xs uppercase tracking-widest text-on-surface-variant">
                Icon
              </span>
              <button
                type="button"
                onClick={() => setIconMenuOpen((open) => !open)}
                className="flex w-full cursor-pointer items-center justify-between rounded-md border border-outline-variant/40 bg-surface-container-highest/70 px-3 py-3 text-left font-body text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary/30"
              >
                <span className="inline-flex items-center gap-2">
                  {createElement(selectedIcon, { className: "size-4" })}
                  {selectedIconName}
                </span>
                <span className="text-on-surface-variant">▼</span>
              </button>
            </label>
            {iconMenuOpen ? (
              <div className="absolute z-20 mt-2 max-h-56 w-full overflow-y-auto rounded-md border border-outline-variant/40 bg-surface-container-high shadow-lg">
                {options.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-on-surface-variant">
                    No icons found.
                  </p>
                ) : (
                  options.map((option) => {
                    const selected = option.id === value.icon;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          change("icon", option.id);
                          setIconMenuOpen(false);
                        }}
                        className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm transition-colors ${
                          selected
                            ? "bg-primary/15 text-primary"
                            : "text-on-surface hover:bg-surface-container-highest"
                        }`}
                      >
                        {createElement(getIcon(option.id), {
                          className: "size-4 shrink-0",
                        })}
                        <span>{option.name}</span>
                      </button>
                    );
                  })
                )}
              </div>
            ) : null}
          </div>
        </div>
        <SelectField
          label="Category"
          value={value.skill_category_id ?? ""}
          onChange={(item) => change("skill_category_id", item || null)}
        >
          <option value="">No category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.category}
            </option>
          ))}
        </SelectField>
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
              Next in selected category: {nextPriority}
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
        <SelectField
          label="Certificate"
          value={value.certificate_id ?? ""}
          onChange={(item) => change("certificate_id", item || null)}
        >
          <option value="">No certificate</option>
          {certificates.map((certificate) => (
            <option key={certificate.id} value={certificate.id}>
              {certificate.title}
            </option>
          ))}
        </SelectField>
      </div>
      <label className="block">
        <span className="mb-2 block font-label text-xs uppercase tracking-widest text-on-surface-variant">
          Mastery: {value.mastery_level}%
        </span>
        <input
          className="w-full accent-primary"
          type="range"
          min="0"
          max="100"
          step="5"
          value={value.mastery_level}
          onChange={(event) =>
            change("mastery_level", Number(event.target.value))
          }
        />
      </label>
      <label className="flex items-center gap-3 text-sm text-on-surface">
        <input
          className="size-4 accent-primary"
          type="checkbox"
          checked={value.is_new}
          onChange={(event) => change("is_new", event.target.checked)}
        />{" "}
        Mark as new
      </label>
      <TagListField
        label="Details"
        items={value.details}
        onChange={(items) => change("details", items)}
        placeholder="Add a detail and press Enter"
      />
    </div>
  );
}
