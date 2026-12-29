"use client";

import { useEffect, useState } from "react";
import { X, Share2, Trash2, LoaderCircle, Users } from "lucide-react";

type Share = {
  id: string;
  permission: "VIEWER" | "EDITOR";
  user?: {
    name?: string;
    email?: string;
  };
};

type ShareDialogProps = {
  documentId: string;
  open: boolean;
  onClose: () => void;
};

function extractShares(payload: unknown): Share[] {
  if (Array.isArray(payload)) return payload as Share[];

  if (payload && typeof payload === "object") {
    const data = payload as Record<string, unknown>;

    if (Array.isArray(data.shares)) return data.shares as Share[];
    if (Array.isArray(data.data)) return data.data as Share[];
  }

  return [];
}

export default function ShareDialog({
  documentId,
  open,
  onClose,
}: ShareDialogProps) {
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState<"VIEWER" | "EDITOR">("VIEWER");
  const [shares, setShares] = useState<Share[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function loadShares() {
      try {
        const response = await fetch(`/api/documents/${documentId}/share`, {
          cache: "no-store",
        });

        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(payload.message || "Unable to load collaborators.");
        }

        if (!cancelled) {
          setShares(extractShares(payload));
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load collaborators.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadShares();

    return () => {
      cancelled = true;
    };
  }, [documentId, open]);

  async function handleShare(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email.trim()) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/documents/${documentId}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          permission,
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.message || "Unable to share document.");
      }

      setEmail("");
      setSuccess("Document sharing permissions updated.");

      const refreshResponse = await fetch(
        `/api/documents/${documentId}/share`,
        { cache: "no-store" },
      );

      const refreshPayload = await refreshResponse.json().catch(() => ({}));

      if (refreshResponse.ok) {
        setShares(extractShares(refreshPayload));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to share document.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRevoke(share: Share) {
    const emailAddress = share.user?.email;

    if (!emailAddress) return;

    const confirmed = window.confirm(
      `Remove ${emailAddress}'s access to this document?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/documents/${documentId}/share`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailAddress }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.message || "Unable to revoke access.");
      }

      setShares((current) => current.filter((item) => item.id !== share.id));
      setSuccess("Access removed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to revoke access.");
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dialog-title"
        className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100">
              <Share2 size={18} />
            </div>

            <div>
              <h2
                id="share-dialog-title"
                className="text-base font-semibold text-zinc-900"
              >
                Share document
              </h2>
              <p className="text-xs text-zinc-500">
                Invite people to collaborate.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6">
          <form onSubmit={handleShare}>
            <label className="mb-2 block text-sm font-medium text-zinc-700">
              Email address
            </label>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="colleague@example.com"
                className="h-10 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none placeholder:text-zinc-400 focus:border-zinc-400"
              />

              <select
                value={permission}
                onChange={(event) =>
                  setPermission(event.target.value as "VIEWER" | "EDITOR")
                }
                className="h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
              >
                <option value="VIEWER">Viewer</option>
                <option value="EDITOR">Editor</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60"
            >
              {submitting && (
                <LoaderCircle size={15} className="animate-spin" />
              )}
              Share
            </button>
          </form>

          {error && (
            <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {success && (
            <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
              {success}
            </p>
          )}

          <div className="mt-7">
            <div className="mb-3 flex items-center gap-2">
              <Users size={16} className="text-zinc-500" />
              <h3 className="text-sm font-semibold text-zinc-800">
                People with access
              </h3>
            </div>

            {loading ? (
              <div className="flex items-center gap-2 py-4 text-sm text-zinc-500">
                <LoaderCircle size={16} className="animate-spin" />
                Loading collaborators...
              </div>
            ) : shares.length === 0 ? (
              <p className="rounded-lg bg-zinc-50 p-4 text-sm text-zinc-500">
                This document has not been shared with anyone.
              </p>
            ) : (
              <div className="divide-y divide-zinc-100">
                {shares.map((share) => (
                  <div
                    key={share.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-800">
                        {share.user?.name ||
                          share.user?.email ||
                          "Collaborator"}
                      </p>
                      <p className="truncate text-xs text-zinc-500">
                        {share.user?.email}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-md bg-zinc-100 px-2 py-1 text-xs text-zinc-600">
                        {share.permission === "EDITOR" ? "Editor" : "Viewer"}
                      </span>

                      <button
                        onClick={() => void handleRevoke(share)}
                        className="rounded-md p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Remove access"
                        title="Remove access"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
