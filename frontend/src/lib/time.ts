/** 75 -> "1:15", 3725 -> "1:02:05" */
export function formatTime(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(sec).padStart(2, "0")}`;
}

const SPEAKER_COLORS = [
  "text-violet-300", "text-emerald-300", "text-sky-300",
  "text-amber-300", "text-pink-300", "text-teal-300",
];

/** Same speaker name always gets the same colour. */
export function speakerColor(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return SPEAKER_COLORS[Math.abs(hash) % SPEAKER_COLORS.length];
}

/** Local calendar day as "YYYY-MM-DD". */
export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "2026-12-18T17:00:00" -> "18 Dec". Only the calendar day matters for due dates, so no timezone maths. */
export function formatDay(iso: string): string {
  return new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export const isOverdue = (iso: string) => iso.slice(0, 10) < todayISO();
