"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, MessageSquare, Scissors, Search, Star, X } from "lucide-react";
import { formatTime, speakerColor } from "@/lib/time";
import type { Annotation, AnnotationKind, Segment } from "@/lib/meetingApi";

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
  annotations,
  initialQuery = "",
  onAnnotate,
  onRemoveAnnotation,
}: {
  segments: Segment[];
  activeId: number | null;
  playing: boolean;
  speakerFilter: string | null;
  onClearSpeaker: () => void;
  onSeek: (sec: number) => void;
  annotations: Annotation[];
  initialQuery?: string;
  onAnnotate: (segmentId: number, kind: AnnotationKind, body?: string) => Promise<void>;
  onRemoveAnnotation: (id: number) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [commentFor, setCommentFor] = useState<number | null>(null);
  const [commentText, setCommentText] = useState("");
  const [matchPos, setMatchPos] = useState(0);
  const rows = useRef<Record<number, HTMLDivElement | null>>({});

  // the ?q= from a search link arrives after the first render, so copy it in when it changes
  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  const bySegment = useMemo(() => {
    const map = new Map<number, Annotation[]>();
    annotations.forEach((a) => map.set(a.segment_id, [...(map.get(a.segment_id) ?? []), a]));
    return map;
  }, [annotations]);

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
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-3 border-b border-line p-4">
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
          const marks = bySegment.get(s.id) ?? [];
          const highlight = marks.find((a) => a.kind === "highlight");
          const clip = marks.find((a) => a.kind === "soundbite");
          const comments = marks.filter((a) => a.kind === "comment");
          const tool = "rounded p-1 transition hover:bg-line hover:text-white";
          return (
            <div
              key={s.id}
              ref={(el) => {
                rows.current[s.id] = el;
              }}
              onClick={() => onSeek(s.start_sec)}
              className={`group cursor-pointer rounded-lg border-l-2 p-3 transition ${
                isActive ? "border-brand bg-brand-soft/60" : highlight ? "border-amber-400 bg-amber-400/10" : "border-transparent hover:bg-raised"
              } ${isMatch && !isActive ? "bg-raised/70" : ""}`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className={`font-medium ${speakerColor(s.speaker)}`}>{s.speaker}</span>
                <div className="flex items-center gap-1 text-muted" onClick={(e) => e.stopPropagation()}>
                  <button
                    aria-label={highlight ? "Remove highlight" : "Highlight line"}
                    title={highlight ? "Remove highlight" : "Highlight"}
                    onClick={() => (highlight ? onRemoveAnnotation(highlight.id) : onAnnotate(s.id, "highlight"))}
                    className={`${tool} ${highlight ? "text-amber-400" : "opacity-0 focus:opacity-100 group-hover:opacity-100"}`}
                  >
                    <Star size={14} fill={highlight ? "currentColor" : "none"} />
                  </button>
                  <button
                    aria-label={clip ? "Remove soundbite" : "Save as soundbite"}
                    title={clip ? "Remove soundbite" : "Save as soundbite"}
                    onClick={() => (clip ? onRemoveAnnotation(clip.id) : onAnnotate(s.id, "soundbite"))}
                    className={`${tool} ${clip ? "text-brand-text" : "opacity-0 focus:opacity-100 group-hover:opacity-100"}`}
                  >
                    <Scissors size={14} />
                  </button>
                  <button
                    aria-label="Add comment"
                    title="Comment"
                    onClick={() => {
                      setCommentFor(commentFor === s.id ? null : s.id);
                      setCommentText("");
                    }}
                    className={`${tool} ${comments.length ? "text-sky-300" : "opacity-0 focus:opacity-100 group-hover:opacity-100"}`}
                  >
                    <MessageSquare size={14} />
                  </button>
                  <span className="ml-1 tabular-nums">{formatTime(s.start_sec)}</span>
                </div>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-soft">
                <Highlight text={s.text} query={query} />
              </p>

              {(comments.length > 0 || commentFor === s.id) && (
                <div className="mt-2 space-y-1.5" onClick={(e) => e.stopPropagation()}>
                  {comments.map((c) => (
                    <div key={c.id} className="flex items-start justify-between gap-2 rounded-md bg-app/70 px-2.5 py-1.5 text-xs text-soft">
                      <span><span className="font-medium text-sky-300">{c.author}:</span> {c.body}</span>
                      <button aria-label="Delete comment" onClick={() => onRemoveAnnotation(c.id)} className="text-muted hover:text-red-400">
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  {commentFor === s.id && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!commentText.trim()) return;
                        await onAnnotate(s.id, "comment", commentText.trim());
                        setCommentFor(null);
                        setCommentText("");
                      }}
                      className="flex gap-2"
                    >
                      <input
                        autoFocus
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Write a comment"
                        maxLength={1000}
                        className="min-w-0 flex-1 rounded-md border border-line bg-app px-2.5 py-1.5 text-xs outline-none focus:border-brand"
                      />
                      <button type="submit" disabled={!commentText.trim()} className="rounded-md bg-brand px-3 text-xs font-medium text-white hover:bg-brand-hover disabled:opacity-50">
                        Post
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {visible.length === 0 && <p className="py-10 text-center text-sm text-muted">No transcript available.</p>}
      </div>
    </div>
  );
}
