"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { MessageSquare, ScrollText } from "lucide-react";
import AskChat from "@/components/AskChat";
import { useToast } from "@/components/Toast";
import Topbar from "@/components/Topbar";
import Player from "@/components/meeting/Player";
import TranscriptPanel from "@/components/meeting/TranscriptPanel";
import SummaryPanel from "@/components/meeting/SummaryPanel";
import InsightsRail from "@/components/meeting/InsightsRail";
import MeetingHeader from "@/components/meeting/MeetingHeader";
import {
  createAnnotation, deleteAnnotation, fetchMeeting,
  type ActionItem, type AnnotationKind, type MeetingDetail,
} from "@/lib/meetingApi";

// useParams() is only known when a request arrives, so the page body streams in behind a Suspense boundary.
export default function MeetingPage() {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <MeetingView />
    </Suspense>
  );
}

function MeetingView() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);

  const [meeting, setMeeting] = useState<MeetingDetail | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");

  // simulated playback state, shared by the player, transcript and outline
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [speakerFilter, setSpeakerFilter] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<"transcript" | "ask">("transcript");
  const [initialQuery, setInitialQuery] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    if (!Number.isInteger(id)) return setStatus("missing");
    fetchMeeting(id)
      .then((m) => {
        setMeeting(m);
        setStatus("ready");
      })
      .catch((e: Error) => setStatus(e.message === "404" ? "missing" : "error"));
  }, [id]);

  const duration = meeting?.duration_sec ?? 0;

  // Links from global search / Ask Fred look like /meeting/3?t=96&q=roadmap: jump there once loaded.
  useEffect(() => {
    if (status !== "ready") return;
    const params = new URLSearchParams(window.location.search);
    const t = Number(params.get("t"));
    if (params.get("t") && Number.isFinite(t)) setTime(Math.max(0, t));
    setInitialQuery(params.get("q") ?? "");
  }, [status]);

  // advance the clock while playing (4 ticks per second)
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setTime((t) => Math.min(duration, t + 0.25 * speed)), 250);
    return () => clearInterval(timer);
  }, [playing, speed, duration]);

  useEffect(() => {
    if (playing && duration > 0 && time >= duration) setPlaying(false);
  }, [time, duration, playing]);

  const seek = useCallback(
    (sec: number, autoplay = false) => {
      setTime(Math.max(0, Math.min(duration, sec)));
      if (autoplay) setPlaying(true);
    },
    [duration]
  );

  // the transcript line being spoken right now = last one that has started
  const activeId = useMemo(() => {
    if (!meeting) return null;
    let current: number | null = null;
    for (const s of meeting.segments) if (s.start_sec <= time) current = s.id;
    return current;
  }, [meeting, time]);

  const annotate = async (segmentId: number, kind: AnnotationKind, body?: string) => {
    try {
      const created = await createAnnotation(id, { segment_id: segmentId, kind, body });
      setMeeting((m) =>
        m && !m.annotations.some((a) => a.id === created.id)
          ? { ...m, annotations: [...m.annotations, created].sort((a, b) => a.start_sec - b.start_sec) }
          : m
      );
      toast(kind === "highlight" ? "Line highlighted" : kind === "soundbite" ? "Soundbite saved" : "Comment added");
    } catch {
      toast("Could not save that. Please try again.");
    }
  };

  const removeAnnotation = async (annotationId: number) => {
    try {
      await deleteAnnotation(annotationId);
      setMeeting((m) => (m ? { ...m, annotations: m.annotations.filter((a) => a.id !== annotationId) } : m));
    } catch {
      toast("Could not remove that. Please try again.");
    }
  };

  const setActionItems = (items: ActionItem[]) =>
    setMeeting((m) => (m ? { ...m, action_items: items } : m));

  if (status !== "ready" || !meeting) {
    return (
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Meetings" />
        <div className="grid flex-1 place-items-center p-6 text-center">
          {status === "loading" && <p className="text-sm text-muted">Loading meeting...</p>}
          {status === "missing" && (
            <div>
              <p className="text-lg font-medium">Meeting not found</p>
              <p className="mt-1 text-sm text-muted">It may have been deleted.</p>
              <Link href="/meetings" className="mt-4 inline-block rounded-lg bg-brand px-4 py-2 text-sm font-medium hover:bg-brand-hover">
                Back to meetings
              </Link>
            </div>
          )}
          {status === "error" && <p className="text-sm text-red-300">Could not reach the server. Is the backend running?</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <Topbar title="Meetings" />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto xl:flex-row xl:overflow-hidden">
        <InsightsRail segments={meeting.segments} speakerFilter={speakerFilter} onSpeaker={setSpeakerFilter} />

        <main className="min-w-0 flex-1 space-y-6 p-6 xl:overflow-y-auto">
          <MeetingHeader meeting={meeting} onUpdated={setMeeting} />
          <Player
            duration={duration}
            time={time}
            playing={playing}
            speed={speed}
            topics={meeting.topics}
            onTogglePlay={() => setPlaying((p) => !p)}
            onSeek={(s) => seek(s)}
            onSpeed={setSpeed}
          />
          <SummaryPanel meeting={meeting} onSeek={(s) => seek(s, true)} onActionItems={setActionItems} onMeeting={setMeeting} onRemoveAnnotation={removeAnnotation} />
        </main>

        <aside className="flex h-[600px] shrink-0 flex-col border-t border-line xl:h-auto xl:w-[420px] xl:border-l xl:border-t-0">
          <div className="flex shrink-0 border-b border-line px-2">
            {([
              ["transcript", "Transcript", ScrollText],
              ["ask", "Ask Fred", MessageSquare],
            ] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setRightTab(key)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm transition ${
                  rightTab === key ? "border-brand text-white" : "border-transparent text-muted hover:text-soft"
                }`}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>

          <div className={`min-h-0 flex-1 flex-col ${rightTab === "transcript" ? "flex" : "hidden"}`}>
            <TranscriptPanel
              segments={meeting.segments}
              activeId={activeId}
              playing={playing}
              speakerFilter={speakerFilter}
              onClearSpeaker={() => setSpeakerFilter(null)}
              onSeek={(s) => seek(s, true)}
              annotations={meeting.annotations}
              initialQuery={initialQuery}
              onAnnotate={annotate}
              onRemoveAnnotation={removeAnnotation}
            />
          </div>
          <div className={`min-h-0 flex-1 flex-col ${rightTab === "ask" ? "flex" : "hidden"}`}>
            <AskChat
              meetingId={meeting.id}
              placeholder="Ask about this meeting..."
              suggestions={["Summarise this meeting", "What are the action items?", "What was decided?", "Who said what about the timeline?"]}
              onSeek={(s) => seek(s, true)}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
