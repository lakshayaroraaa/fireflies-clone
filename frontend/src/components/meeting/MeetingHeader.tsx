"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock, Ellipsis, Link2, Pencil, Share2, Trash2 } from "lucide-react";
import Modal from "@/components/Modal";
import { useToast } from "@/components/Toast";
import { formatDate, formatDuration, initials } from "@/lib/api";
import { deleteMeeting, updateMeeting, type MeetingDetail } from "@/lib/meetingApi";

export default function MeetingHeader({
  meeting,
  onUpdated,
}: {
  meeting: MeetingDetail;
  onUpdated: (m: MeetingDetail) => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [title, setTitle] = useState(meeting.title);
  const [people, setPeople] = useState(meeting.participants.map((p) => p.name).join(", "));
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const copyLink = async () => {
    setMenu(false);
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast("Link copied to clipboard");
    } catch {
      toast("Could not copy the link");
    }
  };

  const openEdit = () => {
    setTitle(meeting.title);
    setPeople(meeting.participants.map((p) => p.name).join(", "));
    setMenu(false);
    setEditing(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      const names = people.split(",").map((n) => n.trim()).filter(Boolean);
      onUpdated(await updateMeeting(meeting.id, { title: title.trim(), participants: names }));
      setEditing(false);
      toast("Meeting updated");
    } catch {
      toast("Could not save changes");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await deleteMeeting(meeting.id);
      toast("Meeting deleted");
      router.push("/");
    } catch {
      toast("Could not delete the meeting");
      setBusy(false);
    }
  };

  const itemCls = "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-soft hover:bg-white/5 hover:text-white";
  const input = "mt-1 w-full rounded-lg border border-line bg-app px-3 py-2.5 text-sm outline-none focus:border-brand";

  return (
    <div>
      <button onClick={() => router.push("/")} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-white">
        <ArrowLeft size={15} /> All meetings
      </button>

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{meeting.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5"><CalendarDays size={14} /> {formatDate(meeting.date)}</span>
            <span className="inline-flex items-center gap-1.5"><Clock size={14} /> {formatDuration(meeting.duration_sec)}</span>
            <div className="flex -space-x-2">
              {meeting.participants.map((p) => (
                <span key={p.id} title={p.name} className="grid h-7 w-7 place-items-center rounded-full border-2 border-app bg-brand-soft text-[10px] font-semibold text-brand-text">
                  {initials(p.name)}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button onClick={copyLink} className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium hover:bg-brand-hover">
            <Share2 size={15} /> Share
          </button>
          <div ref={ref} className="relative">
            <button onClick={() => setMenu((o) => !o)} aria-label="More actions" className="grid h-9 w-9 place-items-center rounded-lg border border-line text-soft hover:bg-raised">
              <Ellipsis size={18} />
            </button>
            {menu && (
              <div className="absolute right-0 top-11 z-30 w-52 rounded-xl border border-line bg-raised p-1.5 shadow-2xl">
                <button className={itemCls} onClick={openEdit}><Pencil size={15} className="text-muted" /> Edit details</button>
                <button className={itemCls} onClick={copyLink}><Link2 size={15} className="text-muted" /> Copy link</button>
                <button className={`${itemCls} hover:!text-red-400`} onClick={() => { setMenu(false); setDeleting(true); }}>
                  <Trash2 size={15} className="text-muted" /> Delete meeting
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)}>
        <form onSubmit={save}>
          <h2 className="text-xl font-semibold">Edit meeting</h2>
          <label className="mt-5 block text-xs text-muted">
            Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className={input} />
          </label>
          <label className="mt-4 block text-xs text-muted">
            Participants (comma separated)
            <input value={people} onChange={(e) => setPeople(e.target.value)} placeholder="Priya Sharma, Rahul Verma" className={input} />
          </label>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(false)} className="rounded-lg px-4 py-2 text-sm text-soft hover:bg-raised">Cancel</button>
            <button type="submit" disabled={busy || !title.trim()} className="rounded-lg bg-brand px-4 py-2 text-sm font-medium hover:bg-brand-hover disabled:opacity-50">
              Save changes
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={deleting} onClose={() => setDeleting(false)}>
        <h2 className="text-xl font-semibold">Delete this meeting?</h2>
        <p className="mt-2 text-sm text-muted">
          &ldquo;{meeting.title}&rdquo; with its transcript, summary and action items will be permanently removed.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={() => setDeleting(false)} className="rounded-lg px-4 py-2 text-sm text-soft hover:bg-raised">Cancel</button>
          <button onClick={confirmDelete} disabled={busy} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium hover:bg-red-500 disabled:opacity-50">
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
