"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Clock, CalendarDays } from "lucide-react";
import { fetchMeetings, formatDate, formatDuration, initials, type Meeting } from "@/lib/api";

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // re-fetch whenever search or sort changes (search is debounced by 300ms)
  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      fetchMeetings({ q: query, sort })
        .then((data) => {
          setMeetings(data);
          setError(null);
        })
        .catch(() => setError("Could not reach the server. Is the backend running?"))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [query, sort]);

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Meetings</h1>
      <p className="mt-1 text-sm text-gray-500">Browse your meetings, transcripts and notes.</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title or participant"
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-violet-400"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      <div className="mt-6 space-y-3">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
        )}

        {loading && !error && meetings.length === 0 && (
          <p className="text-sm text-gray-500">Loading meetings...</p>
        )}

        {!loading && !error && meetings.length === 0 && (
          <div className="rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
            No meetings found.
          </div>
        )}

        {meetings.map((m) => (
          <Link
            key={m.id}
            href={`/meeting/${m.id}`}
            className="block rounded-xl border border-gray-200 bg-white p-5 transition hover:border-violet-300 hover:shadow-sm"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="truncate font-medium text-gray-900">{m.title}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={13} /> {formatDate(m.date)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={13} /> {formatDuration(m.duration_sec)}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 -space-x-2">
                {m.participants.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    title={p.name}
                    className="h-8 w-8 rounded-full border-2 border-white bg-violet-100 text-violet-700 grid place-items-center text-[11px] font-semibold"
                  >
                    {initials(p.name)}
                  </div>
                ))}
                {m.participants.length > 4 && (
                  <div className="h-8 w-8 rounded-full border-2 border-white bg-gray-100 text-gray-600 grid place-items-center text-[11px] font-semibold">
                    +{m.participants.length - 4}
                  </div>
                )}
              </div>
            </div>

            {m.summary && <p className="mt-3 line-clamp-2 text-sm text-gray-600">{m.summary}</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}
