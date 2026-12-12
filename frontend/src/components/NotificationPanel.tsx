"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Mail, Video, X } from "lucide-react";
import {
  clearNotifications, deleteNotification, fetchNotifications, markNotification,
  notificationTime, type Notice,
} from "@/lib/notificationsApi";

const TABS = ["All", "Updates", "Auto-Fill", "Status"] as const;
type Tab = (typeof TABS)[number];
const ICONS: Record<string, typeof Mail> = { mail: Mail, video: Video, calendar: CalendarDays };

export default function NotificationPanel({ open, onCount }: { open: boolean; onCount: (unread: number) => void }) {
  const [items, setItems] = useState<Notice[]>([]);
  const [tab, setTab] = useState<Tab>("All");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [failed, setFailed] = useState(false);

  const apply = useCallback(
    (next: Notice[]) => {
      setItems(next);
      onCount(next.filter((n) => n.unread).length);
    },
    [onCount]
  );

  // load on first render and every time the panel is opened, so new meetings show up
  useEffect(() => {
    fetchNotifications()
      .then((data) => {
        apply(data);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [open, apply]);

  const dismiss = (id: number) => {
    apply(items.filter((n) => n.id !== id));
    deleteNotification(id).catch(() => {});
  };
  const read = (id: number) => {
    apply(items.map((n) => (n.id === id ? { ...n, unread: false } : n)));
    markNotification(id, false).catch(() => {});
  };
  const clearAll = () => {
    apply([]);
    clearNotifications().catch(() => {});
  };

  const shown = items.filter((n) => (tab === "All" || n.tab === tab) && (!unreadOnly || n.unread));

  return (
    <div
      className={`absolute right-0 top-12 z-40 w-[420px] max-w-[92vw] rounded-xl border border-line bg-panel p-3 shadow-2xl ${
        open ? "" : "hidden"
      }`}
    >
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
        <button onClick={clearAll} className="hover:text-white">
          Clear all
        </button>
      </div>

      <div className="mt-2 max-h-[420px] overflow-y-auto">
        {shown.map((n) => {
          const Icon = ICONS[n.icon] ?? Mail;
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
                    {notificationTime(n.created_at)}
                    <button aria-label="Dismiss" onClick={() => dismiss(n.id)} className="hover:text-white">
                      <X size={14} />
                    </button>
                  </div>
                </div>
                <p className="mt-0.5 text-sm text-muted">{n.body}</p>
                {n.action && (
                  <button
                    onClick={() => read(n.id)}
                    className="mt-2 rounded-md bg-brand px-3 py-1.5 text-sm font-medium hover:bg-brand-hover"
                  >
                    {n.action}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {shown.length === 0 && (
          <p className="py-8 text-center text-sm text-muted">
            {failed ? "Could not load notifications." : "You're all caught up"}
          </p>
        )}
      </div>
    </div>
  );
}
