"use client";

import { FileText, Plus, Search } from "lucide-react";

type EmptyDocumentsProps = {
  isSearching: boolean;
  onCreateDocument: () => void;
  isSharedView: boolean;
};

export default function EmptyDocuments({
  isSearching,
  onCreateDocument,
  isSharedView,
}: EmptyDocumentsProps) {
  return (
    <div className="flex min-h-[350px] flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-600">
        {isSearching ? <Search size={25} /> : <FileText size={25} />}
      </div>

      <h3 className="text-base font-semibold text-zinc-900">
        {isSearching
          ? "No matching documents"
          : isSharedView
            ? "Nothing shared with you yet"
            : "Your workspace is empty"}
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-500">
        {isSearching
          ? "Try a different search term."
          : isSharedView
            ? "Documents shared with you by other people will appear here."
            : "Create your first document and start capturing your ideas."}
      </p>

      {!isSearching && !isSharedView && (
        <button
          onClick={onCreateDocument}
          className="mt-6 flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700"
        >
          <Plus size={16} />
          Create document
        </button>
      )}
    </div>
  );
}
