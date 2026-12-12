"use client";

import { useEffect, useState } from "react";
import { Bell, Link2, Moon, Sun, User } from "lucide-react";
import Modal from "./Modal";
import { useToast } from "./Toast";

export type Theme = "dark" | "light";

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {} // storage can be blocked (private mode); the theme still applies for this visit
}

/** Profile + settings placeholders, plus a working dark / light theme switch. */
export default function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    if (open) setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, [open]);

  const choose = (t: Theme) => {
    setTheme(t);
    applyTheme(t);
  };

  const soon = (label: string) => () => toast(`${label} is coming soon`);
  const row = "flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-soft hover:bg-raised";

  return (
    <Modal open={open} onClose={onClose} wide>
      <h2 className="text-xl font-semibold">Settings</h2>

      <div className="mt-5 flex items-center gap-4 rounded-xl border border-line bg-app p-4">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-600 text-lg font-semibold text-white">L</span>
        <div>
          <p className="font-medium">Lakshay</p>
          <p className="text-sm text-muted">lakshay@example.com · Free plan</p>
        </div>
      </div>

      <p className="mb-2 mt-6 text-xs font-medium uppercase tracking-wide text-muted">Appearance</p>
      <div className="grid grid-cols-2 gap-3">
        {([["dark", "Dark", Moon], ["light", "Light", Sun]] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => choose(key)}
            aria-pressed={theme === key}
            className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm transition ${
              theme === key ? "border-brand bg-brand-soft text-brand-text" : "border-line text-soft hover:bg-raised"
            }`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <p className="mb-1 mt-6 text-xs font-medium uppercase tracking-wide text-muted">Account</p>
      <button className={row} onClick={soon("Profile editing")}><User size={16} className="text-muted" /> Profile</button>
      <button className={row} onClick={soon("Notification settings")}><Bell size={16} className="text-muted" /> Notifications</button>
      <button className={row} onClick={soon("Integrations")}><Link2 size={16} className="text-muted" /> Integrations</button>
    </Modal>
  );
}
