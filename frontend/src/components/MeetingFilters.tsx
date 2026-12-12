"use client";

import { useEffect, useRef, useState } from "react";
import { ListFilter } from "lucide-react";

export type Filters = { sort: string; participant: string; date_from: string; date_to: string };
export const EMPTY_FILTERS: Filters = { sort: "newest", participant: "", date_from: "", date_to: "" };

const field =
  "w-full rounded-lg border border-line bg-app px-3 py-2 text-sm outline-none focus:border-brand [color-scheme:dark]";

export default function MeetingFilters({
  value,
  onChange,
}: {
  value: Filters;
  onChange: (f: Filters) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const active =
    [value.participant, value.date_from, value.date_to].filter(Boolean).length + (value.sort !== "newest" ? 1 : 0);
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch });

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm text-soft hover:bg-raised"
      >
        <ListFilter size={16} /> Filters
        {active > 0 && (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] text-white">
            {active}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-11 z-30 w-72 space-y-3 rounded-xl border border-line bg-raised p-4 shadow-2xl">
          <label className="block text-xs text-muted">
            Sort by
            <select value={value.sort} onChange={(e) => set({ sort: e.target.value })} className={`${field} mt-1`}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
          <label className="block text-xs text-muted">
            Participant
            <input
              value={value.participant}
              onChange={(e) => set({ participant: e.target.value })}
              placeholder="e.g. Priya"
              className={`${field} mt-1`}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs text-muted">
              From
              <input type="date" value={value.date_from} onChange={(e) => set({ date_from: e.target.value })} className={`${field} mt-1`} />
            </label>
            <label className="block text-xs text-muted">
              To
              <input type="date" value={value.date_to} onChange={(e) => set({ date_to: e.target.value })} className={`${field} mt-1`} />
            </label>
          </div>
          <button onClick={() => onChange(EMPTY_FILTERS)} className="text-sm text-brand-text hover:underline">
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
