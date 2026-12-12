"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Bot, X } from "lucide-react";

const KEY = "promo-banner-dismissed";

export default function PromoBanner() {
  const [visible, setVisible] = useState(false);

  // read the saved choice after mount (localStorage can be unavailable)
  useEffect(() => {
    try {
      setVisible(localStorage.getItem(KEY) !== "1");
    } catch {
      setVisible(true);
    }
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
  };

  if (!visible) return null;

  return (
    <div data-keep-dark className="relative flex h-10 shrink-0 items-center justify-center gap-3 bg-gradient-to-r from-[#120a33] via-[#1a0f4a] to-[#120a33] px-10 text-sm">
      <Bot size={18} className="text-brand-text" />
      <span className="font-semibold tracking-wide">BLACK FRIDAY</span>
      <span className="hidden h-4 w-px bg-white/20 sm:block" />
      <span className="hidden text-soft sm:inline">Your all-in-one AI teammate</span>
      <span className="rounded bg-[#2a3bd9] px-2 py-0.5 text-xs font-semibold">FLAT 30% OFF</span>
      <button className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline">
        Subscribe Now <ArrowRight size={14} />
      </button>
      <button
        onClick={dismiss}
        aria-label="Dismiss banner"
        className="absolute right-3 rounded p-1 text-soft hover:bg-white/10"
      >
        <X size={16} />
      </button>
    </div>
  );
}
