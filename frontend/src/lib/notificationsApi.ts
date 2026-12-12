import { API_URL } from "./api";

export type Notice = {
  id: number;
  tab: string;
  icon: string;
  title: string;
  body: string;
  action: string | null;
  unread: boolean;
  created_at: string;
};

const json = { "Content-Type": "application/json" };

export async function fetchNotifications(): Promise<Notice[]> {
  const res = await fetch(`${API_URL}/notifications`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load notifications");
  return res.json();
}

export const markNotification = (id: number, unread: boolean) =>
  fetch(`${API_URL}/notifications/${id}`, { method: "PATCH", headers: json, body: JSON.stringify({ unread }) });

export const deleteNotification = (id: number) =>
  fetch(`${API_URL}/notifications/${id}`, { method: "DELETE" });

export const clearNotifications = () => fetch(`${API_URL}/notifications`, { method: "DELETE" });

/** The API sends UTC times without a timezone marker; add one so the browser converts correctly. */
export function notificationTime(iso: string): string {
  const utc = /(Z|[+-]\d\d:?\d\d)$/.test(iso) ? iso : `${iso}Z`;
  return new Date(utc).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }).toUpperCase();
}
