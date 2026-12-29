"use client";

import { Search, Plus, LoaderCircle } from "lucide-react";

type DashboardHeaderProps = {
  search: string;
  onSearchChange: (value: string) => void;
  onCreateDocument: () => void;
  isCreating: boolean;
  title: string;
  description: string;
};

export default function DashboardHeader({
  search,
  onSearchChange,
  onCreateDocument,
  isCreating,
  title,
  description,
}: DashboardHeaderProps) {
  return (
    <header className="mb-8">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <p className="mb-2 text-sm text-zinc-400">Workspace</p>

          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            {title}
          </h1>

          <p className="mt-1 text-sm text-zinc-500">{description}</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search documents..."
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-zinc-400 sm:w-64"
            />
          </div>

          <button
            onClick={onCreateDocument}
            disabled={isCreating}
            className="flex h-10 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isCreating ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Plus size={17} />
            )}
            New document
          </button>
        </div>
      </div>
    </header>
  );
}
