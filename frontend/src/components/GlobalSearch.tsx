"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ListChecks, Search, TextQuote } from "lucide-react";
import Modal from "./Modal";
import { searchAll, type SearchResults } from "@/lib/bonusApi";
import { formatTime } from "@/lib/time";

/** Search across every meeting: titles, summaries, tags, transcript lines and action items. */
export default function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQ("");
    setResults(null);
    setError(false);
    setTimeout(() => input.current?.focus(), 0);
  }, [open]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    let stale = false; // ignore answers that arrive after the user typed something newer
    const timer = setTimeout(() => {
      searchAll(term)
        .then((r) => !stale && (setResults(r), setError(false)))
        .catch(() => !stale && setError(true))
        .finally(() => !stale && setLoading(false));
    }, 250);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [q]);

  const go = (meetingId: number, sec?: number) => {
    const params = new URLSearchParams();
    if (sec !== undefined) params.set("t", String(Math.floor(sec)));
    if (sec !== undefined) params.set("q", q.trim());
    onClose();
    router.push(`/meeting/${meetingId}${params.size ? `?${params}` : ""}`);
  };

  const empty = results && !results.meetings.length && !results.lines.length && !results.action_items.length;
  const row = "flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-white/5";

  return (
    <Modal open={open} onClose={onClose} wide>
      <h2 className="text-lg font-semibold">Search all meetings</h2>
      <div className="relative mt-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search transcripts, summaries, tags and action items"
          className="w-full rounded-lg border border-line bg-app py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand"
        />
      </div>

      <div className="mt-3 max-h-[55vh] overflow-y-auto">
        {q.trim().length < 2 && <p className="py-8 text-center text-sm text-muted">Type at least 2 characters.</p>}
        {error && <p className="py-8 text-center text-sm text-red-300">Search failed. Is the backend running?</p>}
        {loading && !results && <p className="py-8 text-center text-sm text-muted">Searching...</p>}
        {empty && !error && <p className="py-8 text-center text-sm text-muted">No results for &ldquo;{results.query}&rdquo;.</p>}

        {results && results.meetings.length > 0 && (
          <div className="mb-2">
            <p className="px-3 py-1 text-xs uppercase tracking-wide text-muted">Meetings</p>
            {results.meetings.map((m) => (
              <button key={m.id} className={row} onClick={() => go(m.id)}>
                <CalendarDays size={15} className="mt-0.5 shrink-0 text-muted" />
                <span className="text-sm text-soft">{m.title}</span>
              </button>
            ))}
          </div>
        )}
        {results && results.lines.length > 0 && (
          <div className="mb-2">
            <p className="px-3 py-1 text-xs uppercase tracking-wide text-muted">Transcript</p>
            {results.lines.map((l) => (
              <button key={l.segment_id} className={row} onClick={() => go(l.meeting_id, l.start_sec)}>
                <TextQuote size={15} className="mt-0.5 shrink-0 text-muted" />
                <span className="min-w-0 text-sm">
                  <span className="line-clamp-2 text-soft">{l.text}</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {l.meeting_title} · {l.speaker} · {formatTime(l.start_sec)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
        {results && results.action_items.length > 0 && (
          <div>
            <p className="px-3 py-1 text-xs uppercase tracking-wide text-muted">Action items</p>
            {results.action_items.map((a, i) => (
              <button key={i} className={row} onClick={() => go(a.meeting_id)}>
                <ListChecks size={15} className="mt-0.5 shrink-0 text-muted" />
                <span className="min-w-0 text-sm">
                  <span className={`block text-soft ${a.done ? "line-through opacity-60" : ""}`}>{a.text}</span>
                  <span className="mt-0.5 block text-xs text-muted">{a.meeting_title}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
