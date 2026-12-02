"use client";
import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { VirtualItem } from "@tanstack/react-virtual";
import { Note } from "@/lib/types";
import NoteCard from "./NoteCard";
import type { NoteCardView } from "./NoteCard";
import { Skeleton } from "../ui/skeleton";
import { Button } from "../ui/button";
import { createNote } from "@/lib/storage";
import { getNoteTags } from "@/lib/tag-syntax";
import { transitionPush } from "@/lib/view-transition";

type Props = {
  notes: Note[];
  orderBy: "newest" | "oldest";
  tagFilter: string;
  loading: boolean;
  view?: NoteCardView;
  selectedIds: Set<string>;
  onSelectionChange: (ids: Set<string>) => void;
  scrollRef?: React.RefObject<HTMLDivElement | null>;
};

const NotesList = React.memo(function NotesList({
  notes,
  orderBy,
  tagFilter,
  loading,
  view = "list",
  selectedIds,
  onSelectionChange,
  scrollRef,
}: Props) {
  const router = useRouter();

  const tagsCache = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const note of notes) m.set(note.id, getNoteTags(note));
    return m;
  }, [notes]);

  const { sortedNotes, orderedIds } = useMemo(() => {
    const filtered = notes.filter((note) => {
      const noteTags = tagsCache.get(note.id) ?? [];
      if (tagFilter === "all") return true;
      if (tagFilter === "untagged") return noteTags.length === 0;
      return noteTags.includes(tagFilter);
    });
    const pinned: Note[] = [];
    const rest: Note[] = [];
    for (const note of filtered) {
      const t = tagsCache.get(note.id) ?? [];
      if (t.includes("pin")) pinned.push(note);
      else rest.push(note);
    }
    rest.sort((a, b) => (orderBy === "newest" ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));
    const sorted = [...pinned, ...rest];
    return { sortedNotes: sorted, orderedIds: sorted.map((n) => n.id) };
  }, [notes, tagFilter, orderBy, tagsCache]);
  const selecting = selectedIds.size > 0;

  const lastAnchorRef = useRef<string | null>(null);

  const toggleSelect = useCallback(
    (id: string) => {
      const next = new Set(selectedIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      lastAnchorRef.current = id;
      onSelectionChange(next);
    },
    [selectedIds, onSelectionChange],
  );

  const rangeSelect = useCallback(
    (id: string) => {
      const anchor = lastAnchorRef.current;
      if (anchor && anchor !== id) {
        const from = orderedIds.indexOf(anchor);
        const to = orderedIds.indexOf(id);
        if (from !== -1 && to !== -1) {
          const next = new Set(selectedIds);
          for (let i = Math.min(from, to); i <= Math.max(from, to); i++) next.add(orderedIds[i]);
          onSelectionChange(next);
          return;
        }
      }
      toggleSelect(id);
    },
    [orderedIds, selectedIds, toggleSelect, onSelectionChange],
  );

  const handleCardSelect = useCallback(
    (id: string, shiftKey: boolean) => {
      if (shiftKey) rangeSelect(id);
      else toggleSelect(id);
    },
    [rangeSelect, toggleSelect],
  );

  useEffect(() => {
    if (!selecting) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      lastAnchorRef.current = null;
      onSelectionChange(new Set());
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selecting, onSelectionChange]);

  const navigateToNote = useCallback((id: string) => {
    transitionPush(router, `/note/${id}`);
  }, [router]);

  const handleNewNote = useCallback(async () => {
    const note = await createNote();
    transitionPush(router, `/note/${note.id}`);
  }, [router]);

  if (loading) {
    if (view === "grid") {
      return (
        <div className="grid grid-cols-2 gap-2 px-4 pb-3 sm:gap-3 sm:px-1 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="rounded-xl border border-border/50 bg-card p-3 sm:p-3.5">
              <Skeleton className="h-4 w-4/5 rounded-md" />
              <Skeleton className="mt-2 h-3 w-full rounded-md" />
              <Skeleton className="mt-1.5 h-3 w-2/3 rounded-md" />
              <Skeleton className="mt-4 h-2.5 w-24 rounded-md" />
            </div>
          ))}
        </div>
      );
    }
    if (view === "masonry") {
      return (
        <div className="columns-2 gap-2 px-4 pb-3 sm:gap-3 sm:px-1 lg:columns-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="mb-2 break-inside-avoid rounded-xl border border-border/50 bg-card p-3 sm:mb-3 sm:p-3.5">
              <Skeleton className="h-4 w-4/5 rounded-md" />
              <Skeleton className="mt-2 h-3 w-full rounded-md" />
              <Skeleton className="mt-1.5 h-3 w-5/6 rounded-md" />
              <Skeleton className="mt-1.5 h-3 w-2/3 rounded-md" />
              <Skeleton className="mt-4 h-2.5 w-24 rounded-md" />
            </div>
          ))}
        </div>
      );
    }
    return (
      <div className="flex flex-col">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="flex w-full items-center pb-0.5 sm:px-1 [content-visibility:auto] [contain-intrinsic-size:auto_52px]">
            {/* Desktop checkbox placeholder - matches NoteCard */}
            <div className="mr-1 hidden h-8 w-8 shrink-0 items-center justify-center sm:flex" aria-hidden="true">
              <div className="size-[18px] rounded-[5px]" />
            </div>
            <div className="flex min-w-0 w-full items-center justify-between gap-3 px-4 py-3.5 sm:rounded-xl sm:px-3 sm:py-2.5">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <Skeleton className="h-[14px] w-[min(16rem,55%)] rounded-sm sm:h-[13.5px]" />
              </div>
              <div className="ml-3 flex shrink-0 items-center justify-end gap-1 text-right sm:gap-2">
                <Skeleton className="hidden h-3 w-[6.25rem] rounded-sm sm:inline-block" />
                <Skeleton className="h-3 w-[7.5rem] rounded-sm" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (sortedNotes.length === 0) {
    // Notes exist but nothing matches the active filter/tag.
    if (notes.length > 0) {
      return (
        <div className="flex w-full items-center justify-center py-16 text-sm text-muted-foreground/60">
          No notes match this filter.
        </div>
      );
    }
    return (
      <div className="flex w-full flex-col items-center justify-center px-4 mt-30 text-center sm:mt-24 select-none">
        <h1 className="mb-4 text-3xl font-thin leading-tight tracking-tight text-foreground md:text-5xl text-balance ">
          Your{" "}
          <span className="bg-gradient-to-r from-primary via-purple-500 to-primary bg-[length:200%_auto] bg-clip-text text-transparent">
            privacy
          </span>
          -first
          <br className="block sm:hidden" />{" "}
          <span className="bg-gradient-to-r from-primary via-purple-500 to-primary bg-[length:200%_auto] bg-clip-text text-transparent">
            AI
          </span>{" "}
          <span className="bg-gradient-to-r from-primary via-purple-500 to-primary bg-[length:200%_auto]  bg-clip-text text-transparent">
            markdown
          </span>{" "}
          note editor
        </h1>
        <h2 className="absolute -bottom-8 md:-bottom-10 opacity-25 text-9xl md:text-[12rem] bg-gradient-to-b from-foreground to-transparent bg-clip-text text-transparent select-none">
          N0T3S
        </h2>

        <div className="flex flex-row items-center justify-center w-full gap-3 mt-2 sm:w-auto sm:flex-row">
          <Button variant="outline" onClick={() => transitionPush(router, "/help")} className="w-auto shadow-none">
            Help : ?
          </Button>
          <Button onClick={handleNewNote} className="w-auto transition-shadow sm:w-auto ">
            Create new Note : )
          </Button>
        </div>
      </div>
    );
  }

  if (view === "grid") {
    return (
      <div className="grid grid-cols-2 gap-2 px-4 pb-3 sm:gap-3 sm:px-1 lg:grid-cols-3">
        {sortedNotes.map((note) => (
          <NoteCard
            key={note.id}
            note={note}
            view="grid"
            onOpen={navigateToNote}
            selecting={selecting}
            selected={selectedIds.has(note.id)}
            onSelect={handleCardSelect}
          />
        ))}
      </div>
    );
  }

  if (view === "masonry") {
    return (
      <div className="columns-2 gap-2 px-4 pb-3 sm:gap-3 sm:px-1 lg:columns-3">
        {sortedNotes.map((note) => (
          <NoteCard
            key={note.id}
            note={note}
            view="masonry"
            onOpen={navigateToNote}
            selecting={selecting}
            selected={selectedIds.has(note.id)}
            onSelect={handleCardSelect}
          />
        ))}
      </div>
    );
  }

  // Virtualized list for smooth scrolling on large libraries.
  return (
    <VirtualizedNotesList
      notes={sortedNotes}
      selecting={selecting}
      selectedIds={selectedIds}
      onOpen={navigateToNote}
      onSelect={handleCardSelect}
      scrollRef={scrollRef}
    />
  );
});

function VirtualizedNotesList({
  notes,
  selecting,
  selectedIds,
  onOpen,
  onSelect,
  scrollRef,
}: {
  notes: Note[];
  selecting: boolean;
  selectedIds: Set<string>;
  onOpen: (id: string) => void;
  onSelect: (id: string, shiftKey: boolean) => void;
  scrollRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const rowVirtualizer = useVirtualizer({
    count: notes.length,
    getScrollElement: () => scrollRef?.current ?? null,
    estimateSize: () => 52,
    overscan: 8,
  });

  const items = rowVirtualizer.getVirtualItems();

  return (
    <div className="relative w-full max-w-full" style={{ height: rowVirtualizer.getTotalSize() }}>
      {items.map((virtualRow: VirtualItem) => {
        const note = notes[virtualRow.index];
        if (!note) return null;
        return (
          <div
            key={note.id}
            data-index={virtualRow.index}
            ref={rowVirtualizer.measureElement}
            className="absolute left-0 top-0 w-full pb-0.5"
            style={{ transform: `translateY(${virtualRow.start}px)` }}
          >
            <NoteCard
              note={note}
              onOpen={onOpen}
              selecting={selecting}
              selected={selectedIds.has(note.id)}
              onSelect={onSelect}
            />
          </div>
        );
      })}
    </div>
  );
}

export default NotesList;
