"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SolarIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { ArrowUpDown, Funnel } from "lucide-react";

export type NotesView = "list" | "grid" | "masonry";
export type NotesOrder = "newest" | "oldest" | "title-asc" | "title-desc" | "chars-desc" | "chars-asc";

function ViewIcon({ view, className }: { view: NotesView; className?: string }) {
  if (view === "list") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden="true">
        <path d="M8 6h13M8 12h13M8 18h13" />
        <circle cx="3.5" cy="6" r="1.25" fill="currentColor" stroke="none" />
        <circle cx="3.5" cy="12" r="1.25" fill="currentColor" stroke="none" />
        <circle cx="3.5" cy="18" r="1.25" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (view === "grid") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="5.5" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="9" rx="1.5" />
      <rect x="3.5" y="12" width="7" height="8.5" rx="1.5" />
      <rect x="13.5" y="15.5" width="7" height="5" rx="1.5" />
    </svg>
  );
}

const VIEW_OPTIONS: { id: NotesView; label: string }[] = [
  { id: "list", label: "List view" },
  { id: "grid", label: "Grid view" },
  { id: "masonry", label: "Masonry view" },
];

type Props = {
  loading: boolean;
  allTags: string[];
  orderBy?: NotesOrder;
  setOrderBy: (v: NotesOrder) => void;
  tagFilter: string;
  setTagFilter: (v: string) => void;
  openPalette: (mode: "commands" | "notes") => void;
  view: NotesView;
  setView: (v: NotesView) => void;
};

const NotesFilters = React.memo(function NotesFilters({
  loading,
  allTags,
  orderBy,
  setOrderBy,
  tagFilter,
  setTagFilter,
  openPalette,
  view,
  setView,
}: Props) {
  const mod = "⌘";
  if (loading)
    return (
      <>
        <div className="flex w-full items-center gap-2 sm:hidden">
          <div className="h-9 min-w-0 flex-1 rounded-full bg-muted animate-pulse" />
          <div className="h-9 w-9 shrink-0 rounded-full bg-muted animate-pulse" />
          <div className="h-9 w-9 shrink-0 rounded-full bg-muted animate-pulse" />
          <div className="h-9 w-9 shrink-0 rounded-full bg-muted animate-pulse" />
          <div className="h-9 w-[5.75rem] shrink-0 rounded-full bg-muted animate-pulse" />
        </div>
        <div className="hidden w-full items-center gap-2 sm:flex">
          <div className="h-9 min-w-0 flex-1 rounded-full bg-muted animate-pulse" />
          <div className="h-9 w-[5.25rem] shrink-0 rounded-full bg-muted animate-pulse" />
          <div className="h-9 min-w-0 flex-1 rounded-full bg-muted animate-pulse" />
          <div className="h-9 min-w-0 flex-1 rounded-full bg-muted animate-pulse" />
          <div className="h-9 w-[7.25rem] shrink-0 rounded-full bg-muted animate-pulse" />
        </div>
      </>
    );

  const viewGroup = (
    <div className="flex h-9 shrink-0 items-center gap-0.5 rounded-full bg-foreground/[0.05] p-1 dark:bg-foreground/[0.07]" role="group" aria-label="View mode">
      {VIEW_OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => setView(opt.id)}
          aria-label={opt.label}
          aria-pressed={view === opt.id}
          title={opt.label}
          className={cn(
            "flex h-full w-7 items-center justify-center rounded-full transition-colors sm:w-8",
            view === opt.id
              ? "bg-background text-foreground dark:bg-foreground/[0.12]"
              : "text-muted-foreground/60 hover:bg-foreground/[0.04] hover:text-foreground",
          )}
        >
          <ViewIcon view={opt.id} className="size-[15px] sm:size-4" />
        </button>
      ))}
    </div>
  );

  return (
    <>
      {/* Phone: filters on the left, command palette then search on the right */}
      <div className="flex w-full items-center gap-2 sm:hidden">
        <Select value={tagFilter} onValueChange={setTagFilter}>
          <SelectTrigger
            aria-label="Filter by tag"
            title="Filter by tag"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground/[0.05] p-1 text-foreground/70 shadow-none hover:bg-foreground/[0.08] dark:bg-foreground/[0.07] dark:hover:bg-foreground/[0.1] [&>svg:last-child]:hidden"
          >
            <Funnel className="size-[15px]" aria-hidden="true" />
          </SelectTrigger>
          <SelectContent className="shadow-none">
            <SelectItem value="all">All tags</SelectItem>
            <SelectItem value="untagged">Untagged</SelectItem>
            {allTags.map((tag) => (
              <SelectItem key={tag} value={tag}>
                {tag}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={orderBy}
          onValueChange={(v) => setOrderBy(v as NotesOrder)}
        >
          <SelectTrigger
            aria-label="Sort by"
            title="Sort by"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground/[0.05] p-1 text-foreground/70 shadow-none hover:bg-foreground/[0.08] dark:bg-foreground/[0.07] dark:hover:bg-foreground/[0.1] [&>svg:last-child]:hidden"
          >
            <ArrowUpDown className="size-[15px]" aria-hidden="true" />
          </SelectTrigger>
          <SelectContent className="shadow-none">
            <SelectGroup>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="title-asc">Title A–Z</SelectItem>
              <SelectItem value="title-desc">Title Z–A</SelectItem>
              <SelectItem value="chars-desc">Most characters</SelectItem>
              <SelectItem value="chars-asc">Least characters</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        {viewGroup}

        <div className="ml-auto flex flex-1 items-center gap-2">
          <Button
            onClick={() => openPalette("commands")}
            variant="ghost"
            className="h-9 w-9 shrink-0 justify-center rounded-full border-0 bg-foreground/[0.05] px-0 text-foreground/75 shadow-none hover:bg-foreground/[0.08] dark:bg-foreground/[0.07] dark:hover:bg-foreground/[0.1]"
            aria-label="Command palette"
            title={`Command palette (${mod}P)`}
          >
            <SolarIcon icon="command" className="size-4 shrink-0" />
          </Button>
          <Button
            onClick={() => openPalette("notes")}
            variant="ghost"
            className="h-9 min-w-0 flex-1 justify-center rounded-full border-0 bg-foreground/[0.05] px-0 text-foreground/75 shadow-none hover:bg-foreground/[0.08] dark:bg-foreground/[0.07] dark:hover:bg-foreground/[0.1]"
            aria-label="Search notes"
            title={`Search notes (${mod}O)`}
          >
            <SolarIcon icon="search" className="size-4 shrink-0" />
          </Button>
        </div>
      </div>

      {/* Desktop/tablet */}
      <div className="hidden w-full items-center gap-2 sm:flex">
        <Button
          onClick={() => openPalette("commands")}
          variant="ghost"
          className="h-9 shrink-0 justify-center gap-2 rounded-full border-0 bg-foreground/[0.05] px-4 text-foreground/75 shadow-none hover:bg-foreground/[0.08] dark:bg-foreground/[0.07] dark:hover:bg-foreground/[0.1]"
          aria-label="Command palette"
          title={`Command palette (${mod}P)`}
        >
          <SolarIcon icon="command" className="size-4 shrink-0" />
          <kbd className="rounded-md bg-foreground/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {mod}P
          </kbd>
        </Button>
        <Button
          onClick={() => openPalette("notes")}
          variant="ghost"
          className="h-9 min-w-0 flex-1 justify-start gap-2 rounded-full border-0 bg-foreground/[0.05] px-3.5 shadow-none hover:bg-foreground/[0.08] dark:bg-foreground/[0.07] dark:hover:bg-foreground/[0.1]"
          aria-label="Search notes"
          title={`Search notes (${mod}O)`}
        >
          <SolarIcon icon="search" className="size-4 shrink-0" />
          <span className="text-sm text-muted-foreground">Search</span>
          <kbd className="ml-auto rounded-md bg-foreground/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {mod}O
          </kbd>
        </Button>

        <Select value={tagFilter} onValueChange={setTagFilter}>
          <SelectTrigger className="h-9 min-w-0 flex-1 rounded-full px-3 text-sm [&>svg]:size-3.5 [&>svg]:opacity-50">
            <SelectValue placeholder="Tags" />
          </SelectTrigger>
          <SelectContent className="shadow-none">
            <SelectItem value="all">All tags</SelectItem>
            <SelectItem value="untagged">Untagged</SelectItem>
            {allTags.map((tag) => (
              <SelectItem key={tag} value={tag}>
                {tag}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={orderBy}
          onValueChange={(v) => setOrderBy(v as NotesOrder)}
        >
          <SelectTrigger className="h-9 min-w-0 flex-1 rounded-full px-3 text-sm [&>svg]:size-3.5 [&>svg]:opacity-50">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent className="shadow-none">
            <SelectGroup>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="title-asc">Title A–Z</SelectItem>
              <SelectItem value="title-desc">Title Z–A</SelectItem>
              <SelectItem value="chars-desc">Most characters</SelectItem>
              <SelectItem value="chars-asc">Least characters</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        <div className="flex h-10 shrink-0 items-center gap-0.5 rounded-full bg-foreground/[0.05] p-1 dark:bg-foreground/[0.07] p-1" role="group" aria-label="View mode">
          {VIEW_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setView(opt.id)}
              aria-label={opt.label}
              aria-pressed={view === opt.id}
              title={opt.label}
              className={cn(
                "flex h-full w-8 items-center justify-center rounded-full transition-colors",
                view === opt.id
                  ? "bg-background text-foreground dark:bg-foreground/[0.12]"
                  : "text-muted-foreground/60 hover:bg-foreground/[0.04] hover:text-foreground",
              )}
            >
              <ViewIcon view={opt.id} className="size-4" />
            </button>
          ))}
        </div>
      </div>
    </>
  );
});

export default NotesFilters;
