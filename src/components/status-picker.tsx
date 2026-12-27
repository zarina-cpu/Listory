"use client";

import type { Status, StatusCode } from "@/lib/templates";

export function StatusPicker({
  statuses, value, onChange, label,
}: { statuses: Status[]; value: StatusCode; onChange: (v: StatusCode) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-(--well) p-1.5 pressed">
      {statuses.map((s) => (
        <button
          type="button" key={s.code} aria-pressed={value === s.code}
          onClick={() => value !== s.code && onChange(s.code)}
          className="min-h-9 rounded-lg px-3 text-sm font-medium text-muted aria-pressed:chosen aria-pressed:bg-panel aria-pressed:raised"
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
