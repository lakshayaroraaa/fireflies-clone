"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, FileText, Mic, Upload, Video } from "lucide-react";
import LiveMeetingModal from "./LiveMeetingModal";
import AddMeetingModal from "./AddMeetingModal";
import { useToast } from "./Toast";

export default function CaptureMenu() {
  const [open, setOpen] = useState(false);
  const [liveOpen, setLiveOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // close the dropdown when clicking anywhere outside it
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const soon = (label: string) => {
    setOpen(false);
    toast(`${label} is coming soon`);
  };

  const items = [
    { label: "Add to live meeting", icon: Video, run: () => { setOpen(false); setLiveOpen(true); } },
    { label: "Add transcript", icon: FileText, run: () => { setOpen(false); setAddOpen(true); } },
    { label: "Schedule new meeting", icon: CalendarDays, run: () => soon("Scheduling") },
    { label: "Upload audio or video", icon: Upload, run: () => soon("Audio transcription") },
    { label: "Start recording", icon: Mic, run: () => soon("Recording") },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium transition hover:bg-brand-hover"
      >
        <Video size={16} />
        Capture
        <ChevronDown size={14} />
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-40 w-60 rounded-xl border border-line bg-raised p-1.5 shadow-2xl">
          {items.map(({ label, icon: Icon, run }) => (
            <button
              key={label}
              onClick={run}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-soft hover:bg-white/5 hover:text-white"
            >
              <Icon size={16} className="text-muted" />
              {label}
            </button>
          ))}
        </div>
      )}

      <LiveMeetingModal open={liveOpen} onClose={() => setLiveOpen(false)} />
      <AddMeetingModal open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}
