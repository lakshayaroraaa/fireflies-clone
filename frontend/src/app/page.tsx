"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CalendarDays, CheckCircle2, Circle, Clock, FileText, ListChecks, Video } from "lucide-react";
import Topbar from "@/components/Topbar";
import AddMeetingModal from "@/components/AddMeetingModal";
import { useToast } from "@/components/Toast";
import { fetchMeetings, formatDate, formatDuration, type Meeting } from "@/lib/api";
import { fetchActionItems, type OpenActionItem } from "@/lib/bonusApi";
import { updateActionItem } from "@/lib/meetingApi";
import { formatDay, isOverdue } from "@/lib/time";

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function HomePage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [tasks, setTasks] = useState<OpenActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hello, setHello] = useState("Welcome back"); // the clock is read in an effect, not while rendering
  const [addOpen, setAddOpen] = useState(false);
  const { toast } = useToast();

  const load = () =>
    Promise.all([fetchMeetings({ sort: "newest" }), fetchActionItems(false)])
      .then(([m, t]) => {
        setMeetings(m);
        setTasks(t);
        setError(null);
      })
      .catch(() => setError("Could not reach the server. Is the backend running?"))
      .finally(() => setLoading(false));

  useEffect(() => {
    setHello(greeting());
    load();
  }, []);

  const complete = async (item: OpenActionItem) => {
    setTasks((list) => list.filter((t) => t.id !== item.id)); // optimistic: it leaves the list straight away
    try {
      await updateActionItem(item.id, { done: true });
      toast("Marked as done");
    } catch {
      setTasks((list) => [item, ...list]);
      toast("Could not update the action item");
    }
  };

  const totalHours = meetings.reduce((sum, m) => sum + m.duration_sec, 0) / 3600;
  const overdue = tasks.filter((t) => t.due_date && isOverdue(t.due_date)).length;

  const stats = [
    { label: "Meetings", value: String(meetings.length), icon: Video },
    { label: "Hours recorded", value: totalHours.toFixed(1), icon: Clock },
    { label: "Open action items", value: String(tasks.length), icon: ListChecks },
    { label: "Overdue", value: String(overdue), icon: AlertCircle, warn: overdue > 0 },
  ];

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <Topbar title="Home" />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold">{hello}, Lakshay</h1>
              <p className="mt-1 text-sm text-muted">Here&apos;s what&apos;s happening across your meetings.</p>
            </div>
            <button
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover"
            >
              <FileText size={15} /> Add a meeting
            </button>
          </div>

          {error && (
            <div className="mt-6 rounded-lg border border-red-900 bg-red-950/40 p-4 text-sm text-red-300">{error}</div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map(({ label, value, icon: Icon, warn }) => (
              <div key={label} className="rounded-xl border border-line bg-panel p-4">
                <div className="flex items-center justify-between text-muted">
                  <span className="text-xs uppercase tracking-wide">{label}</span>
                  <Icon size={15} />
                </div>
                <p className={`mt-2 text-2xl font-semibold ${warn ? "text-red-400" : ""}`}>{loading ? "–" : value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <section className="lg:col-span-3">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-medium">Recent meetings</h2>
                <Link href="/meetings" className="text-sm text-brand-text hover:underline">View all</Link>
              </div>
              <div className="space-y-2">
                {loading && !error && <p className="text-sm text-muted">Loading...</p>}
                {!loading && !error && meetings.length === 0 && (
                  <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
                    No meetings yet. Add one to get started.
                  </p>
                )}
                {meetings.slice(0, 5).map((m) => (
                  <Link
                    key={m.id}
                    href={`/meeting/${m.id}`}
                    className="flex items-center gap-3 rounded-xl border border-line bg-panel p-3 transition hover:border-brand/60 hover:bg-raised"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-raised text-sm font-semibold text-brand-text">
                      {m.title[0]?.toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{m.title}</span>
                      <span className="mt-0.5 flex items-center gap-3 text-xs text-muted">
                        <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> {formatDate(m.date)}</span>
                        <span className="inline-flex items-center gap-1"><Clock size={12} /> {formatDuration(m.duration_sec)}</span>
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="lg:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-medium">Your action items</h2>
                <span className="text-xs text-muted">{tasks.length} open</span>
              </div>
              <div className="space-y-2">
                {!loading && !error && tasks.length === 0 && (
                  <p className="flex items-center gap-2 rounded-xl border border-dashed border-line p-6 text-sm text-muted">
                    <CheckCircle2 size={16} className="text-ok" /> You&apos;re all caught up.
                  </p>
                )}
                {tasks.slice(0, 8).map((t) => (
                  <div key={t.id} className="flex items-start gap-2.5 rounded-xl border border-line bg-panel p-3">
                    <button
                      onClick={() => complete(t)}
                      aria-label={`Mark "${t.text}" as done`}
                      className="mt-0.5 text-muted hover:text-ok"
                    >
                      <Circle size={17} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">{t.text}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                        {t.assignee && <span>{t.assignee}</span>}
                        {t.due_date && (
                          <span className={isOverdue(t.due_date) ? "text-red-400" : ""}>Due {formatDay(t.due_date)}</span>
                        )}
                        <Link href={`/meeting/${t.meeting_id}`} className="truncate hover:text-brand-text hover:underline">
                          {t.meeting_title}
                        </Link>
                      </p>
                    </div>
                  </div>
                ))}
                {tasks.length > 8 && <p className="text-xs text-muted">+ {tasks.length - 8} more in your meetings</p>}
              </div>
            </section>
          </div>
        </div>
      </div>

      <AddMeetingModal open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}
