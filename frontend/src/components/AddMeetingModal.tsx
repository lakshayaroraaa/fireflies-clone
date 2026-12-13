"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Upload } from "lucide-react";
import Modal from "./Modal";
import { useToast } from "./Toast";
import { todayISO } from "@/lib/time";
import { createMeetingFromText, uploadMeetingFile } from "@/lib/ingestApi";

type Mode = "form" | "paste" | "file";

const EXAMPLE = `Priya: Welcome everyone, let's review the launch plan.
Rahul: I'll finish the API changes by Friday.
Ananya: Can you share the test results afterwards?`;

const field =
  "mt-1 w-full rounded-lg border border-line bg-app px-3 py-2.5 text-sm outline-none focus:border-brand";

export default function AddMeetingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const [mode, setMode] = useState<Mode>("paste");
  // Start empty and fill in "today" when the modal opens: reading the clock while rendering would freeze
  // the build date into the pre-built page.
  const [date, setDate] = useState("");
  useEffect(() => {
    if (open) setDate((d) => d || todayISO());
  }, [open]);
  const [title, setTitle] = useState("");
  const [people, setPeople] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const reset = () => {
    setTitle(""); setPeople(""); setText(""); setFile(null); setError(""); setBusy(false); setMode("paste"); setDate("");
  };
  const close = () => {
    onClose();
    setTimeout(reset, 200);
  };

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (!/\.(txt|vtt|json)$/i.test(f.name)) return setError("Please choose a .txt, .vtt or .json file.");
    setError("");
    setFile(f);
  };

  const canSubmit = mode === "paste" ? title.trim() && text.trim() : mode === "form" ? !!title.trim() : !!file;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || busy) return;
    setBusy(true);
    setError("");
    try {
      const when = date ? `${date}T09:00:00` : undefined; // date only; 9am keeps it on the same day everywhere
      const names = people.split(",").map((n) => n.trim()).filter(Boolean);
      const meeting =
        mode === "file"
          ? await uploadMeetingFile(file!, title.trim(), people, when)
          : await createMeetingFromText({
              title: title.trim(),
              participants: names,
              transcript: mode === "paste" ? text : undefined,
              date: when,
            });
      toast("Meeting created");
      close();
      router.push(`/meeting/${meeting.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the meeting.");
      setBusy(false);
    }
  };

  const tab = (m: Mode) =>
    `flex-1 rounded-md py-2 text-sm transition ${mode === m ? "bg-raised text-white" : "text-muted hover:text-white"}`;

  return (
    <Modal open={open} onClose={close} wide>
      <form onSubmit={submit}>
        <h2 className="text-xl font-semibold">Add a meeting</h2>
        <p className="mt-1 text-sm text-muted">
          Audio transcription isn&apos;t part of this demo. Add a transcript and Fred writes the notes, or just save the details.
        </p>

        <div className="mt-5 flex gap-1 rounded-lg bg-app p-1">
          <button type="button" className={tab("form")} onClick={() => setMode("form")}>Details only</button>
          <button type="button" className={tab("paste")} onClick={() => setMode("paste")}>Paste transcript</button>
          <button type="button" className={tab("file")} onClick={() => setMode("file")}>Upload file</button>
        </div>

        <label className="mt-4 block text-xs text-muted">
          Title {mode === "file" && <span>(optional, defaults to the file name)</span>}
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder="Weekly sync" className={field} />
        </label>

        <label className="mt-4 block text-xs text-muted">
          Participants (optional, comma separated. Speakers are added automatically)
          <input value={people} onChange={(e) => setPeople(e.target.value)} placeholder="Priya Sharma, Rahul Verma" className={field} />
        </label>

        <label className="mt-4 block text-xs text-muted">
          Meeting date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${field}`} />
        </label>

        {mode === "form" ? (
          <p className="mt-4 rounded-lg border border-line bg-app px-3 py-2.5 text-sm text-muted">
            This creates an empty meeting. You can add action items to it right away.
          </p>
        ) : mode === "paste" ? (
          <label className="mt-4 block text-xs text-muted">
            Transcript (one &ldquo;Speaker: words&rdquo; per line)
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={7}
              placeholder={EXAMPLE}
              className={`${field} resize-none font-mono text-[13px]`}
            />
          </label>
        ) : (
          <div
            onClick={() => fileInput.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]); }}
            className={`mt-4 grid cursor-pointer place-items-center rounded-xl border border-dashed p-8 text-center transition ${
              dragging ? "border-brand bg-brand-soft/40" : "border-line hover:border-brand/60"
            }`}
          >
            {file ? (
              <div className="flex items-center gap-2 text-sm text-soft">
                <FileText size={18} className="text-brand-text" /> {file.name}
                <span className="text-xs text-muted">({Math.max(1, Math.round(file.size / 1024))} KB)</span>
              </div>
            ) : (
              <>
                <Upload size={22} className="text-muted" />
                <p className="mt-2 text-sm text-soft">Drop a file here or click to browse</p>
                <p className="mt-1 text-xs text-muted">.txt, .vtt or .json, up to 2 MB</p>
              </>
            )}
            <input ref={fileInput} type="file" accept=".txt,.vtt,.json" hidden onChange={(e) => pick(e.target.files?.[0])} />
          </div>
        )}

        {error && <p className="mt-3 rounded-lg bg-red-950/50 px-3 py-2 text-sm text-red-300">{error}</p>}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={close} className="rounded-lg px-4 py-2 text-sm text-soft hover:bg-raised">Cancel</button>
          <button
            type="submit"
            disabled={!canSubmit || busy}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Creating..." : "Create meeting"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
