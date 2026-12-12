"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Search } from "lucide-react";
import CaptureMenu from "./CaptureMenu";
import NotificationPanel from "./NotificationPanel";
import GlobalSearch from "./GlobalSearch";
import { useToast } from "./Toast";

export default function Topbar({ title }: { title: string }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [unread, setUnread] = useState(2);
  const ref = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setBellOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  // Ctrl/Cmd + K opens search from any page
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-line px-6">
      <p className="text-[15px] text-soft">{title}</p>

      <div className="flex items-center gap-4">
        <button
          aria-label="Search all meetings"
          title="Search all meetings (Ctrl K)"
          onClick={() => setSearchOpen(true)}
          className="text-muted transition hover:text-white"
        >
          <Search size={19} />
        </button>

        <div className="flex items-center gap-2 text-sm text-soft">
          <span className="grid h-6 w-6 place-items-center rounded bg-emerald-950 text-xs text-ok">3</span>
          Free meetings
        </div>

        <button
          onClick={() => toast("Plans and billing are not part of this demo")}
          className="rounded-lg border border-emerald-800 bg-emerald-950/40 px-4 py-1.5 text-sm font-medium text-ok hover:bg-emerald-950"
        >
          Upgrade
        </button>

        <span className="h-6 w-px bg-line" />

        <div ref={ref} className="relative">
          <button
            aria-label="Notifications"
            onClick={() => setBellOpen((o) => !o)}
            className="relative text-muted transition hover:text-white"
          >
            <Bell size={19} />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-red-500" />}
          </button>
          <NotificationPanel open={bellOpen} onCount={setUnread} />
        </div>

        <CaptureMenu />
      </div>
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
