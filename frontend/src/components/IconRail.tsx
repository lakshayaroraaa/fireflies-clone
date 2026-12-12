"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, Video, Bot, CalendarDays, Sparkles, BarChart3, Zap,
  UserPlus, Download, Layers, Settings, Smile, type LucideIcon,
} from "lucide-react";
import { useToast } from "./Toast";

type Item = { label: string; icon: LucideIcon; href?: string };

const TOP: Item[] = [
  { label: "Home", icon: Home },
  { label: "Meetings", icon: Video, href: "/" },
  { label: "Fred Bots", icon: Bot },
  { label: "Scheduler", icon: CalendarDays },
  { label: "AI Apps", icon: Sparkles },
];
const MIDDLE: Item[] = [
  { label: "Analytics", icon: BarChart3 },
  { label: "Automations", icon: Bot },
];
const BOTTOM: Item[] = [
  { label: "Invite teammates", icon: UserPlus },
  { label: "Download apps", icon: Download },
  { label: "Integrations", icon: Layers },
  { label: "Settings", icon: Settings },
  { label: "Feedback", icon: Smile },
];

function RailButton({ item, active }: { item: Item; active?: boolean }) {
  const { toast } = useToast();
  const Icon = item.icon;
  const cls = `relative grid h-10 w-10 place-items-center rounded-lg transition ${
    active ? "bg-raised text-white" : "text-muted hover:bg-raised hover:text-white"
  }`;

  if (item.href) {
    return (
      <Link href={item.href} title={item.label} className={cls}>
        <Icon size={19} />
      </Link>
    );
  }
  return (
    <button title={item.label} className={cls} onClick={() => toast(`${item.label} is coming soon`)}>
      <Icon size={19} />
    </button>
  );
}

export default function IconRail() {
  const pathname = usePathname();
  const meetingsActive = pathname === "/" || pathname.startsWith("/meeting");

  return (
    <nav className="hidden w-[60px] shrink-0 flex-col items-center border-r border-line bg-app py-4 md:flex">
      <div className="mb-5 grid h-8 w-8 place-items-center rounded-md bg-emerald-600 text-sm font-semibold">L</div>

      <div className="flex flex-col gap-1.5">
        {TOP.map((i) => (
          <RailButton key={i.label} item={i} active={i.label === "Meetings" && meetingsActive} />
        ))}
      </div>

      <div className="my-3 h-px w-7 bg-line" />
      <div className="flex flex-col gap-1.5">
        {MIDDLE.map((i) => (
          <RailButton key={i.label} item={i} />
        ))}
      </div>

      <div className="my-3 h-px w-7 bg-line" />
      <div className="relative">
        <RailButton item={{ label: "Updates", icon: Zap }} />
        <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-ok" />
      </div>

      <div className="mt-auto flex flex-col gap-1.5">
        {BOTTOM.map((i) => (
          <RailButton key={i.label} item={i} />
        ))}
      </div>
    </nav>
  );
}
