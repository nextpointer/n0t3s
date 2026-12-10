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
import { ArrowUpDown } from "lucide-react";
import { FilterIcon } from "@/components/icons/BrandIcons";
import { cn } from "@/lib/utils";

export type NotesView = "list" | "grid" | "masonry";
export type NotesOrder = "newest" | "oldest" | "title-asc" | "title-desc" | "chars-desc" | "chars-asc";

function ViewIcon({ view, className }: { view: NotesView; className?: string }) {
  const icon = view === "list" ? "viewList" : view === "grid" ? "viewGrid" : "viewMasonry";
  return <SolarIcon icon={icon} className={className} />;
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


  const viewIndex = Math.max(0, VIEW_OPTIONS.findIndex((o) => o.id === view));
  const viewGroup = (
    <div className="relative flex h-9 shrink-0 items-center gap-0.5 rounded-full bg-foreground/[0.05] p-1 dark:bg-foreground/[0.07]" role="group" aria-label="View mode">
      {/* One circle glides to the chosen option - transform only, no layout. */}
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-1 left-1 top-1 w-7 rounded-full bg-background transition-transform duration-200 ease-out will-change-transform motion-reduce:transition-none dark:bg-foreground/[0.12]"
        style={{ transform: `translateX(calc(${viewIndex} * (100% + 0.125rem)))` }}
      />
      {VIEW_OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => setView(opt.id)}
          aria-label={opt.label}
          aria-pressed={view === opt.id}
          title={opt.label}
          className={cn(
            "relative z-10 flex h-full w-7 items-center justify-center rounded-full",
            view === opt.id ? "text-foreground" : "text-muted-foreground/60 hover:text-foreground",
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
            <FilterIcon size={15} />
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
            <SolarIcon icon="command" className="size-[14px] shrink-0 opacity-70" />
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
          <SolarIcon icon="command" className="size-[14px] shrink-0 opacity-70" />
          <kbd className="inline-flex h-[18px] items-center justify-center rounded-md bg-foreground/[0.06] px-1.5 font-mono text-[10px] leading-none text-muted-foreground">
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
          <kbd className="ml-auto inline-flex h-[18px] items-center justify-center rounded-md bg-foreground/[0.06] px-1.5 font-mono text-[10px] leading-none text-muted-foreground">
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

        {viewGroup}
      </div>
    </>
  );
});

export default NotesFilters;
