"use client";

import { FileText, Share2, Plus, PanelLeftClose } from "lucide-react";

type DashboardSidebarProps = {
  activeView: "all" | "shared";
  onViewChange: (view: "all" | "shared") => void;
  onCreateDocument: () => void;
  ownedCount: number;
  sharedCount: number;
};

export default function DashboardSidebar({
  activeView,
  onViewChange,
  onCreateDocument,
  ownedCount,
  sharedCount,
}: DashboardSidebarProps) {
  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-zinc-200 bg-white md:min-h-screen md:w-64 md:border-b-0 md:border-r">
      <div className="flex h-16 items-center justify-between border-b border-zinc-100 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white">
            <FileText size={17} />
          </div>

          <span className="text-lg font-semibold tracking-tight text-zinc-900">
            Papertrail
          </span>
        </div>

        <PanelLeftClose className="hidden text-zinc-400 md:block" size={18} />
      </div>

      <div className="p-4">
        <button
          onClick={onCreateDocument}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700"
        >
          <Plus size={17} />
          New document
        </button>
      </div>

      <nav className="flex gap-1 px-3 md:flex-col">
        <button
          onClick={() => onViewChange("all")}
          className={`flex flex-1 items-center justify-between rounded-lg px-3 py-2.5 text-sm transition md:flex-none ${
            activeView === "all"
              ? "bg-zinc-100 font-medium text-zinc-900"
              : "text-zinc-600 hover:bg-zinc-50"
          }`}
        >
          <span className="flex items-center gap-3">
            <FileText size={17} />
            My Documents
          </span>

          <span className="text-xs text-zinc-400">{ownedCount}</span>
        </button>

        <button
          onClick={() => onViewChange("shared")}
          className={`flex flex-1 items-center justify-between rounded-lg px-3 py-2.5 text-sm transition md:flex-none ${
            activeView === "shared"
              ? "bg-zinc-100 font-medium text-zinc-900"
              : "text-zinc-600 hover:bg-zinc-50"
          }`}
        >
          <span className="flex items-center gap-3">
            <Share2 size={17} />
            Shared with me
          </span>

          <span className="text-xs text-zinc-400">{sharedCount}</span>
        </button>
      </nav>

      <div className="mt-auto hidden border-t border-zinc-100 p-4 md:block">
        <p className="text-xs leading-5 text-zinc-400">
          Your workspace for writing, organizing and sharing documents.
        </p>
        <p className="mt-2 text-xs text-zinc-400">Papertrail © 2026</p>
      </div>
    </aside>
  );
}
