"use client";

import { useState } from "react";
import { CheckCircle2, Info, Video } from "lucide-react";
import Modal from "./Modal";

const LINK_RE = /^https?:\/\/(meet\.google\.com|[\w-]+\.zoom\.us|zoom\.us|teams\.microsoft\.com|teams\.live\.com)\//i;

// Real call-joining bots are out of scope for this project, so this flow is mocked.
export default function LiveMeetingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [invited, setInvited] = useState(false);

  const close = () => {
    onClose();
    setTimeout(() => {
      setLink("");
      setError("");
      setInvited(false);
    }, 200);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!LINK_RE.test(link.trim())) {
      setError("Paste a Google Meet, Zoom or Microsoft Teams link.");
      return;
    }
    setInvited(true);
  };

  return (
    <Modal open={open} onClose={close}>
      {invited ? (
        <div className="flex flex-col items-center text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-emerald-950">
            <CheckCircle2 size={34} className="text-ok" />
          </div>
          <h2 className="mt-5 text-xl font-semibold">Fred has been invited to the meeting</h2>
          <p className="mt-2 text-sm text-muted">Once joined, Fred will automatically start taking notes.</p>
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="mt-5 rounded-lg bg-brand-soft px-5 py-2.5 text-sm font-medium text-brand-text underline hover:bg-brand/30"
          >
            Open meeting
          </a>
          <div className="mt-6 flex w-full items-start gap-2 rounded-lg bg-app p-3 text-left text-xs text-muted">
            <Info size={14} className="mt-0.5 shrink-0" />
            Fireflies needs to stay inside the meeting for at least 3 minutes to process the meeting transcript.
          </div>
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-soft text-brand-text">
            <Video size={22} />
          </div>
          <h2 className="mt-4 text-xl font-semibold">Add Fred to a live meeting</h2>
          <p className="mt-1 text-sm text-muted">Paste the meeting link and Fred will join to take notes.</p>
          <input
            autoFocus
            value={link}
            onChange={(e) => {
              setLink(e.target.value);
              setError("");
            }}
            placeholder="https://meet.google.com/abc-defg-hij"
            className="mt-5 w-full rounded-lg border border-line bg-app px-3 py-2.5 text-sm outline-none focus:border-brand"
          />
          {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
          <button
            type="submit"
            className="mt-5 w-full rounded-lg bg-brand py-2.5 text-sm font-medium hover:bg-brand-hover"
          >
            Invite Fred
          </button>
        </form>
      )}
    </Modal>
  );
}
