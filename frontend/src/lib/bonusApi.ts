import { API_URL } from "./api";

export type TagCount = { name: string; count: number };

export type SearchResults = {
  query: string;
  meetings: { id: number; title: string; date: string }[];
  lines: { meeting_id: number; meeting_title: string; segment_id: number; speaker: string; start_sec: number; text: string }[];
  action_items: { meeting_id: number; meeting_title: string; text: string; done: boolean }[];
};

export type AskSource = {
  meeting_id: number;
  meeting_title: string;
  segment_id: number;
  speaker: string;
  start_sec: number;
  text: string;
};

export type AskResult = { answer: string; sources: AskSource[]; mode: "llm" | "local" };

export type ExportFormat = "pdf" | "md" | "txt";

/** The browser downloads this directly (the API sends a Content-Disposition: attachment header). */
export const exportUrl = (meetingId: number, format: ExportFormat) =>
  `${API_URL}/meetings/${meetingId}/export?format=${format}`;

export async function fetchTags(): Promise<TagCount[]> {
  const res = await fetch(`${API_URL}/tags`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load tags");
  return res.json();
}

export async function searchAll(q: string): Promise<SearchResults> {
  const res = await fetch(`${API_URL}/search?q=${encodeURIComponent(q)}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Search failed");
  return res.json();
}

export async function askFred(question: string, meetingId?: number): Promise<AskResult> {
  const res = await fetch(`${API_URL}/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, meeting_id: meetingId ?? null }),
  });
  if (!res.ok) throw new Error("Ask Fred could not answer right now");
  return res.json();
}
