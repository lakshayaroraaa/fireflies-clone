import Link from "next/link";
import { CalendarDays, Clock } from "lucide-react";
import { formatDate, formatDuration, initials, type Meeting } from "@/lib/api";

export default function MeetingRow({ meeting: m }: { meeting: Meeting }) {
  return (
    <Link
      href={`/meeting/${m.id}`}
      className="block rounded-xl border border-line bg-panel p-4 transition hover:border-brand/60 hover:bg-raised"
    >
      <div className="flex items-start gap-4">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-raised text-sm font-semibold text-brand-text">
          {m.title[0]?.toUpperCase()}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="truncate font-medium text-white">{m.title}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <CalendarDays size={13} /> {formatDate(m.date)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock size={13} /> {formatDuration(m.duration_sec)}
            </span>
          </div>
          {m.summary && <p className="mt-2 line-clamp-2 text-sm text-soft/80">{m.summary}</p>}
        </div>

        <div className="flex shrink-0 -space-x-2">
          {m.participants.slice(0, 4).map((p) => (
            <div
              key={p.id}
              title={p.name}
              className="grid h-8 w-8 place-items-center rounded-full border-2 border-panel bg-brand-soft text-[11px] font-semibold text-brand-text"
            >
              {initials(p.name)}
            </div>
          ))}
          {m.participants.length > 4 && (
            <div className="grid h-8 w-8 place-items-center rounded-full border-2 border-panel bg-raised text-[11px] font-semibold text-soft">
              +{m.participants.length - 4}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
