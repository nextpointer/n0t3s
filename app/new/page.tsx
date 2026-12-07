"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { addNote, buildNote, markNewNoteFlag, markNoteLibraryNonEmpty } from "@/lib/storage";
import { primeNoteCache } from "@/lib/note-cache";

/**
 * Fast note creation: the note is built and cached synchronously, then the
 * route changes on the same tick. The note page reads it from memory, so
 * nothing here waits on IndexedDB.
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
    // The library is no longer empty: returning home skips the landing
    // entrance and paints the list immediately.
    markNoteLibraryNonEmpty();
    router.replace(`/note/${note.id}`);

    // Persist right away, off the navigation path. This transaction is
    // created before any autosave one, so it can never land after newer edits.
    void addNote(note).catch(() => {});
  }, [router]);

  return <div className="h-dvh w-full bg-background" aria-hidden="true" />;
}
