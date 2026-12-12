"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, Sparkles } from "lucide-react";
import { askFred, type AskResult } from "@/lib/bonusApi";
import { formatTime } from "@/lib/time";

type Message = { role: "user" | "fred"; text: string; sources?: AskResult["sources"]; error?: boolean };

/**
 * Chat box that answers questions about one meeting (meetingId set) or all meetings.
 * `onSeek` lets a source jump the player when we are already on that meeting's page.
 */
export default function AskChat({
  meetingId,
  placeholder,
  suggestions,
  intro,
  onSeek,
}: {
  meetingId?: number;
  placeholder: string;
  suggestions: string[];
  intro?: React.ReactNode;
  onSeek?: (sec: number) => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  const send = async (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    setText("");
    setMessages((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    try {
      const res = await askFred(q, meetingId);
      setMessages((m) => [...m, { role: "fred", text: res.answer, sources: res.sources }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "fred", text: err instanceof Error ? err.message : "Something went wrong", error: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <>
            {intro}
            <div className="space-y-2 pt-2">
              <p className="text-xs uppercase tracking-wide text-muted">Try asking</p>
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="block w-full rounded-lg border border-line bg-panel px-3 py-2 text-left text-sm text-soft hover:border-brand/60 hover:bg-raised"
                >
                  {s}
                </button>
              ))}
            </div>
          </>
        )}

        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-brand px-3.5 py-2 text-sm text-white">
              {m.text}
            </div>
          ) : (
            <div key={i} className="flex gap-2.5">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-text">
                <Sparkles size={12} />
              </span>
              <div className="min-w-0 flex-1">
                <p className={`whitespace-pre-line text-sm leading-relaxed ${m.error ? "text-red-300" : "text-soft"}`}>{m.text}</p>
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    <p className="text-xs text-muted">Sources</p>
                    {m.sources.map((s) => {
                      const label = `${meetingId ? "" : `${s.meeting_title} · `}${formatTime(s.start_sec)} · ${s.speaker}`;
                      const cls = "block w-full rounded-lg border border-line bg-panel px-2.5 py-1.5 text-left text-xs text-muted hover:border-brand/60";
                      return meetingId && onSeek ? (
                        <button key={s.segment_id} onClick={() => onSeek(s.start_sec)} className={cls}>
                          <span className="text-brand-text">{label}</span>
                          <span className="mt-0.5 line-clamp-2 block text-soft/80">{s.text}</span>
                        </button>
                      ) : (
                        <Link key={s.segment_id} href={`/meeting/${s.meeting_id}?t=${Math.floor(s.start_sec)}`} className={cls}>
                          <span className="text-brand-text">{label}</span>
                          <span className="mt-0.5 line-clamp-2 block text-soft/80">{s.text}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )
        )}

        {busy && (
          <div className="flex items-center gap-2 text-sm text-muted">
            <Sparkles size={14} className="animate-pulse text-brand-text" /> Fred is thinking...
          </div>
        )}
        <div ref={end} />
      </div>

      <div className="p-4 pt-0">
        <div className="flex items-end gap-2 rounded-xl border border-line bg-raised p-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(text);
              }
            }}
            rows={2}
            maxLength={500}
            placeholder={placeholder}
            className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted"
          />
          <button
            onClick={() => send(text)}
            disabled={busy || text.trim().length < 2}
            aria-label="Send"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand text-white hover:bg-brand-hover disabled:opacity-40"
          >
            <ArrowUp size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
