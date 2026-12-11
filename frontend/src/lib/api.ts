export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export type Participant = { id: number; name: string; email: string | null };

export type Meeting = {
  id: number;
  title: string;
  date: string;
  duration_sec: number;
  summary: string | null;
  participants: Participant[];
};

export async function fetchMeetings(params: { q?: string; sort?: string }): Promise<Meeting[]> {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.sort) sp.set("sort", params.sort);
  const res = await fetch(`${API_URL}/meetings?${sp.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load meetings");
  return res.json();
}

export function formatDuration(sec: number): string {
  const mins = Math.max(1, Math.round(sec / 60));
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
