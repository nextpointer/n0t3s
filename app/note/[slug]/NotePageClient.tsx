"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSetAtom, useAtomValue, useAtom } from "jotai";
import { Button } from "@/components/ui/button";
import { NoteHeader } from "@/components/note/NoteHeader";
import { NoteTitle } from "@/components/note/NoteTitle";
import { NoteContent } from "@/components/note/NoteContent";
import { NoteActions } from "@/components/note/NoteActions";
import { TableOfContents } from "@/components/note/TableOfContents";
import { EditorOnboarding } from "@/components/note/EditorOnboarding";
import { EditWithAIDialog } from "@/components/dialogs/EditWithAIDialog";
import { DeleteDialog } from "@/components/dialogs/DeleteDialog";
import { SavePromptDialog } from "@/components/dialogs/SavePromptDialog";
import {
  pageLoadingAtom,
  allTagsAtom,
  initializeNoteAtom,
  discardEmptyNoteAtom,
  storageReadyAtom,
  zenMode,
  search,
  viewModeAtom,
} from "@/store/noteAtom";
import { getNote, getNotes } from "@/lib/storage";
import { getCachedNote, peekCachedNote } from "@/lib/note-cache";
import { getNoteTags } from "@/lib/tag-parse";
import { useNoteOperations } from "@/hooks/useNoteOperations";
import { Note } from "@/lib/types";
import { ExportDialog } from "@/components/dialogs/ExportDialog";
import { UseAIShortcuts } from "@/hooks/useAIshortcuts";
import { SolarIcon } from "@/lib/icons";
import toast from "react-hot-toast";
import { CommandMenu } from "@/components/CommandMenu";
import { isNoteTooLarge, MAX_NOTE_CHARS, formatCharLimit } from "@/lib/limits";

export default function Page() {
  // Get note ID from URL
  const params = useParams<{ slug: string }>();
  const id = params.slug;
  const router = useRouter();

  /**
   * Local state to hold loaded note
   * CRITICAL: This prevents race conditions by ensuring
   * component doesn't render until note is fully loaded
   */
  const [loadedNote, setLoadedNote] = useState<Note | null>(() =>
    id ? (peekCachedNote(id) ?? null) : null,
  );
  // The note currently open, read by the deferred discard cleanup.
  const activeNoteIdRef = useRef<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [searchOpen, setSearchOpen] = useAtom(search);
  const [notes, setNotes] = useState<Note[]>([]);
  const zen = useAtomValue(zenMode);

  // Read-only atoms
  const pageLoading = useAtomValue(pageLoadingAtom);
  const storageReady = useAtomValue(storageReadyAtom);

  // setters
  const setPageLoading = useSetAtom(pageLoadingAtom);
  const setAllTags = useSetAtom(allTagsAtom);
  const initializeNote = useSetAtom(initializeNoteAtom);
  const discardIfEmpty = useSetAtom(discardEmptyNoteAtom);
  const setViewMode = useSetAtom(viewModeAtom);

  // Initialize auto-save functionality
  const { save } = useNoteOperations();
  UseAIShortcuts();

  // Temporary notes clean themselves up - say so once when one opens.
  const tempNoticeFor = loadedNote?.expiresAt ? loadedNote.id : null;
  useEffect(() => {
    if (!tempNoticeFor) return;
    toast("Temporary note - it deletes itself in 24 hours", {
      id: `temp-${tempNoticeFor}`,
      icon: <SolarIcon icon="temp" className="size-4" />,
      duration: 4000,
    });
  }, [tempNoticeFor]);

  // The command palette's Save runs this event instead of importing the
  // hook again — route it to the real save so the ⌘S entry isn't a no-op.
  useEffect(() => {
    const onSave = () => void save();
    window.addEventListener("note:save", onSave);
    return () => window.removeEventListener("note:save", onSave);
  }, [save]);

  // for fetching the notes
  useEffect(() => {
    let cancelled = false;
    getNotes().then((allNotes) => {
      if (!cancelled) setNotes(allNotes);
    });
    return () => {
      cancelled = true;
    };
  }, [searchOpen]);

  useEffect(() => {
    // No initialization before the boot-time tag migration has landed: the
    // note about to load may be rewritten by it right now, and initializing
    // the editor mid-write hands the user pre-seed content whose autosave
    // would overwrite the migrated record and drop the note's legacy tags.
    if (!id || !storageReady) return;

    let cancelled = false;

    // A note created at /new (or opened earlier this session) is already in
    // memory. Show it on this tick instead of blanking the page for an
    // IndexedDB round-trip.
    const cached = getCachedNote(id);
    if (cached) {
      setViewMode("edit");
      initializeNote(cached);
      setLoadedNote(cached);
      setNotFound(false);
      setPageLoading(false);
    } else {
      setPageLoading(true);
      // This ensures conditional render shows loader
      setLoadedNote(null);
      setNotFound(false);
    }

    // Read this one record (cache-first) instead of scanning every note.
    getNote(id).then((foundNote) => {
      if (cancelled) return;
      if (!foundNote) {
        // Unknown/deleted id — stop spinning and say so.
        setNotFound(true);
        setPageLoading(false);
        return;
      }
      // The cached copy was already rendered above; re-initialising would
      // clobber anything typed while this resolved.
      if (!cached) {
        setViewMode("edit");
        initializeNote(foundNote);
        setLoadedNote(foundNote);
      }
      setPageLoading(false);
    });

    // Suggestions for the #autocomplete: inline tags plus the legacy field
    // (until the migration folds it into content). Not on the open path.
    getNotes().then((data) => {
      if (!cancelled) setAllTags(Array.from(new Set(data.flatMap((n) => getNoteTags(n)))));
    });

    return () => {
      cancelled = true;
    };
  }, [id, setPageLoading, initializeNote, setAllTags, setViewMode, storageReady]);

  /**
   * Every exit from this note (browser back, a palette jump, tag navigation)
   * leaves a note the user never wrote anything in behind. Discard it
   * silently — no toast, no save prompt.
   *
   * The cleanup runs before the note-load effect below re-initializes the
   * atoms for the next id, so on a note-to-note switch the atoms still hold
   * the note being abandoned, and passing the explicit id keeps the discard
   * from ever touching the newly opened note.
   */
  useEffect(() => {
    if (!id) return;
    activeNoteIdRef.current = id;
    return () => {
      if (activeNoteIdRef.current === id) activeNoteIdRef.current = null;
      // Defer by a microtask: React's dev double-invoke runs cleanup and then
      // the setup again, which would otherwise delete a freshly created note
      // right after it opens. Only discard if this note is still not open.
      queueMicrotask(() => {
        if (activeNoteIdRef.current !== id) void discardIfEmpty(id);
      });
    };
  }, [id, discardIfEmpty]);

  if (pageLoading || (!loadedNote && !notFound)) {
    return <div className="h-dvh w-full bg-background" aria-hidden="true" />;
  }

  if (notFound) {
    return (
      <div className="w-full h-[100dvh] flex flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-sm text-muted-foreground">
          This note no longer exists.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => router.push("/")}
        >
          Back to notes
        </Button>
      </div>
    );
  }

  const tooLarge = loadedNote ? isNoteTooLarge(loadedNote.content, loadedNote.title) : false;

  return (
    <div
      className={`page-enter relative w-full h-dvh flex flex-col p-4 gap-4 ${!zen ? "xl:w-5xl md:border-l-1 md:border-dashed" : "xl:w-[72rem]"}`}
    >
      {/* Note header with actions */}
      {!zen && <NoteHeader temp={!!loadedNote?.expiresAt} />}

      {/* Note title editor */}
      <NoteTitle temp={!!loadedNote?.expiresAt} />

      {/* Node Editor */}
      <div className="flex-1 min-h-0 overflow-y-auto pb-14 sm:pb-0">
        {tooLarge ? (
          <div className="flex h-full min-h-[40vh] flex-col items-center justify-center gap-2 px-4 text-center">
            <h2 className="text-base font-medium text-foreground">
              {loadedNote?.title?.trim() || "Untitled"}
            </h2>
            <p className="text-sm text-muted-foreground">
              Note is too large to open safely. Limit: {formatCharLimit(MAX_NOTE_CHARS)}.
            </p>
          </div>
        ) : (
          <NoteContent key={id} initialContent={loadedNote?.content ?? ""} />
        )}
      </div>

      {/* Footer actions (save, delete, etc.) */}
      <NoteActions save={save} />

      {/* Table of contents: right rail on wide screens, sheet on phones */}
      <TableOfContents />

      {/* First-visit editor hints */}
      {!tooLarge && <EditorOnboarding />}

      {/* Modal dialogs */}
      <CommandMenu
        open={!!searchOpen}
        openMode={searchOpen || undefined}
        setOpen={(open, mode) => setSearchOpen(open ? (mode ?? (searchOpen || "commands")) : false)}
        notes={notes}
        noteId={id}
      />
      <EditWithAIDialog />
      <DeleteDialog />
      <ExportDialog />
      <SavePromptDialog save={save} />
    </div>
  );
}
