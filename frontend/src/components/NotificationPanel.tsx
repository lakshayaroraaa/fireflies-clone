"use client";

import { useState } from "react";
import { Mail, Video, CalendarDays, X } from "lucide-react";

type Tab = "All" | "Updates" | "Auto-Fill" | "Status";
type Notice = {
  id: number;
  tab: Exclude<Tab, "All">;
  icon: "mail" | "video" | "calendar";
  title: string;
  body: string;
  time: string;
  action?: string;
  unread: boolean;
};

// Placeholder data. A later step moves these into a backend table.
const SEED: Notice[] = [
  { id: 1, tab: "Updates", icon: "mail", title: "New in Email Assistant", body: "Rules, custom labels, and suspicious email flagging.", time: "03:56 PM", action: "Try now", unread: true },
  { id: 2, tab: "Updates", icon: "video", title: "Meet FredBots: live webinar Dec 10", body: "Give Fred a job he can keep doing. See one built live at 4 PM UTC.", time: "03:56 PM", action: "Save Your Spot", unread: true },
  { id: 3, tab: "Status", icon: "calendar", title: "Transcript ready", body: "Q4 Product Roadmap Planning has been processed.", time: "02:10 PM", unread: false },
];

const TABS: Tab[] = ["All", "Updates", "Auto-Fill", "Status"];
const ICONS = { mail: Mail, video: Video, calendar: CalendarDays };

export default function NotificationPanel({ open, onCount }: { open: boolean; onCount: (unread: number) => void }) {
  const [items, setItems] = useState<Notice[]>(SEED);
  const [tab, setTab] = useState<Tab>("All");
  const [unreadOnly, setUnreadOnly] = useState(false);

  const update = (next: Notice[]) => {
    setItems(next);
    onCount(next.filter((n) => n.unread).length);
  };

  const shown = items.filter((n) => (tab === "All" || n.tab === tab) && (!unreadOnly || n.unread));

  return (
    <div className={`absolute right-0 top-12 z-40 w-[420px] max-w-[92vw] rounded-xl border border-line bg-panel p-3 shadow-2xl ${open ? "" : "hidden"}`}>
      <div className="flex items-center gap-2">
        <div className="flex gap-1 rounded-lg bg-app p-1">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-md px-3 py-1.5 text-sm transition ${
                tab === t ? "bg-raised text-white" : "text-muted hover:text-white"
              }`}
            >
              {t}
              {t === "Status" && (
                <span className="ml-1.5 rounded bg-emerald-900/50 px-1 text-[10px] font-semibold text-ok">NEW</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between px-1 text-sm text-muted">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="accent-violet-500"
          />
          Unread
        </label>
        <button onClick={() => update([])} className="hover:text-white">
          Clear all
        </button>
      </div>

      <div className="mt-2 max-h-[420px] overflow-y-auto">
        {shown.map((n) => {
          const Icon = ICONS[n.icon];
          return (
            <div key={n.id} className="flex gap-3 rounded-lg p-3 hover:bg-raised/60">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-text">
                <Icon size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium">
                    {n.unread && <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-brand-text" />}
                    {n.title}
                  </p>
                  <div className="flex shrink-0 items-center gap-2 text-xs text-muted">
                    {n.time}
                    <button
                      aria-label="Dismiss"
                      onClick={() => update(items.filter((x) => x.id !== n.id))}
                      className="hover:text-white"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
                <p className="mt-0.5 text-sm text-muted">{n.body}</p>
                {n.action && (
                  <button
                    onClick={() => update(items.map((x) => (x.id === n.id ? { ...x, unread: false } : x)))}
                    className="mt-2 rounded-md bg-brand px-3 py-1.5 text-sm font-medium hover:bg-brand-hover"
                  >
                    {n.action}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {shown.length === 0 && <p className="py-8 text-center text-sm text-muted">You&apos;re all caught up</p>}
      </div>
    </div>
  );
}
