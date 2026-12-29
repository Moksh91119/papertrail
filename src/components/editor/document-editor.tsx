"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";

import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import DocumentImportButton from "@/components/editor/document-import-button";

import {
  ArrowLeft,
  Share2,
  LoaderCircle,
  Check,
  AlertCircle,
} from "lucide-react";

import EditorToolbar from "@/components/editor/editor-toolbar";
import ShareDialog from "@/components/editor/share-dialog";

type DocumentData = {
  id: string;
  title: string;
  content: JSONContent;
  ownerId: string;
  isOwner: boolean;
  permission: "VIEWER" | "EDITOR" | null;
  version: number;
  updatedAt?: string;
};

type SaveStatus = "saved" | "saving" | "unsaved" | "error" | "conflict";

const EMPTY_CONTENT: JSONContent = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [],
    },
  ],
};

function extractDocument(payload: unknown): DocumentData | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as Record<string, unknown>;
  const document = data.document ?? data.data ?? data;

  if (
    !document ||
    typeof document !== "object" ||
    !("id" in document) ||
    !("title" in document) ||
    !("content" in document) ||
    !("isOwner" in document) ||
    !("permission" in document)
  ) {
    return null;
  }

  return document as DocumentData;
}

export default function DocumentEditor({ documentId }: { documentId: string }) {
  const router = useRouter();

  const [document, setDocument] = useState<DocumentData | null>(null);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [shareOpen, setShareOpen] = useState(false);

  const titleRef = useRef("");
  const contentRef = useRef<JSONContent>(EMPTY_CONTENT);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestVersionRef = useRef(0);
  const inFlightRef = useRef(false);
  const pendingRef = useRef(false);
  const mountedRef = useRef(true);
  const versionRef = useRef(0);

  const editable = Boolean(
    document && (document.isOwner || document.permission === "EDITOR"),
  );

  async function saveDocument() {
    if (!documentId || !editable) return;

    if (inFlightRef.current) {
      pendingRef.current = true;
      return;
    }

    const currentVersion = requestVersionRef.current;
    inFlightRef.current = true;
    pendingRef.current = false;

    if (mountedRef.current) setSaveStatus("saving");

    try {
      const updatePayload: {
        title?: string;
        content: JSONContent;
        expectedVersion: number;
      } = {
        content: contentRef.current,
        expectedVersion: versionRef.current,
      };

      if (document?.isOwner) {
        updatePayload.title = titleRef.current.trim() || "Untitled document";
      }

      const response = await fetch(`/api/documents/${documentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updatePayload),
      });

      if (response.status === 409) {
        const payload = await response.json().catch(() => ({}));

        pendingRef.current = false;

        if (mountedRef.current) {
          setSaveStatus("conflict");
          setError(
            payload.message ||
              "Another editor changed this document. Reload to get the latest version.",
          );
        }

        return;
      }

      const payload = await response.json();

      if (payload.document?.version !== undefined) {
        versionRef.current = payload.document.version;
      }

      if (!response.ok) {
        throw new Error(payload.message || "Unable to save document.");
      }

      if (mountedRef.current && currentVersion === requestVersionRef.current) {
        setSaveStatus("saved");
        setError("");
      }
    } catch (err) {
      if (mountedRef.current) {
        setSaveStatus("error");
        setError(
          err instanceof Error ? err.message : "Unable to save document.",
        );
      }
    } finally {
      inFlightRef.current = false;

      if (
        pendingRef.current &&
        mountedRef.current &&
        saveStatus !== "conflict"
      ) {
        pendingRef.current = false;
        void saveDocument();
      }
    }
  }

  function scheduleSave() {
    requestVersionRef.current += 1;

    setSaveStatus("unsaved");
    setError("");

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      void saveDocument();
    }, 800);
  }

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        HTMLAttributes: {
          rel: "noopener noreferrer",
          target: "_blank",
        },
      }),
      Placeholder.configure({
        placeholder: "Start writing your document...",
      }),
    ],
    content: EMPTY_CONTENT,
    editable: false,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      contentRef.current = editor.getJSON();
      scheduleSave();
    },
  });

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!editor) return;

    // Capture the non-null editor instance for the async function.
    const activeEditor = editor;

    const controller = new AbortController();

    async function loadDocument() {
      try {
        const response = await fetch(`/api/documents/${documentId}`, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(payload.message || "Unable to load document.");
        }

        const loadedDocument = extractDocument(payload);

        if (!loadedDocument) {
          throw new Error("The document API returned an unexpected response.");
        }

        const loadedTitle = loadedDocument.title || "Untitled document";

        const loadedContent =
          loadedDocument.content?.type === "doc"
            ? loadedDocument.content
            : EMPTY_CONTENT;

        titleRef.current = loadedTitle;
        contentRef.current = loadedContent;
        versionRef.current = loadedDocument.version;

        setDocument(loadedDocument);
        setTitle(loadedTitle);

        activeEditor.commands.setContent(loadedContent, {
          emitUpdate: false,
        });

        activeEditor.setEditable(
          loadedDocument.isOwner || loadedDocument.permission === "EDITOR",
        );

        setSaveStatus("saved");
        setError("");
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error ? err.message : "Unable to load document.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadDocument();

    return () => {
      controller.abort();
    };
  }, [documentId, editor]);

  function handleTitleChange(value: string) {
    setTitle(value);
    titleRef.current = value;
    scheduleSave();
  }

  function handleBack() {
    router.push("/dashboard");
  }

  const statusLabel = {
    saved: "Saved",
    saving: "Saving...",
    unsaved: "Unsaved changes",
    error: "Save failed",
    conflict: "Version conflict",
  }[saveStatus];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafafa]">
        <div className="flex items-center gap-3 text-sm text-zinc-500">
          <LoaderCircle size={18} className="animate-spin" />
          Loading document...
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#fafafa] px-6 text-center">
        <AlertCircle size={32} className="text-red-500" />

        <h1 className="mt-4 text-lg font-semibold text-zinc-900">
          Unable to open document
        </h1>

        <p className="mt-2 max-w-md text-sm text-zinc-500">
          {error || "This document does not exist or you do not have access."}
        </p>

        <button
          onClick={handleBack}
          className="mt-5 rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white"
        >
          Back to dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white">
        <div className="flex min-h-16 items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={handleBack}
              className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              title="Back to dashboard"
            >
              <ArrowLeft size={19} />
            </button>

            <div className="min-w-0">
              <input
                value={title}
                disabled={!document.isOwner}
                onChange={(event) => handleTitleChange(event.target.value)}
                maxLength={120}
                className="w-full max-w-[420px] truncate bg-transparent text-sm font-semibold text-zinc-900 outline-none disabled:cursor-default"
                aria-label="Document title"
              />

              <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                {saveStatus === "saving" ? (
                  <LoaderCircle size={12} className="animate-spin" />
                ) : saveStatus === "saved" ? (
                  <Check size={12} />
                ) : saveStatus === "error" ? (
                  <AlertCircle size={12} />
                ) : null}

                {statusLabel}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {editable && (
              <DocumentImportButton
                editor={editor}
                editable={editable}
                onImported={() => setError("")}
              />
            )}

            {document.isOwner && (
              <button
                onClick={() => setShareOpen(true)}
                className="flex h-9 items-center gap-2 rounded-lg border border-zinc-200 px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
              >
                <Share2 size={15} />
                <span className="hidden sm:inline">Share</span>
              </button>
            )}
          </div>
        </div>

        <EditorToolbar editor={editor} editable={editable} />
      </header>
      {saveStatus === "conflict" && (
        <div className="mx-auto mt-4 max-w-4xl px-4">
          <div className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-amber-900">
              Your changes were not saved because another editor updated this
              document. Reload to see the latest version. Your unsaved local
              changes will be lost.
            </p>

            <button
              onClick={() => window.location.reload()}
              className="shrink-0 rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-white"
            >
              Reload latest version
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mx-auto mt-4 max-w-4xl px-4">
          <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>

            <button
              onClick={() => setError("")}
              className="ml-4 text-xs underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {!editable && (
        <div className="mx-auto mt-4 max-w-4xl px-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            You have view-only access to this document.
          </div>
        </div>
      )}

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
        <div className="min-h-[75vh] rounded-xl border border-zinc-200 bg-white px-6 py-10 shadow-sm sm:px-14 sm:py-14">
          <EditorContent editor={editor} />
        </div>
      </main>

      {document.isOwner && (
        <ShareDialog
          documentId={documentId}
          open={shareOpen}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
