"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { formatTime, speakerColor } from "@/lib/time";
import type { Segment } from "@/lib/meetingApi";

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  // split() with a capture group puts the matches at the odd indexes
  const parts = text.split(new RegExp(`(${escapeRe(query.trim())})`, "gi"));
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded bg-yellow-400/80 px-0.5 text-black">
            {p}
          </mark>
        ) : (
          p
        )
      )}
    </>
  );
}

export default function TranscriptPanel({
  segments,
  activeId,
  playing,
  speakerFilter,
  onClearSpeaker,
  onSeek,
}: {
  segments: Segment[];
  activeId: number | null;
  playing: boolean;
  speakerFilter: string | null;
  onClearSpeaker: () => void;
  onSeek: (sec: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [matchPos, setMatchPos] = useState(0);
  const rows = useRef<Record<number, HTMLDivElement | null>>({});

  const visible = useMemo(
    () => (speakerFilter ? segments.filter((s) => s.speaker === speakerFilter) : segments),
    [segments, speakerFilter]
  );
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? visible.filter((s) => s.text.toLowerCase().includes(q)).map((s) => s.id) : [];
  }, [visible, query]);

  // keep the line being played in view
  useEffect(() => {
    if (playing && activeId != null) rows.current[activeId]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeId, playing]);

  const goTo = (pos: number) => {
    if (matches.length === 0) return;
    const next = (pos + matches.length) % matches.length;
    setMatchPos(next);
    rows.current[matches[next]]?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  return (
    <aside className="flex h-[560px] shrink-0 flex-col border-t border-line xl:h-auto xl:w-[420px] xl:border-l xl:border-t-0">
      <div className="space-y-3 border-b border-line p-4">
        <p className="text-sm font-medium">Transcript</p>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setMatchPos(0);
            }}
            onKeyDown={(e) => e.key === "Enter" && goTo(matchPos + (e.shiftKey ? -1 : 1))}
            placeholder="Search in transcript"
            className="w-full rounded-lg border border-line bg-panel py-2 pl-9 pr-24 text-sm outline-none focus:border-brand"
          />
          {query && (
            <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1 text-xs text-muted">
              <span className="tabular-nums">{matches.length ? `${matchPos + 1}/${matches.length}` : "0/0"}</span>
              <button aria-label="Previous match" onClick={() => goTo(matchPos - 1)} className="rounded p-0.5 hover:bg-raised"><ChevronUp size={15} /></button>
              <button aria-label="Next match" onClick={() => goTo(matchPos + 1)} className="rounded p-0.5 hover:bg-raised"><ChevronDown size={15} /></button>
            </div>
          )}
        </div>
        {speakerFilter && (
          <button onClick={onClearSpeaker} className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs text-brand-text">
            Speaker: {speakerFilter} <X size={12} />
          </button>
        )}
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto p-3">
        {visible.map((s) => {
          const isActive = s.id === activeId;
          const isMatch = matches.includes(s.id);
          return (
            <div
              key={s.id}
              ref={(el) => {
                rows.current[s.id] = el;
              }}
              onClick={() => onSeek(s.start_sec)}
              className={`cursor-pointer rounded-lg border-l-2 p-3 transition ${
                isActive ? "border-brand bg-brand-soft/60" : "border-transparent hover:bg-raised"
              } ${isMatch && !isActive ? "bg-raised/70" : ""}`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className={`font-medium ${speakerColor(s.speaker)}`}>{s.speaker}</span>
                <span className="tabular-nums text-muted">{formatTime(s.start_sec)}</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-soft">
                <Highlight text={s.text} query={query} />
              </p>
            </div>
          );
        })}
        {visible.length === 0 && <p className="py-10 text-center text-sm text-muted">No transcript available.</p>}
      </div>
    </aside>
  );
}
