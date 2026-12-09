"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { allTagsAtom, storageReadyAtom, notesViewAtom, persistNotesView } from "@/store/noteAtom";
import { getNotes, createNote, deleteNote, HAS_NOTES_HINT_KEY } from "@/lib/storage";
import { getNoteTags } from "@/lib/tag-syntax";
import { Note } from "@/lib/types";
import { ModeToggle } from "@/components/Theme-Mode";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import NotesFilters, { type NotesOrder, type NotesView } from "@/components/note/NoteFilters";
import NotesList from "@/components/note/NoteList";
import { CommandMenu } from "@/components/CommandMenu";
import { Button, buttonVariants } from "@/components/ui/button";
import { SolarIcon } from "@/lib/icons";
import { StarIcon } from "@/components/ui/star";
import { transitionPush } from "@/lib/view-transition";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useIsPhone } from "@/hooks/use-is-phone";
import { cn } from "@/lib/utils";
import { CONFIRM_DIALOG } from "@/lib/dialog-styles";
import { LANDING_REVEAL } from "@/lib/landing-reveal";

/**
 * True only after `value` has stayed true for `delay` ms.
 *
 * IndexedDB usually answers in a few milliseconds, so painting skeletons (or
 * pulsing filter placeholders) immediately just flickers them in and out.
 * Holding them back until loading is genuinely slow keeps fast loads silent.
 */
function useDelayedFlag(value: boolean, delay: number): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!value) {
      setOn(false);
      return;
    }
    const timer = setTimeout(() => setOn(true), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return on;
}

export default function Home() {
  const router = useRouter();
  const setAllTags = useSetAtom(allTagsAtom);
  const isPhone = useIsPhone();
  // The list may render the content the tag migration is writing, so wait
  // for boot-time storage maintenance.
  const storageReady = useAtomValue(storageReadyAtom);

  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const showLoadingUi = useDelayedFlag(loading, 180);
  const [hasNotesHint, setHasNotesHint] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try { return localStorage.getItem(HAS_NOTES_HINT_KEY) === "1"; } catch { return false; }
  });
  const [orderBy, setOrderBy] = useState<NotesOrder | undefined>(undefined);
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [view, setView] = useAtom(notesViewAtom);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchMode, setSearchMode] = useState<"commands" | "notes">("notes");

  // Landing entrance. A tiny inline script (below) sets `data-landing-intro`
  // on <html> before the first paint, and CSS hides the chrome while it is
  // present - so the navbar is never painted and then yanked away. Here we
  // just drop the attribute once the sequence reaches the chrome, and the CSS
  // transition brings it in.
  useEffect(() => {
    const root = document.documentElement;
    if (!root.hasAttribute("data-landing-intro")) return;
    try {
      sessionStorage.setItem("n0t3s:landing-intro-played", "1");
    } catch {
      // sessionStorage unavailable - the intro may replay on reload.
    }
    const timer = setTimeout(() => root.removeAttribute("data-landing-intro"), LANDING_REVEAL.navbar);
    return () => clearTimeout(timer);
  }, []);

  const handleViewChange = useCallback(
    (v: NotesView) => {
      setView(v);
      persistNotesView(v);
    },
    [setView],
  );

  // Bulk selection (Notion-style): an empty set means normal browsing; any
  // entry turns the list into selection mode.
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const starIconRef = useRef<{ startAnimation: () => void; stopAnimation: () => void } | null>(null);

  // Single source of truth for re-reading the store, so the tag aggregation
  // after a delete matches the initial load exactly.
  const refreshNotes = useCallback(async () => {
    const allNotes = await getNotes();
    setNotes(allNotes);
    setLoading(false);
    const has = allNotes.length > 0;
    setHasNotesHint(has);
    try { localStorage.setItem(HAS_NOTES_HINT_KEY, has ? "1" : "0"); } catch { /* noop */ }
    setAllTags(
      Array.from(new Set(allNotes.flatMap((note) => getNoteTags(note)))),
    );
  }, [setAllTags]);

  // Initial load
  useEffect(() => {
    if (!storageReady) return;
    setLoading(true);
    void refreshNotes();
  }, [refreshNotes, storageReady]);

  const deleteSelected = useCallback(async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    const results = await Promise.all(ids.map((id) => deleteNote(id).then(() => true).catch(() => false)));
    const failed = results.filter((ok) => !ok).length;
    if (failed > 0) toast.error(`Couldn't delete ${failed} note${failed > 1 ? "s" : ""}`);
    setSelectedIds(new Set());
    await refreshNotes();
  }, [selectedIds, refreshNotes]);

  const allTags = useMemo(() => {
    return Array.from(new Set(notes.flatMap((note) => getNoteTags(note))));
  }, [notes]);

  const handleNewNote = useCallback(async () => {
    const note = await createNote();
    transitionPush(router, `/note/${note.id}`);
  }, [router]);

  const handleNewTempNote = useCallback(async () => {
    const note = await createNote("", { temp: true });
    transitionPush(router, `/note/${note.id}`);
  }, [router]);

  // Phone: hold the create button to create a temp note.
  const createHoldRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const createLongPressRef = useRef(false);
  const clearCreateHold = useCallback(() => {
    if (createHoldRef.current) {
      clearTimeout(createHoldRef.current);
      createHoldRef.current = null;
    }
  }, []);
  useEffect(() => clearCreateHold, [clearCreateHold]);

  const selectedCount = selectedIds.size;

  const visibleIds = useMemo(() => {
    const tagsOf = (note: Note) => getNoteTags(note);
    const filtered = notes.filter((note) => {
      const t = tagsOf(note);
      if (tagFilter === "all") return true;
      if (tagFilter === "untagged") return t.length === 0;
      return t.includes(tagFilter);
    });
    const pinned = filtered.filter((n) => tagsOf(n).includes("pin"));
    const rest = filtered
      .filter((n) => !tagsOf(n).includes("pin"))
      .sort((a, b) => (orderBy === "newest" ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));
    return [...pinned, ...rest].map((n) => n.id);
  }, [notes, tagFilter, orderBy]);

  const selectAllVisible = useCallback(() => setSelectedIds(new Set(visibleIds)), [visibleIds]);
  const selectNone = useCallback(() => setSelectedIds(new Set()), []);

  return (
    <>
      {/* Runs during HTML parsing, before the first paint: on a true landing
          the chrome is hidden from the very first frame (no flash), and the
          attribute is dropped later in the reveal. Returning visitors with
          notes keep their chrome instantly. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(localStorage.getItem('${HAS_NOTES_HINT_KEY}')!=='1'&&!sessionStorage.getItem('n0t3s:landing-intro-played'))document.documentElement.setAttribute('data-landing-intro','')}catch(e){}`,
        }}
      />
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden">
        <div className="relative mx-auto flex h-full w-full max-w-3xl flex-col px-4 pb-2 pt-4 sm:px-6 sm:pt-6">
          {/* Side dotted rails: their own layer so they can fade in with the
              chrome instead of being painted instantly. */}
          <div
            aria-hidden="true"
            className="landing-chrome pointer-events-none absolute inset-0 hidden border-x border-dashed border-border/60 md:block"
          />
          {/* Header */}
          <div className="landing-chrome -mx-4 flex shrink-0 items-center justify-between gap-3 border-b border-dashed border-border/60 px-4 pb-4 sm:-mx-6 sm:px-6 sm:pb-6">
            <h1 className="text-2xl font-semibold tracking-tight">
              N0T3S
            </h1>
            <div className="flex items-center gap-2">
              <ModeToggle />
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-xl"
                asChild
                aria-label="Project on GitHub"
                title="Project on GitHub"
              >
                <Link
                  href="https://github.com/nextpointer/n0t3s?tab=readme-ov-file#-n0t3s"
                  target="_blank"
                  rel="noopener noreferrer"
                  onMouseEnter={() => starIconRef.current?.startAnimation()}
                  onMouseLeave={() => starIconRef.current?.stopAnimation()}
                >
                  <StarIcon ref={starIconRef} size={16} className="text-yellow-400" aria-hidden="true" />
                </Link>
              </Button>
              {isPhone ? (
                <Button
                  onClick={() => {
                    if (createLongPressRef.current) {
                      createLongPressRef.current = false;
                      return;
                    }
                    void handleNewNote();
                  }}
                  onPointerDown={(e) => {
                    if (e.pointerType !== "touch") return;
                    clearCreateHold();
                    createLongPressRef.current = false;
                    createHoldRef.current = setTimeout(() => {
                      createHoldRef.current = null;
                      createLongPressRef.current = true;
                      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
                        try {
                          navigator.vibrate(12);
                        } catch {
                          /* noop */
                        }
                      }
                      void handleNewTempNote();
                    }, 450);
                  }}
                  onPointerUp={clearCreateHold}
                  onPointerCancel={clearCreateHold}
                  onPointerLeave={clearCreateHold}
                  onContextMenu={(e) => {
                    if (createLongPressRef.current || createHoldRef.current) e.preventDefault();
                  }}
                  className="h-9 rounded-xl px-3"
                  aria-label="New note (hold for temp note)"
                  title="New note (hold for temp note)"
                  style={{ WebkitTouchCallout: "none" }}
                >
                  <SolarIcon icon="add" className="size-4" />
                </Button>
              ) : (
                <div className="flex items-center">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => void handleNewTempNote()}
                    className="h-9 w-9 rounded-l-xl rounded-r-none border-r-0"
                    aria-label="New temp note"
                    title="New temp note (24h)"
                  >
                    <SolarIcon icon="temp" className="size-4" />
                  </Button>
                  <Button
                    onClick={handleNewNote}
                    size="icon"
                    className="h-9 w-9 rounded-l-none rounded-r-xl"
                    aria-label="New note"
                    title="New note"
                  >
                    <SolarIcon icon="add" className="size-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Search + filters */}
          {loading ? (
            hasNotesHint && showLoadingUi ? (
              <div className="mt-8 flex w-full shrink-0 items-center gap-2 sm:mt-12">
                <NotesFilters
                  loading
                  allTags={allTags}
                  orderBy={orderBy}
                  setOrderBy={setOrderBy}
                  tagFilter={tagFilter}
                  setTagFilter={setTagFilter}
                  openPalette={(mode) => {
                    setSearchMode(mode);
                    setSearchOpen(true);
                  }}
                  view={view}
                  setView={handleViewChange}
                />
              </div>
            ) : (
              <div className="mt-8 sm:mt-12" />
            )
          ) : notes.length > 0 ? (
            <div className="mt-8 flex w-full shrink-0 items-center gap-2 sm:mt-12">
              <NotesFilters
                loading={false}
                allTags={allTags}
                orderBy={orderBy}
                setOrderBy={setOrderBy}
                tagFilter={tagFilter}
                setTagFilter={setTagFilter}
                openPalette={(mode) => {
                  setSearchMode(mode);
                  setSearchOpen(true);
                }}
                view={view}
                setView={handleViewChange}
              />
            </div>
          ) : null}

          <CommandMenu
            open={searchOpen}
            openMode={searchMode}
            setOpen={(open, mode) => {
              if (mode) setSearchMode(mode);
              setSearchOpen(open);
            }}
            notes={notes}
            noteId={null}
          />

          {/* Notes list */}
          <div
            ref={listScrollRef}
            className={cn(
              "min-h-0 flex-1 overflow-y-auto -mx-4 px-0 sm:mx-0 sm:px-0",
              "mt-4",
              // Scroll still works with wheel/touch; the bar itself is hidden.
              "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
            )}
          >
            {loading && !showLoadingUi ? null : (
              <NotesList
                notes={notes}
                orderBy={orderBy}
                tagFilter={tagFilter}
                loading={loading}
                view={view}
                selectedIds={selectedIds}
                onSelectionChange={setSelectedIds}
                scrollRef={listScrollRef}
              />
            )}
          </div>
        </div>

        {/* Bulk actions */}
        {selectedCount > 0 && (
          <div
            className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex w-auto max-w-md items-center justify-between gap-2 rounded-2xl border border-border/60 bg-popover px-3 py-2.5 animate-in fade-in slide-in-from-bottom-4 duration-200 sm:inset-x-auto sm:left-1/2 sm:w-max sm:max-w-[calc(100vw-2rem)] sm:-translate-x-1/2 sm:justify-start sm:px-3"
            role="region"
            aria-label="Bulk actions"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary/12 px-1.5 text-[11px] font-semibold text-foreground/80 tabular-nums">
                {selectedCount}
              </span>
              <span className="text-xs font-medium text-foreground/80 whitespace-nowrap">selected</span>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="size-8 rounded-xl text-muted-foreground hover:text-foreground" onClick={selectAllVisible} aria-label="Select all" title="Select all">
                <SolarIcon icon="selectAll" className="size-4" />
              </Button>
              <Button variant="ghost" size="icon" className="size-8 rounded-xl text-muted-foreground hover:text-foreground" onClick={selectNone} aria-label="Select none" title="Select none">
                <SolarIcon icon="selectNone" className="size-4" />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" className="h-8 rounded-xl px-3 text-xs">
                    <SolarIcon icon="delete" className="size-3.5 mr-1" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className={CONFIRM_DIALOG.content}>
                  <AlertDialogHeader>
                    <AlertDialogTitle className={CONFIRM_DIALOG.title}>
                      Permanently delete{" "}
                      {selectedCount === 1 ? "1 note" : `${selectedCount} notes`}
                      ?
                    </AlertDialogTitle>
                    <AlertDialogDescription className={CONFIRM_DIALOG.description}>
                      This removes them from this device&apos;s storage — the
                      notes and their &quot;#&quot;tags are gone for good and
                      cannot be recovered.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className={CONFIRM_DIALOG.footer}>
                    <AlertDialogCancel className={CONFIRM_DIALOG.cancel}>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className={cn(buttonVariants({ variant: "destructive" }), CONFIRM_DIALOG.confirm)}
                      onClick={() => void deleteSelected()}
                    >
                      <SolarIcon icon="delete" className="size-3.5" />
                      Delete {selectedCount === 1 ? "note" : `${selectedCount} notes`}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
