import { API_URL, type Meeting } from "./api";

export type Segment = {
  id: number;
  speaker: string;
  start_sec: number;
  end_sec: number;
  text: string;
};

export type ActionItem = {
  id: number;
  meeting_id: number;
  text: string;
  assignee: string | null;
  due_date: string | null;
  done: boolean;
};

export type Topic = { id: number; title: string; start_sec: number };

export type AnnotationKind = "highlight" | "comment" | "soundbite";

export type Annotation = {
  id: number;
  meeting_id: number;
  segment_id: number;
  kind: AnnotationKind;
  body: string | null;
  author: string;
  start_sec: number;
  end_sec: number;
  created_at: string;
};

export type MeetingDetail = Meeting & {
  media_url: string | null;
  segments: Segment[];
  action_items: ActionItem[];
  topics: Topic[];
  annotations: Annotation[];
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) throw new Error(String(res.status));
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const fetchMeeting = (id: number) => request<MeetingDetail>(`/meetings/${id}`);

export const updateMeeting = (id: number, body: { title?: string; participants?: string[]; tags?: string[]; date?: string }) =>
  request<MeetingDetail>(`/meetings/${id}`, { method: "PATCH", body: JSON.stringify(body) });

export const deleteMeeting = (id: number) => request<void>(`/meetings/${id}`, { method: "DELETE" });

export const createActionItem = (meetingId: number, body: { text: string; assignee?: string | null; due_date?: string | null }) =>
  request<ActionItem>(`/meetings/${meetingId}/action-items`, { method: "POST", body: JSON.stringify(body) });

export const updateActionItem = (id: number, body: Partial<Pick<ActionItem, "text" | "assignee" | "due_date" | "done">>) =>
  request<ActionItem>(`/action-items/${id}`, { method: "PATCH", body: JSON.stringify(body) });

export const deleteActionItem = (id: number) => request<void>(`/action-items/${id}`, { method: "DELETE" });

export const createAnnotation = (meetingId: number, body: { segment_id: number; kind: AnnotationKind; body?: string }) =>
  request<Annotation>(`/meetings/${meetingId}/annotations`, { method: "POST", body: JSON.stringify(body) });

export const deleteAnnotation = (id: number) => request<void>(`/annotations/${id}`, { method: "DELETE" });
