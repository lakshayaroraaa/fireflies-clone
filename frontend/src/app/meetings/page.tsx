"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import Sidebar, { type Channel } from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import AskFredPanel from "@/components/AskFredPanel";
import MeetingRow from "@/components/MeetingRow";
import MeetingFilters, { EMPTY_FILTERS, type Filters } from "@/components/MeetingFilters";
import { fetchMeetings, type Meeting } from "@/lib/api";
import { deleteMeeting } from "@/lib/meetingApi";
import Modal from "@/components/Modal";
import { useToast } from "@/components/Toast";
import { fetchTags, type TagCount } from "@/lib/bonusApi";

type Tab = "hosted" | "shared";

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [channel, setChannel] = useState<Channel>("mine");
  const [tab, setTab] = useState<Tab>("hosted");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [allTags, setAllTags] = useState<TagCount[]>([]);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [toDelete, setToDelete] = useState<Meeting | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // /meetings?tag=Roadmap (from a tag chip on a meeting page) pre-selects that tag
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("tag");
    if (fromUrl) setTag(fromUrl);
    fetchTags().then(setAllTags).catch(() => {});
  }, []);

  // Re-fetch when search or filters change. Typing is debounced by 300ms.
  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      fetchMeetings({ q: query, tag, ...filters })
        .then((data) => {
          setMeetings(data);
          setError(null);
        })
        .catch(() => setError("Could not reach the server. Is the backend running?"))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [query, filters, tag]);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteMeeting(toDelete.id);
      setMeetings((list) => list.filter((m) => m.id !== toDelete.id));
      fetchTags().then(setAllTags).catch(() => {}); // a tag may no longer be used by any meeting
      toast("Meeting deleted");
      setToDelete(null);
    } catch {
      toast("Could not delete the meeting");
    } finally {
      setDeleting(false);
    }
  };

  // All seeded meetings belong to the default user, so "Shared with me" is empty.
  const visible = tab === "hosted" ? meetings : [];
  const channelLabel = channel === "mine" ? "My Meetings" : "All Meetings";

  const tabCls = (active: boolean) =>
    `px-4 py-2 text-sm transition ${active ? "bg-raised text-white" : "text-soft hover:bg-raised/60"}`;

  return (
    <>
      <Sidebar channel={channel} onChannel={setChannel} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Meetings" />

        <div className="flex min-h-0 flex-1">
          <section className="flex min-w-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-3 border-b border-line px-6 py-4">
              {channel === "mine" && (
                <div className="flex divide-x divide-line overflow-hidden rounded-lg border border-line">
                  <button className={tabCls(tab === "hosted")} onClick={() => setTab("hosted")}>
                    Hosted by me
                  </button>
                  <button className={tabCls(tab === "shared")} onClick={() => setTab("shared")}>
                    Shared with me
                  </button>
                </div>
              )}
              <MeetingFilters value={filters} onChange={setFilters} />
              {(
                <div className="relative ml-auto w-full max-w-xs">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search title or participant"
                    className="w-full rounded-lg border border-line bg-panel py-2 pl-9 pr-3 text-sm outline-none focus:border-brand"
                  />
                </div>
              )}
            </div>

            {allTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-b border-line px-6 py-3">
                <span className="text-xs uppercase tracking-wide text-muted">Topics</span>
                {allTags.map((t) => (
                  <button
                    key={t.name}
                    onClick={() => setTag(tag.toLowerCase() === t.name.toLowerCase() ? "" : t.name)}
                    className={`rounded-full px-3 py-1 text-xs transition ${
                      tag.toLowerCase() === t.name.toLowerCase()
                        ? "bg-brand text-white"
                        : "bg-raised text-soft hover:bg-brand-soft hover:text-brand-text"
                    }`}
                  >
                    #{t.name} <span className="opacity-60">{t.count}</span>
                  </button>
                ))}
                {tag && (
                  <button onClick={() => setTag("")} className="inline-flex items-center gap-1 text-xs text-brand-text hover:underline">
                    <X size={12} /> Clear
                  </button>
                )}
              </div>
            )}

            <div className="flex-1 space-y-3 overflow-y-auto p-6">
              {error && (
                <div className="rounded-lg border border-red-900 bg-red-950/40 p-4 text-sm text-red-300">{error}</div>
              )}
              {loading && !error && visible.length === 0 && <p className="text-sm text-muted">Loading meetings...</p>}
              {!loading && !error && visible.length === 0 && <EmptyState searching={!!query || !!tag || tab === "shared"} />}
              {!error && visible.map((m) => <MeetingRow key={m.id} meeting={m} onTag={setTag} onDelete={setToDelete} />)}
            </div>
          </section>

          <AskFredPanel channelLabel={channelLabel} />
        </div>
      </div>

      <Modal open={!!toDelete} onClose={() => setToDelete(null)}>
        <h2 className="text-xl font-semibold">Delete this meeting?</h2>
        <p className="mt-2 text-sm text-muted">
          &ldquo;{toDelete?.title}&rdquo; with its transcript, summary and action items will be permanently removed.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={() => setToDelete(null)} className="rounded-lg px-4 py-2 text-sm text-soft hover:bg-raised">Cancel</button>
          <button onClick={confirmDelete} disabled={deleting} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50">
            Delete
          </button>
        </div>
      </Modal>
    </>
  );
}

function EmptyState({ searching }: { searching: boolean }) {
  return (
    <div className="mx-auto mt-16 flex max-w-md flex-col items-center text-center">
      <div className="w-full space-y-3 opacity-60">
        {["K", "A", "R"].map((l, i) => (
          <div key={l} className="mx-auto flex items-center gap-3 rounded-xl border border-line bg-panel p-3" style={{ width: `${88 - i * 6}%` }}>
            <span className="grid h-6 w-6 place-items-center rounded bg-raised text-[11px] text-soft">{l}</span>
            <span className="h-2 w-24 rounded bg-raised" />
          </div>
        ))}
      </div>
      <h2 className="mt-8 text-lg font-medium">
        {searching ? "No meetings found" : "Looks like you haven't recorded a meeting yet"}
      </h2>
      <p className="mt-2 text-sm text-muted">
        {searching
          ? "Try a different search, tab or filter."
          : "Once you record your first meeting with Fireflies, it'll show up right here."}
      </p>
    </div>
  );
}
