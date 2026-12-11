import { Bell, Plus } from "lucide-react";

export default function Topbar() {
  return (
    <header className="h-16 shrink-0 flex items-center justify-end gap-3 border-b border-gray-200 bg-white px-6">
      <button className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition">
        <Plus size={16} />
        Add meeting
      </button>
      <button className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" aria-label="Notifications">
        <Bell size={18} />
      </button>
      <div
        className="h-9 w-9 rounded-full bg-violet-100 text-violet-700 grid place-items-center text-sm font-semibold"
        title="Profile (placeholder)"
      >
        LA
      </div>
    </header>
  );
}
