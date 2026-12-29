"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, AlertCircle, RefreshCw } from "lucide-react";

import DashboardSidebar from "@/components/dashboard/dashboard-sidebar";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import DocumentCard, {
  type DocumentItem,
} from "@/components/dashboard/document-card";
import EmptyDocuments from "@/components/dashboard/empty-documents";
import LogoutButton from "@/components/logout-button";

type View = "all" | "shared";

function extractDocuments(payload: unknown): DocumentItem[] {
  if (Array.isArray(payload)) {
    return payload as DocumentItem[];
  }

  if (payload && typeof payload === "object") {
    const data = payload as Record<string, unknown>;

    if (Array.isArray(data.documents)) {
      return data.documents as DocumentItem[];
    }

    if (Array.isArray(data.data)) {
      return data.data as DocumentItem[];
    }
  }

  return [];
}

function extractCreatedDocument(payload: unknown): DocumentItem | null {
  if (!payload || typeof payload !== "object") return null;

  const data = payload as Record<string, unknown>;
  const document = data.document ?? data.data ?? data;

  if (
    document &&
    typeof document === "object" &&
    "id" in document &&
    typeof document.id === "string"
  ) {
    return document as DocumentItem;
  }

  return null;
}

export default function DashboardPage() {
  const router = useRouter();

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [activeView, setActiveView] = useState<View>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");

  const fetchDocuments = useCallback(async () => {
    try {
      const response = await fetch("/api/documents", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.message || "Unable to load your documents.");
      }

      setDocuments(extractDocuments(payload));
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading documents.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    void (async () => {
      try {
        const response = await fetch("/api/documents", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });

        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(payload.message || "Unable to load your documents.");
        }

        setDocuments(extractDocuments(payload));
        setError("");
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading documents.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();

    return () => controller.abort();
  }, []);

  async function handleRefresh() {
    setLoading(true);
    await fetchDocuments();
  }

  async function handleCreateDocument() {
    if (isCreating) return;

    setIsCreating(true);
    setError("");

    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: "Untitled document",
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.message || "Unable to create document.");
      }

      const document = extractCreatedDocument(payload);

      if (!document) {
        throw new Error(
          "The document was created, but the API did not return its ID.",
        );
      }

      router.push(`/documents/${document.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create document.",
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleDeleteDocument(id: string) {
    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.message || "Unable to delete document.");
      }

      setDocuments((current) =>
        current.filter((document) => document.id !== id),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete document.",
      );
      throw err;
    }
  }

  const ownedDocuments = useMemo(
    () => documents.filter((document) => document.isOwner),
    [documents],
  );

  const sharedDocuments = useMemo(
    () => documents.filter((document) => !document.isOwner),
    [documents],
  );

  const visibleDocuments = useMemo(() => {
    const source = activeView === "all" ? ownedDocuments : sharedDocuments;

    const query = search.trim().toLowerCase();

    if (!query) return source;

    return source.filter((document) =>
      document.title.toLowerCase().includes(query),
    );
  }, [activeView, ownedDocuments, sharedDocuments, search]);

  const pageTitle = activeView === "all" ? "My Documents" : "Shared with me";

  const pageDescription =
    activeView === "all"
      ? "Create, organize and manage your documents."
      : "Documents other people have shared with you.";

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-900 md:flex">
      <DashboardSidebar
        activeView={activeView}
        onViewChange={setActiveView}
        onCreateDocument={handleCreateDocument}
        ownedCount={ownedDocuments.length}
        sharedCount={sharedDocuments.length}
      />

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-10">
          <div className="mb-8 flex justify-end">
            <LogoutButton />
          </div>

          <DashboardHeader
            title={pageTitle}
            description={pageDescription}
            search={search}
            onSearchChange={setSearch}
            onCreateDocument={handleCreateDocument}
            isCreating={isCreating}
          />

          {error && (
            <div className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <div className="flex items-center gap-2">
                <AlertCircle size={17} />
                {error}
              </div>

              <button
                onClick={() => setError("")}
                className="text-xs font-medium underline"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-800">
                {activeView === "all" ? "Your documents" : "Shared documents"}
              </h2>

              <p className="mt-1 text-xs text-zinc-400">
                {loading
                  ? "Loading documents..."
                  : `${visibleDocuments.length} ${
                      visibleDocuments.length === 1 ? "document" : "documents"
                    }`}
              </p>
            </div>

            <button
              onClick={handleRefresh}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50"
            >
              {loading ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <RefreshCw size={14} />
              )}
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="h-48 animate-pulse rounded-xl border border-zinc-200 bg-white p-5"
                >
                  <div className="h-10 w-10 rounded-lg bg-zinc-100" />
                  <div className="mt-7 h-4 w-2/3 rounded bg-zinc-100" />
                  <div className="mt-3 h-3 w-1/3 rounded bg-zinc-100" />
                </div>
              ))}
            </div>
          ) : visibleDocuments.length === 0 ? (
            <EmptyDocuments
              isSearching={search.trim().length > 0}
              isSharedView={activeView === "shared"}
              onCreateDocument={handleCreateDocument}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleDocuments.map((document) => (
                <DocumentCard
                  key={document.id}
                  document={document}
                  onOpen={(id) => router.push(`/documents/${id}`)}
                  onDelete={handleDeleteDocument}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
