"use client";

import { useRef, useState } from "react";
import type { Editor } from "@tiptap/core";
import { FileUp, LoaderCircle } from "lucide-react";

import { importFileContent } from "@/lib/document-import";

const MAX_FILE_SIZE = 2 * 1024 * 1024;

type DocumentImportButtonProps = {
  editor: Editor | null;
  editable: boolean;
  onImported?: () => void;
};

export default function DocumentImportButton({
  editor,
  editable,
  onImported,
}: DocumentImportButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file || !editor) return;

    setError("");

    try {
      if (file.size > MAX_FILE_SIZE) {
        throw new Error("File size must not exceed 2 MB.");
      }

      const extension = file.name.split(".").pop()?.toLowerCase();

      if (!["txt", "md", "markdown"].includes(extension || "")) {
        throw new Error("Only .txt and .md files are supported.");
      }

      const confirmed =
        !editor.getText().trim() ||
        window.confirm(
          "Importing this file will replace the current document content. Continue?",
        );

      if (!confirmed) return;

      setImporting(true);

      const content = await file.text();
      const html = importFileContent(file.name, content);

      editor.commands.setContent(html);

      onImported?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to import this file.",
      );
    } finally {
      setImporting(false);

      // Allows selecting the same file again.
      event.target.value = "";
    }
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="file"
        accept=".txt,.md,.markdown,text/plain,text/markdown"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Import document file"
      />

      <button
        type="button"
        disabled={!editable || importing}
        onClick={() => inputRef.current?.click()}
        title="Import TXT or Markdown file"
        className="flex h-9 items-center gap-2 rounded-lg border border-zinc-200 px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {importing ? (
          <LoaderCircle size={15} className="animate-spin" />
        ) : (
          <FileUp size={15} />
        )}

        <span className="hidden sm:inline">
          {importing ? "Importing..." : "Import"}
        </span>
      </button>

      {error && (
        <div
          role="alert"
          className="absolute right-0 top-12 z-40 w-64 rounded-lg border border-red-200 bg-white p-3 text-xs text-red-700 shadow-lg"
        >
          {error}

          <button
            type="button"
            onClick={() => setError("")}
            className="ml-2 font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
