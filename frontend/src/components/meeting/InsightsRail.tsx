"use client";

import { useEffect, useState } from "react";
import { FileText, ListChecks, ListTree, Star } from "lucide-react";
import { speakerColor } from "@/lib/time";
import type { Segment } from "@/lib/meetingApi";

const INDEX = [
  { id: "overview", label: "Overview", icon: FileText },
  { id: "outline", label: "Outline", icon: ListTree },
  { id: "highlights", label: "Highlights", icon: Star },
  { id: "actions", label: "Action items", icon: ListChecks },
];

export default function InsightsRail({
  segments,
  speakerFilter,
  onSpeaker,
}: {
  segments: Segment[];
  speakerFilter: string | null;
  onSpeaker: (name: string | null) => void;
}) {
  // Index highlighting ("scrollspy"): the active section is the last one whose top edge has scrolled
  // above a line near the top of the page. A capture listener catches scrolling in any container.
  const [activeId, setActiveId] = useState("overview");
  useEffect(() => {
    const update = (e?: Event) => {
      let current = INDEX[0].id;
      let last = current;
      for (const { id } of INDEX) {
        const el = document.getElementById(id);
        if (!el) continue;
        last = id;
        if (el.getBoundingClientRect().top <= 200) current = id;
      }
      // At the very bottom the last section can never reach the top line, so it takes over.
      const t = e?.target;
      if (t instanceof HTMLElement && t.scrollHeight > t.clientHeight && t.scrollTop + t.clientHeight >= t.scrollHeight - 4) {
        current = last;
      }
      setActiveId(current);
    };
    update();
    document.addEventListener("scroll", update, true);
    return () => document.removeEventListener("scroll", update, true);
  }, []);

  // talk time per speaker, in seconds
  const talk = new Map<string, number>();
  segments.forEach((s) => talk.set(s.speaker, (talk.get(s.speaker) ?? 0) + (s.end_sec - s.start_sec)));
  const total = [...talk.values()].reduce((a, b) => a + b, 0) || 1;
  const speakers = [...talk.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <aside className="hidden w-60 shrink-0 space-y-8 overflow-y-auto border-r border-line p-5 xl:block">
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Index</p>
        <ul className="space-y-1">
          {INDEX.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <button
                onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition ${
                  activeId === id ? "bg-raised text-white" : "text-soft hover:bg-raised"
                }`}
              >
                <Icon size={15} className={activeId === id ? "text-brand-text" : "text-muted"} /> {label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Speaker talk time</p>
        <ul className="space-y-1">
          {speakers.map(([name, sec]) => {
            const pct = Math.round((sec / total) * 100);
            const active = speakerFilter === name;
            return (
              <li key={name}>
                <button
                  onClick={() => onSpeaker(active ? null : name)}
                  className={`w-full rounded-lg px-2.5 py-2 text-left transition ${active ? "bg-brand-soft" : "hover:bg-raised"}`}
                >
                  <div className="flex justify-between text-sm">
                    <span className={speakerColor(name)}>{name}</span>
                    <span className="text-xs tabular-nums text-muted">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1 rounded bg-line">
                    <div className="h-1 rounded bg-brand" style={{ width: `${pct}%` }} />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 px-2.5 text-xs text-muted">Click a speaker to filter the transcript.</p>
      </div>
    </aside>
  );
}
