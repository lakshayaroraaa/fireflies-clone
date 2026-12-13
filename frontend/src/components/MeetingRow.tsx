import Link from "next/link";
import { CalendarDays, Clock, Trash2 } from "lucide-react";
import { formatDate, formatDuration, initials, type Meeting } from "@/lib/api";

export default function MeetingRow({
  meeting: m,
  onTag,
  onDelete,
}: {
  meeting: Meeting;
  onTag?: (tag: string) => void;
  onDelete?: (m: Meeting) => void;
}) {
  return (
    <Link
      href={`/meeting/${m.id}`}
      className="group relative block rounded-xl border border-line bg-panel p-4 transition hover:border-brand/60 hover:bg-raised"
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
          {m.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {m.tags.map((t) => (
                <button
                  key={t.id}
                  onClick={(e) => {
                    e.preventDefault(); // the whole card is a link; the chip filters instead of opening
                    onTag?.(t.name);
                  }}
                  className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs text-brand-text hover:bg-brand/30"
                >
                  #{t.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {onDelete && (
          <button
            aria-label="Delete meeting"
            title="Delete meeting"
            onClick={(e) => {
              e.preventDefault(); // the card is a link; this button only asks to delete
              onDelete(m);
            }}
            className="absolute bottom-3 right-3 rounded-md p-1.5 text-muted opacity-0 transition hover:bg-line hover:text-red-400 focus:opacity-100 group-hover:opacity-100"
          >
            <Trash2 size={15} />
          </button>
        )}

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
