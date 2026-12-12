"use client";

import { useState } from "react";
import { ArrowUp, Hash, Mail, MessageSquare, Mic, Paperclip, Plus, Sparkles, X } from "lucide-react";
import { useToast } from "./Toast";

// Placeholder chat. Bonus: wire this to an LLM that answers questions about a meeting.
export default function AskFredPanel({ channelLabel }: { channelLabel: string }) {
  const [text, setText] = useState("");
  const [showSlack, setShowSlack] = useState(true);
  const [showScheduler, setShowScheduler] = useState(true);
  const { toast } = useToast();

  const send = () => {
    if (!text.trim()) return;
    toast("Ask Fred is coming soon");
    setText("");
  };

  return (
    <aside className="hidden w-[400px] shrink-0 flex-col border-l border-line xl:flex">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
        <div className="flex items-center gap-2.5 text-soft">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-soft text-brand-text">
            <Sparkles size={14} />
          </span>
          Ask Fred
        </div>
        <div className="flex items-center gap-3 text-muted">
          <MessageSquare size={18} />
          <Plus size={18} />
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {showSlack && (
          <div className="relative flex gap-3 rounded-xl border border-line bg-gradient-to-br from-brand-soft/60 to-raised p-4">
            <div className="flex -space-x-1">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-pink-500"><Hash size={18} /></span>
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-red-500"><Mail size={18} /></span>
            </div>
            <div className="flex-1 pr-4">
              <p className="text-sm text-soft">Connect Slack and Gmail — get answers with full context.</p>
              <button onClick={() => toast("Integrations are coming soon")} className="mt-2 text-sm text-brand-text hover:underline">
                Connect
              </button>
            </div>
            <button aria-label="Dismiss" onClick={() => setShowSlack(false)} className="absolute right-3 top-3 text-muted hover:text-white">
              <X size={15} />
            </button>
          </div>
        )}

        {showScheduler && (
          <div className="relative flex gap-3 rounded-xl border border-line bg-raised p-4">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-soft text-brand-text">
              <Sparkles size={16} />
            </span>
            <div className="flex-1 pr-4">
              <p className="font-medium text-soft">Fireflies Scheduler</p>
              <p className="text-sm text-muted">Claim your free booking link,</p>
              <button onClick={() => toast("Scheduler is coming soon")} className="text-sm text-brand-text underline">
                Try Now
              </button>
            </div>
            <button aria-label="Dismiss" onClick={() => setShowScheduler(false)} className="absolute right-3 top-3 text-muted hover:text-white">
              <X size={15} />
            </button>
          </div>
        )}

        <div className="px-1 pt-8">
          <Sparkles size={22} className="text-brand-text" />
          <p className="mt-4 text-xl font-medium">Hi Lakshay!</p>
          <p className="text-xl font-medium text-soft">Get ready for your meeting</p>
        </div>
      </div>

      <div className="p-4">
        <div className="rounded-xl border border-line bg-raised p-4">
          <div className="flex items-center gap-1.5 text-sm text-soft">
            <Hash size={14} /> {channelLabel}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={2}
            placeholder="Ask anything. Type / to run AI skills."
            className="mt-2 w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted"
          />
          <div className="mt-2 flex items-center justify-between text-muted">
            <div className="flex gap-3">
              <Plus size={18} />
              <Paperclip size={18} />
            </div>
            <div className="flex items-center gap-3">
              <Mic size={18} />
              <button
                onClick={send}
                aria-label="Send"
                className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-white hover:bg-brand-hover"
              >
                <ArrowUp size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
