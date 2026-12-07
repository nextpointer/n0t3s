"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { buildNote, markNewNoteFlag, markNoteLibraryNonEmpty } from "@/lib/storage";
import { primeNoteCache } from "@/lib/note-cache";

/**
 * Fast note creation: the note is built and cached synchronously, then the
 * route changes on the same tick. Nothing here waits on IndexedDB.
 *
 * The note is deliberately not written to disk yet. An untouched note has
 * nothing worth keeping, so it lives only in memory until the first edit is
 * saved (autosave or the save prompt) - reloading or closing the tab before
 * then leaves no empty "Untitled" note behind, and leaving the page discards
 * it via the note page's empty-note cleanup.
 */
export default function NewNotePage() {
  const router = useRouter();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const note = buildNote();
    // Warm the in-memory cache the note page reads from.
    primeNoteCache(note);
    markNewNoteFlag();
    // The user is in the note flow now: returning home skips the landing
    // entrance and paints the list immediately.
    markNoteLibraryNonEmpty();
    router.replace(`/note/${note.id}`);
  }, [router]);

  return <div className="h-dvh w-full bg-background" aria-hidden="true" />;
}
