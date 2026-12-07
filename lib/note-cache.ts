import type { Note } from "./types";

const MAX = 60;
const cache = new Map<string, Note>();
const pending = new Map<string, Promise<Note | undefined>>();

function touch(id: string, note: Note) {
  if (cache.has(id)) cache.delete(id);
  cache.set(id, note);
  while (cache.size > MAX) {
    const first = cache.keys().next().value;
    if (!first) break;
    cache.delete(first);
  }
}

export function getCachedNote(id: string): Note | undefined {
  const n = cache.get(id);
  if (!n) return undefined;
  // refresh LRU order
  touch(id, n);
  return n;
}

/** Reads without touching LRU order (safe in render). */
export function peekCachedNote(id: string): Note | undefined {
  return cache.get(id);
}

export function primeNoteCache(note: Note | undefined) {
  if (!note || !note.id) return;
  touch(note.id, note);
}

export function invalidateNoteCache(id: string) {
  cache.delete(id);
  pending.delete(id);
}

export function clearNoteCache() {
  cache.clear();
  pending.clear();
}

export async function prefetchNote(
  id: string,
  loader: (id: string) => Promise<Note | undefined>,
): Promise<Note | undefined> {
  const cached = cache.get(id);
  if (cached) return cached;
  const inflight = pending.get(id);
  if (inflight) return inflight;
  const req = loader(id)
    .then((note) => {
      if (note) touch(id, note);
      return note;
    })
    .finally(() => {
      pending.delete(id);
    });
  pending.set(id, req);
  return req;
}
