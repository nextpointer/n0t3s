import { Note } from "./types";
import { dbGetAll, dbPut, dbDelete, dbGet } from "./db";
import { extractTags, legacyTagToToken } from "./tag-syntax";
import { getCachedNote, invalidateNoteCache, prefetchNote, primeNoteCache } from "./note-cache";

// All functions are now async — non-blocking main thread

/**
 * The `notes` object store also holds app settings as `{ id, value }` records
 * (autoSave, zenMode, toolbarEnabled, …). A raw `getAll()` therefore returns
 * settings alongside real notes, which made them render in the note list as
 * untitled "Invalid Date" entries and crash the editor when opened.
 *
 * Shape-check rather than blacklist ids, so any future setting record is
 * filtered out too.
 */
function isNote(record: unknown): record is Note {
  if (!record || typeof record !== "object") return false;
  const n = record as Partial<Note>;
  return (
    typeof n.id === "string" &&
    typeof n.title === "string" &&
    typeof n.content === "string" &&
    typeof n.createdAt === "number"
  );
}

export async function getNotes(): Promise<Note[]> {
  try {
    const records = await dbGetAll<unknown>();
    const notes = records.filter(isNote);
    const expired = notes.filter((n) => isExpiredTemp(n));
    if (expired.length > 0) {
      // Only delete notes explicitly marked temporary and expired.
      await Promise.all(expired.map((n) => { invalidateNoteCache(n.id); return dbDelete(n.id).catch(() => {}); }));
      const expiredIds = new Set(expired.map((n) => n.id));
      const alive = notes.filter((n) => !expiredIds.has(n.id));
      for (const n of alive) primeNoteCache(n);
      return alive;
    }
    for (const n of notes) primeNoteCache(n);
    return notes;
  } catch {
    return [];
  }
}

export async function saveNotes(notes: Note[]): Promise<void> {
  for (const note of notes) {
    if (isNote(note)) await dbPut(note);
  }
}

export async function addNote(note: Note): Promise<void> {
  const n = normalizeNote(note);
  await dbPut(n);
  primeNoteCache(n);
}

export async function updateNote(updatedNote: Note): Promise<void> {
  const n = normalizeNote(updatedNote);
  await dbPut(n);
  primeNoteCache(n);
}

/**
 * A brand new note starts with nothing: empty title, empty body. The title
 * input takes focus so the first keystroke is the title, and Enter drops
 * straight into the body. Empty titles render as "Untitled" wherever notes
 * are listed.
 */
export const NEW_NOTE_CONTENT = "";

/** Set when a note is created, consumed once by the note page. */
const NEW_NOTE_FLAG = "n0t3s:new-note";

/**
 * Cached "does the library have notes" hint, read by the home page before
 * IndexedDB loads so it can skip the landing entrance on a return visit.
 */
export const HAS_NOTES_HINT_KEY = "n0t3s:has-notes";

/** Keeps the home page's landing gate honest when a note is created elsewhere. */
export function markNoteLibraryNonEmpty(): void {
  try {
    localStorage.setItem(HAS_NOTES_HINT_KEY, "1");
  } catch {
    // localStorage unavailable — the hint simply stays unknown.
  }
}

export const TEMP_NOTE_MS = 24 * 60 * 60 * 1000;

/**
 * Builds a brand new note in memory without touching storage. Callers that
 * navigate immediately can cache it, go, and persist afterwards.
 */
export function buildNote(title = "", opts?: { temp?: boolean }): Note {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    title,
    content: NEW_NOTE_CONTENT,
    tags: [],
    createdAt: now,
    updatedAt: now,
    ...(opts?.temp ? { expiresAt: now + TEMP_NOTE_MS } : {}),
  };
}

/** Same-tab signal telling the note page to focus/select the title. */
export function markNewNoteFlag(): void {
  try {
    sessionStorage.setItem(NEW_NOTE_FLAG, "1");
  } catch {
    // sessionStorage unavailable — the note simply opens without pre-select.
  }
}

export async function createNote(
  title = "",
  opts?: { temp?: boolean },
): Promise<Note> {
  const note = buildNote(title, opts);
  await addNote(note);
  markNewNoteFlag();
  markNoteLibraryNonEmpty();
  return note;
}

export function consumeNewNoteFlag(): boolean {
  try {
    const set = sessionStorage.getItem(NEW_NOTE_FLAG) === "1";
    sessionStorage.removeItem(NEW_NOTE_FLAG);
    return set;
  } catch {
    return false;
  }
}

export async function deleteNote(id: string): Promise<void> {
  await dbDelete(id);
  invalidateNoteCache(id);
}

export async function getNote(id: string): Promise<Note | undefined> {
  const cached = getCachedNote(id);
  if (cached) {
    if (isExpiredTemp(cached)) {
      invalidateNoteCache(id);
      await dbDelete(id).catch(() => {});
      return undefined;
    }
    return cached;
  }
  const record = await dbGet<unknown>(id);
  if (!isNote(record)) return undefined;
  if (isExpiredTemp(record)) {
    await dbDelete(id).catch(() => {});
    return undefined;
  }
  primeNoteCache(record);
  return record;
}

export function prefetchNoteById(id: string) {
  return prefetchNote(id, async (noteId) => {
    const record = await dbGet<unknown>(noteId);
    if (!isNote(record)) return undefined;
    if (isExpiredTemp(record)) {
      await dbDelete(noteId).catch(() => {});
      return undefined;
    }
    return record;
  });
}

function isExpiredTemp(record: unknown): record is Note & { expiresAt: number } {
  if (!isNote(record)) return false;
  const exp = (record as Partial<Note>).expiresAt;
  return typeof exp === "number" && Number.isFinite(exp) && exp > 0 && exp <= Date.now();
}

/** Fill in any missing text fields so persisted notes stay renderable. */
function normalizeNote(note: Note): Note {
  const now = Date.now();
  const exp = note.expiresAt;
  return {
    ...note,
    title: typeof note.title === "string" ? note.title : "",
    content: typeof note.content === "string" ? note.content : "",
    tags: Array.isArray(note.tags) ? note.tags : [],
    createdAt: typeof note.createdAt === "number" ? note.createdAt : now,
    updatedAt: typeof note.updatedAt === "number" ? note.updatedAt : now,
    expiresAt:
      typeof exp === "number" && Number.isFinite(exp) && exp > 0 ? exp : undefined,
  };
}

// One-time migration from localStorage to IndexedDB
export async function migrateFromLocalStorage(): Promise<void> {
  const MIGRATED_KEY = "n0t3s-migrated-to-idb";
  if (typeof window === "undefined") return;
  if (localStorage.getItem(MIGRATED_KEY)) return;

  const raw =
    localStorage.getItem("n0t3s-storage:v1") ||
    localStorage.getItem("n0t3s-storage");
  if (raw) {
    try {
      const notes: Note[] = JSON.parse(raw);
      for (const note of notes) {
        if (isNote(note)) await dbPut(normalizeNote(note));
      }
    } catch {
      // corrupted localStorage data — skip migration
    }
  }

  localStorage.setItem(MIGRATED_KEY, "true");
}

/**
 * Tags used to live in a separate `tags` field edited through an input row.
 * The inline `#mention` system reads tags out of the content instead, so the
 * old values are seeded into the note text (top of body, under the title) as
 * `#tag` tokens, then the field is left as-is for this one-time run.
 *
 * Runs once, behind a flag record; already-mentioned tags are skipped, so a
 * retry after a partial failure is safe. `updatedAt` is deliberately not
 * touched — re-tagging metadata would lie about when the note was edited.
 */
export async function migrateTagsToInline(): Promise<void> {
  const FLAG = "tags-inline-migrated";
  try {
    const flag = await dbGet<{ id: string; value: boolean }>(FLAG);
    if (flag?.value) return;

    const records = await dbGetAll<unknown>();
    for (const record of records) {
      if (!isNote(record)) continue;

      // Compare sanitised tokens on both sides: "machine learning" was
      // seeded as "#machine-learning", so a retry must not match the raw
      // legacy string against the mention list — or every restart after a
      // partial failure would prepend the line again.
      const inline = new Set(extractTags(record.content));
      const tokens: string[] = [];
      const seen = new Set<string>();
      for (const tag of record.tags ?? []) {
        const token = legacyTagToToken(tag);
        if (!token || seen.has(token) || inline.has(token)) continue;
        seen.add(token);
        tokens.push(token);
      }
      if (tokens.length === 0) continue;

      const tokenLine = tokens.map((token) => `#${token}`).join(" ");
      const content = record.content.trim()
        ? `${tokenLine}\n\n${record.content}`
        : tokenLine;
      await dbPut(normalizeNote({ ...record, content }));
    }

    await dbPut({ id: FLAG, value: true });
  } catch {
    // No flag set on failure: the next run retries, and mention-aware
    // skipping keeps a half-finished pass from duplicating tags.
  }
}
