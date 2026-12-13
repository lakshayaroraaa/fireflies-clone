"use client";

import { useState } from "react";
import { CalendarDays, Check, Pencil, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/components/Toast";
import { formatDay, isOverdue } from "@/lib/time";
import {
  createActionItem, deleteActionItem, updateActionItem, type ActionItem,
} from "@/lib/meetingApi";

const small = "rounded-lg border border-line bg-app px-2.5 py-1.5 text-sm outline-none focus:border-brand";

export default function ActionItems({
  meetingId,
  items,
  people,
  onChange,
}: {
  meetingId: number;
  items: ActionItem[];
  people: string[]; // suggestions for the owner field
  onChange: (items: ActionItem[]) => void;
}) {
  const [newText, setNewText] = useState("");
  const [newOwner, setNewOwner] = useState("");
  const [newDue, setNewDue] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState({ text: "", assignee: "", due: "" });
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
      const created = await createActionItem(meetingId, {
        text,
        assignee: newOwner.trim() || null,
        due_date: newDue || null,
      });
      onChange([...items, created]);
      setNewText("");
      setNewOwner("");
      setNewDue("");
      toast("Action item added");
    } catch {
      toast("Could not add the action item");
    }
  };

  const startEdit = (item: ActionItem) => {
    setEditingId(item.id);
    setDraft({ text: item.text, assignee: item.assignee ?? "", due: item.due_date ? item.due_date.slice(0, 10) : "" });
  };

  const saveEdit = async (item: ActionItem) => {
    const text = draft.text.trim();
    if (!text) return toast("An action item needs some text");
    setEditingId(null);
    try {
      replace(await updateActionItem(item.id, { text, assignee: draft.assignee.trim() || null, due_date: draft.due || null }));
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

      <datalist id="action-owners">
        {people.map((p) => <option key={p} value={p} />)}
      </datalist>

      <ul className="space-y-1.5">
        {items.map((item) => (
          <li key={item.id} className="group flex items-start gap-3 rounded-lg border border-line bg-panel px-3 py-2.5">
            <button
              onClick={() => toggle(item)}
              aria-label={item.done ? "Mark as not done" : "Mark as done"}
              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border transition ${
                item.done ? "border-brand bg-brand text-white" : "border-muted hover:border-brand-text"
              }`}
            >
              {item.done && <Check size={13} />}
            </button>

            {editingId === item.id ? (
              <form
                className="min-w-0 flex-1 space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveEdit(item);
                }}
                onKeyDown={(e) => e.key === "Escape" && setEditingId(null)}
              >
                <input
                  autoFocus
                  aria-label="Action item text"
                  value={draft.text}
                  onChange={(e) => setDraft({ ...draft, text: e.target.value })}
                  maxLength={500}
                  className={`${small} w-full`}
                />
                <div className="flex flex-wrap gap-2">
                  <input
                    aria-label="Owner"
                    list="action-owners"
                    value={draft.assignee}
                    onChange={(e) => setDraft({ ...draft, assignee: e.target.value })}
                    placeholder="Owner"
                    className={`${small} w-40`}
                  />
                  <input
                    aria-label="Due date"
                    type="date"
                    value={draft.due}
                    onChange={(e) => setDraft({ ...draft, due: e.target.value })}
                    className={small}
                  />
                  <button type="submit" className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-hover">Save</button>
                  <button type="button" onClick={() => setEditingId(null)} className="rounded-lg px-3 py-1.5 text-sm text-soft hover:bg-raised">Cancel</button>
                </div>
              </form>
            ) : (
              <>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${item.done ? "text-muted line-through" : "text-soft"}`}>{item.text}</p>
                  {(item.assignee || item.due_date) && (
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs">
                      {item.assignee && <span className="text-brand-text">{item.assignee}</span>}
                      {item.due_date && (
                        <span className={`inline-flex items-center gap-1 ${!item.done && isOverdue(item.due_date) ? "text-red-400" : "text-muted"}`}>
                          <CalendarDays size={12} /> Due {formatDay(item.due_date)}
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div className="flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                  <button aria-label="Edit" onClick={() => startEdit(item)} className="rounded p-1 text-muted hover:bg-raised hover:text-white">
                    <Pencil size={14} />
                  </button>
                  <button aria-label="Delete" onClick={() => remove(item)} className="rounded p-1 text-muted hover:bg-raised hover:text-red-400">
                    <Trash2 size={14} />
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
        {items.length === 0 && <li className="text-sm text-muted">No action items yet.</li>}
      </ul>

      <form onSubmit={add} className="mt-3 flex flex-wrap gap-2">
        <input
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Add an action item"
          maxLength={500}
          className="min-w-[200px] flex-1 rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-brand"
        />
        <input
          aria-label="New item owner"
          list="action-owners"
          value={newOwner}
          onChange={(e) => setNewOwner(e.target.value)}
          placeholder="Owner"
          className="w-36 rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-brand"
        />
        <input
          aria-label="New item due date"
          type="date"
          value={newDue}
          onChange={(e) => setNewDue(e.target.value)}
          className="rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-brand"
        />
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white hover:bg-brand-hover">
          <Plus size={15} /> Add
        </button>
      </form>
    </div>
  );
}
