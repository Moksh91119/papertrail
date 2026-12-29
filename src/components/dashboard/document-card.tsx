"use client";

import {
  FileText,
  MoreHorizontal,
  Share2,
  Trash2,
  Clock3,
  LoaderCircle,
} from "lucide-react";
import { useState } from "react";

export type DocumentItem = {
  id: string;
  title: string;
  ownerId: string;
  updatedAt: string;
  isOwner: boolean;
  permission?: "VIEWER" | "EDITOR" | null;
  owner?: {
    id?: string;
    name?: string;
    email?: string;
  };
};

type DocumentCardProps = {
  document: DocumentItem;
  onOpen: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
};

export default function DocumentCard({
  document,
  onOpen,
  onDelete,
}: DocumentCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const formattedDate = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(document.updatedAt));

  async function handleDelete() {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${document.title}"?`,
    );

    if (!confirmed) return;

    setDeleting(true);

    try {
      await onDelete(document.id);
    } finally {
      setDeleting(false);
      setMenuOpen(false);
    }
  }

  return (
    <article
      onClick={() => onOpen(document.id)}
      className="group relative cursor-pointer rounded-xl border border-zinc-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md"
    >
      <div className="mb-6 flex items-start justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700">
          <FileText size={21} />
        </div>

        <div className="relative">
          <button
            onClick={(event) => {
              event.stopPropagation();
              setMenuOpen((open) => !open);
            }}
            className="rounded-md p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Document options"
          >
            <MoreHorizontal size={19} />
          </button>

          {menuOpen && (
            <div
              onClick={(event) => event.stopPropagation()}
              className="absolute right-0 top-10 z-10 w-40 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg"
            >
              {document.isOwner ? (
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  {deleting ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <Trash2 size={15} />
                  )}
                  Delete
                </button>
              ) : (
                <p className="px-3 py-2 text-xs text-zinc-500">
                  Only the owner can delete this document.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <h3 className="truncate text-base font-semibold text-zinc-900">
        {document.title || "Untitled document"}
      </h3>

      <div className="mt-3 flex items-center gap-2 text-xs text-zinc-400">
        <Clock3 size={13} />
        Updated {formattedDate}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4">
        {document.isOwner ? (
          <span className="text-xs font-medium text-zinc-500">
            Owned by you
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
            <Share2 size={13} />
            Shared with you
          </span>
        )}

        {!document.isOwner && (
          <span className="rounded-md bg-zinc-100 px-2 py-1 text-xs text-zinc-600">
            {document.permission === "EDITOR" ? "Can edit" : "View only"}
          </span>
        )}
      </div>
    </article>
  );
}
