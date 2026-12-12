"use client";

import { Hash, FolderOpen, Bot, Upload, Search, Plus } from "lucide-react";
import { useToast } from "./Toast";

export type Channel = "mine" | "all";

export default function Sidebar({
  channel,
  onChannel,
}: {
  channel: Channel;
  onChannel: (c: Channel) => void;
}) {
  const { toast } = useToast();

  const row = (active: boolean) =>
    `flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] transition ${
      active ? "bg-brand-soft text-white" : "text-soft hover:bg-raised"
    }`;

  return (
    <aside className="hidden w-[270px] shrink-0 flex-col border-r border-line bg-app lg:flex">
      <div className="p-4">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            placeholder="Search channels"
            className="w-full rounded-lg border border-line bg-transparent py-2 pl-9 pr-3 text-sm outline-none placeholder:text-muted focus:border-brand"
          />
        </div>
      </div>

      <div className="space-y-1 border-b border-line px-3 pb-4">
        <button className={row(channel === "mine")} onClick={() => onChannel("mine")}>
          <Hash size={17} className="text-muted" /> My Meetings
        </button>
        <button className={row(channel === "all")} onClick={() => onChannel("all")}>
          <FolderOpen size={17} className="text-muted" /> All Meetings
        </button>
        <button className={row(false)} onClick={() => toast("Voice Agent Meetings are coming soon")}>
          <Bot size={17} className="text-muted" /> Voice Agent Meetings
        </button>
        <button className={row(false)} onClick={() => toast("Uploads are coming soon")}>
          <Upload size={17} className="text-muted" /> Uploads
          <span className="rounded bg-emerald-950 px-1.5 py-0.5 text-[10px] font-semibold text-ok">NEW</span>
        </button>
      </div>

      <div className="px-6 py-5 text-soft">All channels</div>
      <div className="flex flex-col items-center px-6 text-center text-soft">
        <Hash size={26} className="text-pink-400" />
        <p className="mt-3 text-[15px] leading-snug">Create channels to organize your conversations</p>
        <button
          onClick={() => toast("Channels are coming soon")}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm hover:bg-raised"
        >
          <Plus size={15} /> Channel
        </button>
      </div>
    </aside>
  );
}
