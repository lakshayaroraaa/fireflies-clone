"use client";

import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useToast } from "@/components/Toast";
import {
  createActionItem, deleteActionItem, updateActionItem, type ActionItem,
} from "@/lib/meetingApi";

export default function ActionItems({
  meetingId,
  items,
  onChange,
}: {
  meetingId: number;
  items: ActionItem[];
  onChange: (items: ActionItem[]) => void;
}) {
  const [newText, setNewText] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const { toast } = useToast();

  const replace = (updated: ActionItem) => onChange(items.map((i) => (i.id === updated.id ? updated : i)));

  const toggle = async (item: ActionItem) => {
    replace({ ...item, done: !item.done }); // optimistic: update the UI first
    try {
      replace(await updateActionItem(item.id, { done: !item.done }));
    } catch {
      replace(item);
      toast("Could not update the action item");
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = newText.trim();
    if (!text) return;
    try {
      const created = await createActionItem(meetingId, { text });
      onChange([...items, created]);
      setNewText("");
      toast("Action item added");
    } catch {
      toast("Could not add the action item");
    }
  };

  const saveEdit = async (item: ActionItem) => {
    const text = draft.trim();
    setEditingId(null);
    if (!text || text === item.text) return;
    try {
      replace(await updateActionItem(item.id, { text }));
      toast("Action item updated");
    } catch {
      toast("Could not update the action item");
    }
  };

  const remove = async (item: ActionItem) => {
    try {
      await deleteActionItem(item.id);
      onChange(items.filter((i) => i.id !== item.id));
      toast("Action item deleted");
    } catch {
      toast("Could not delete the action item");
    }
  };

  const open = items.filter((i) => !i.done).length;

  return (
    <div>
      <p className="mb-3 text-xs text-muted">
        {open} open · {items.length - open} done
      </p>

      <ul className="space-y-1.5">
        {items.map((item) => (
          <li key={item.id} className="group flex items-start gap-3 rounded-lg border border-line bg-panel px-3 py-2.5">
            <button
              onClick={() => toggle(item)}
              aria-label={item.done ? "Mark as not done" : "Mark as done"}
              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border transition ${
                item.done ? "border-brand bg-brand" : "border-muted hover:border-brand-text"
              }`}
            >
              {item.done && <Check size={13} />}
            </button>

            <div className="min-w-0 flex-1">
              {editingId === item.id ? (
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => saveEdit(item)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveEdit(item);
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  className="w-full rounded border border-brand bg-app px-2 py-1 text-sm outline-none"
                />
              ) : (
                <p className={`text-sm ${item.done ? "text-muted line-through" : "text-soft"}`}>{item.text}</p>
              )}
              {item.assignee && <p className="mt-0.5 text-xs text-brand-text">{item.assignee}</p>}
            </div>

            <div className="flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
              <button
                aria-label="Edit"
                onClick={() => {
                  setEditingId(item.id);
                  setDraft(item.text);
                }}
                className="rounded p-1 text-muted hover:bg-raised hover:text-white"
              >
                <Pencil size={14} />
              </button>
              <button aria-label="Delete" onClick={() => remove(item)} className="rounded p-1 text-muted hover:bg-raised hover:text-red-400">
                <Trash2 size={14} />
              </button>
            </div>
          </li>
        ))}
        {items.length === 0 && <li className="text-sm text-muted">No action items yet.</li>}
      </ul>

      <form onSubmit={add} className="mt-3 flex gap-2">
        <input
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Add an action item"
          className="flex-1 rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-brand"
        />
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-sm font-medium hover:bg-brand-hover">
          <Plus size={15} /> Add
        </button>
      </form>
    </div>
  );
}
