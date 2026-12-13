import { API_URL } from "./api";
import type { MeetingDetail } from "./meetingApi";

/** Read FastAPI's {"detail": "..."} error message, falling back to a generic one. */
async function failure(res: Response): Promise<Error> {
  try {
    const body = await res.json();
    if (typeof body.detail === "string") return new Error(body.detail);
    if (Array.isArray(body.detail) && body.detail[0]?.msg) return new Error(body.detail[0].msg);
  } catch {}
  return new Error("Something went wrong. Please try again.");
}

export async function createMeetingFromText(body: {
  title: string;
  participants: string[];
  transcript?: string;
  date?: string;
}): Promise<MeetingDetail> {
  const res = await fetch(`${API_URL}/meetings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await failure(res);
  return res.json();
}

export async function uploadMeetingFile(file: File, title: string, participants: string, date?: string): Promise<MeetingDetail> {
  const form = new FormData(); // the browser sets the multipart Content-Type itself
  form.append("file", file);
  form.append("title", title);
  form.append("participants", participants);
  if (date) form.append("date", date);
  const res = await fetch(`${API_URL}/meetings/upload`, { method: "POST", body: form });
  if (!res.ok) throw await failure(res);
  return res.json();
}

export async function regenerateSummary(meetingId: number): Promise<MeetingDetail> {
  const res = await fetch(`${API_URL}/meetings/${meetingId}/summarize`, { method: "POST", cache: "no-store" });
  if (!res.ok) throw await failure(res);
  return res.json();
}
