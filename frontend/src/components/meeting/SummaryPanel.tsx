"use client";

import { useState } from "react";
import { MessageSquare, RefreshCw, Scissors, Star, Trash2 } from "lucide-react";
import { useToast } from "@/components/Toast";
import { formatTime } from "@/lib/time";
import { regenerateSummary } from "@/lib/ingestApi";
import type { ActionItem, MeetingDetail } from "@/lib/meetingApi";
import ActionItems from "./ActionItems";

function Section({ id, title, action, children }: { id: string; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function SummaryPanel({
  meeting,
  onSeek,
  onActionItems,
  onMeeting,
  onRemoveAnnotation,
}: {
  meeting: MeetingDetail;
  onSeek: (sec: number) => void;
  onActionItems: (items: ActionItem[]) => void;
  onMeeting: (m: MeetingDetail) => void;
  onRemoveAnnotation: (id: number) => void;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  const regenerate = async () => {
    setBusy(true);
    try {
      onMeeting(await regenerateSummary(meeting.id));
      toast("Notes regenerated");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not regenerate the notes");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <Section
        id="overview"
        title="Overview"
        action={
          <button
            onClick={regenerate}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-xs text-soft hover:bg-raised disabled:opacity-60"
          >
            <RefreshCw size={12} className={busy ? "animate-spin" : ""} /> {busy ? "Regenerating" : "Regenerate"}
          </button>
        }
      >
        <p className="rounded-xl border border-line bg-panel p-4 text-sm leading-relaxed text-soft">
          {meeting.summary || "No summary yet."}
        </p>
      </Section>

      <Section id="outline" title="Outline">
        <ol className="space-y-1.5">
          {meeting.topics.map((t) => (
            <li key={t.id}>
              <button
                onClick={() => onSeek(t.start_sec)}
                className="flex w-full items-center gap-3 rounded-lg border border-line bg-panel px-3 py-2.5 text-left text-sm hover:border-brand/60"
              >
                <span className="w-12 shrink-0 tabular-nums text-brand-text">{formatTime(t.start_sec)}</span>
                <span className="text-soft">{t.title}</span>
              </button>
            </li>
          ))}
          {meeting.topics.length === 0 && <li className="text-sm text-muted">No topics detected.</li>}
        </ol>
      </Section>

      <Section id="highlights" title="Highlights and soundbites">
        <ul className="space-y-1.5">
          {meeting.annotations.map((a) => {
            const line = meeting.segments.find((s) => s.id === a.segment_id);
            const Icon = a.kind === "highlight" ? Star : a.kind === "soundbite" ? Scissors : MessageSquare;
            const color = a.kind === "highlight" ? "text-amber-400" : a.kind === "soundbite" ? "text-brand-text" : "text-sky-300";
            return (
              <li key={a.id} className="group flex items-start gap-3 rounded-lg border border-line bg-panel px-3 py-2.5">
                <Icon size={15} className={`mt-0.5 shrink-0 ${color}`} />
                <button onClick={() => onSeek(a.start_sec)} className="min-w-0 flex-1 text-left text-sm">
                  <span className="mr-2 tabular-nums text-brand-text">{formatTime(a.start_sec)}</span>
                  <span className="text-xs capitalize text-muted">{a.kind}{a.kind === "soundbite" ? ` · ${Math.round(a.end_sec - a.start_sec)}s clip` : ""}</span>
                  {line && <span className="mt-0.5 line-clamp-2 block text-soft">&ldquo;{line.text}&rdquo;</span>}
                  {a.body && <span className="mt-1 block text-xs text-sky-200">{a.author}: {a.body}</span>}
                </button>
                <button aria-label="Remove" onClick={() => onRemoveAnnotation(a.id)} className="text-muted opacity-0 hover:text-red-400 group-hover:opacity-100 focus:opacity-100">
                  <Trash2 size={14} />
                </button>
              </li>
            );
          })}
          {meeting.annotations.length === 0 && (
            <li className="text-sm text-muted">Hover a transcript line to highlight it, comment on it, or save it as a soundbite.</li>
          )}
        </ul>
      </Section>

      <Section id="actions" title="Action items">
        <ActionItems
          meetingId={meeting.id}
          items={meeting.action_items}
          people={meeting.participants.map((p) => p.name)}
          onChange={onActionItems}
        />
      </Section>
    </div>
  );
}
