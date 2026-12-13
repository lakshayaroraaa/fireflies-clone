export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export type Participant = { id: number; name: string; email: string | null };

export type Tag = { id: number; name: string };

export type Meeting = {
  id: number;
  title: string;
  date: string;
  duration_sec: number;
  summary: string | null;
  participants: Participant[];
  tags: Tag[];
};

export type MeetingQuery = {
  q?: string;
  sort?: string;
  participant?: string;
  tag?: string;
  date_from?: string;
  date_to?: string;
};

export async function fetchMeetings(params: MeetingQuery): Promise<Meeting[]> {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) sp.set(key, value);
  });
  const res = await fetch(`${API_URL}/meetings?${sp.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load meetings");
  return res.json();
}

export function formatDuration(sec: number): string {
  if (sec <= 0) return "No recording"; // meetings created from the form have no transcript yet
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
