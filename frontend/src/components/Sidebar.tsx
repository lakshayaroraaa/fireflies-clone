"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Video, CheckSquare, Plug, Settings } from "lucide-react";

const NAV = [
  { href: "/", label: "Meetings", icon: Video, enabled: true },
  { href: "#", label: "Action items", icon: CheckSquare, enabled: false },
  { href: "#", label: "Integrations", icon: Plug, enabled: false },
  { href: "#", label: "Settings", icon: Settings, enabled: false },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-gray-200 bg-white">
      <div className="flex items-center gap-2 px-5 h-16 border-b border-gray-100">
        <div className="h-7 w-7 rounded-lg bg-violet-600 text-white grid place-items-center text-sm font-bold">
          F
        </div>
        <span className="font-semibold text-lg tracking-tight">Fireflies Clone</span>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {NAV.map(({ href, label, icon: Icon, enabled }) => {
          const active = enabled && (href === "/" ? pathname === "/" || pathname.startsWith("/meeting") : pathname === href);
          return (
            <Link
              key={label}
              href={href}
              onClick={(e) => !enabled && e.preventDefault()}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-violet-50 text-violet-700"
                  : enabled
                  ? "text-gray-600 hover:bg-gray-100"
                  : "text-gray-400 cursor-not-allowed"
              }`}
            >
              <Icon size={18} />
              <span className="flex-1">{label}</span>
              {!enabled && (
                <span className="text-[10px] rounded bg-gray-100 px-1.5 py-0.5 text-gray-500">
                  Soon
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 text-xs text-gray-400 border-t border-gray-100">
        Demo build - no real recording
      </div>
    </aside>
  );
}
