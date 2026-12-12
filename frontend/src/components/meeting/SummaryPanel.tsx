"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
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
}: {
  meeting: MeetingDetail;
  onSeek: (sec: number) => void;
  onActionItems: (items: ActionItem[]) => void;
  onMeeting: (m: MeetingDetail) => void;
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

      <Section id="actions" title="Action items">
        <ActionItems meetingId={meeting.id} items={meeting.action_items} onChange={onActionItems} />
      </Section>
    </div>
  );
}
