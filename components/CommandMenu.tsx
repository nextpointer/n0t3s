"use client";

import React, {
  useEffect,
  useLayoutEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { Note } from "@/lib/types";
import { getNoteTags } from "@/lib/tag-parse";
import { fuzzyScore } from "@/lib/fuzzy";
import { useIsPhone } from "@/hooks/use-is-phone";
import {
  SheetLite,
} from "@/components/ui/sheet-lite";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import toast from "react-hot-toast";
import {
  aiEnabledAtom,
  autoSaveAtom,
  contentAtom,
  deleteDialogOpenAtom,
  editAIDialogOpenAtom,
  editAISelectionAtom,
  editorFontFamilyAtom,
  editorFontSizeAtom,
  exportDialogOpenAtom,
  notesViewAtom,
  persistAiEnabled,
  persistAutoSave,
  persistEditorFontFamily,
  persistEditorFontSize,
  persistNotesView,
  persistPreviewColors,
  persistSpellCheck,
  persistToolbarEnabled,
  persistZenMode,
  persistShowToc,
  previewColorsAtom,
  showTocAtom,
  spellCheckAtom,
  titleAtom,
  toolbarEnabledAtom,
  zenMode,
} from "@/store/noteAtom";
import { getNoteEditor } from "@/lib/editor-registry";
import { SolarIcon } from "@/lib/icons";
import { transitionPush } from "@/lib/view-transition";
import { canCopyText, getPlainText } from "@/lib/export-note";

interface Props {
  open: boolean;
  setOpen: (open: boolean, mode?: "commands" | "notes") => void;
  notes: Note[];
  /**
   * Id of the note currently open, or null on pages without one. Commands
   * scoped to a note (save, delete, export, zen, AI) are hidden when null,
   * because they act on an open note and would silently do nothing here.
   */
  noteId?: string | null;
  /** Which palette to open in when `open` flips true (Ctrl+O/P override). */
  openMode?: "commands" | "notes";
}

interface Item {
  id: string;
  label: string;
  shortcut: string;
  kind: "action" | "ai" | "tag" | "note" | "insert";
  tag?: string;
  noteId?: string;
  sub?: string;
  /**
   * Alternative search words — synonyms for what the command does, not
   * what it is called. Typing "light" should reach the theme toggle even
   * though neither word shares a root with "theme".
   */
  keywords?: string;
  /** "note" = only offered while a note is open; "home" = only on pages without a note. */
  scope?: "global" | "note" | "home";
}

const COMMANDS: Item[] = [
  { id: "new", label: "New note", shortcut: "", kind: "action", scope: "global", keywords: "create add" },
  { id: "new-temp", label: "New temp note", shortcut: "", kind: "action", scope: "global", keywords: "temporary expires auto delete 1 day 24h" },
  { id: "save", label: "Save", shortcut: "⌘S", kind: "action", scope: "note", keywords: "store write disk" },
  { id: "copy", label: "Copy note", shortcut: "", kind: "action", scope: "note", keywords: "clipboard duplicate text export copy" },
  { id: "ins:date", label: "Insert current date", shortcut: "", kind: "insert", scope: "note", keywords: "today today's" },
  { id: "ins:time", label: "Insert current time", shortcut: "", kind: "insert", scope: "note", keywords: "clock now" },
  { id: "ins:code", label: "Insert code block", shortcut: "", kind: "insert", scope: "note", keywords: "fence" },
  { id: "ins:hr", label: "Insert horizontal line", shortcut: "", kind: "insert", scope: "note", keywords: "divider separator rule" },
  { id: "ins:link", label: "Insert link", shortcut: "⌘K", kind: "insert", scope: "note", keywords: "hyperlink url" },
  { id: "delete", label: "Delete note", shortcut: "", kind: "action", scope: "note", keywords: "remove trash" },
  { id: "export", label: "Export note", shortcut: "", kind: "action", scope: "note", keywords: "download markdown backup" },
  { id: "help", label: "Help & shortcuts", shortcut: "?", kind: "action", scope: "global", keywords: "manual docs guide" },
  { id: "onboarding", label: "Show editor hints", shortcut: "", kind: "action", scope: "note", keywords: "onboarding tour guide arrows" },
  { id: "theme", label: "Toggle theme", shortcut: "", kind: "action", scope: "global", keywords: "light dark appearance mode" },
  { id: "zen", label: "Toggle zen mode", shortcut: "⌘⇧Space", kind: "action", scope: "note", keywords: "focus distraction hide" },
  { id: "readmode", label: "Toggle read mode", shortcut: "⌘/", kind: "action", scope: "note", keywords: "preview render" },
  { id: "config:autosave", label: "Toggle auto save", shortcut: "", kind: "action", scope: "note", keywords: "automatic save persist" },
  { id: "config:ai", label: "Toggle AI features", shortcut: "", kind: "action", scope: "note", keywords: "no ai disable enable assistant" },
  { id: "config:preview-colors", label: "Toggle preview colours", shortcut: "", kind: "action", scope: "note", keywords: "syntax highlight markdown colors" },
  { id: "config:toolbar", label: "Toggle toolbar", shortcut: "", kind: "action", scope: "note", keywords: "formatting bar show hide" },
  { id: "config:toc", label: "Toggle table of contents", shortcut: "", kind: "action", scope: "note", keywords: "toc outline headings sidebar" },
  { id: "config:spellcheck", label: "Toggle spell check", shortcut: "", kind: "action", scope: "note", keywords: "spelling grammar dictionary" },
  { id: "config:font-mono", label: "Use mono font", shortcut: "", kind: "action", scope: "note", keywords: "font family monospace jetbrains" },
  { id: "config:font-sans", label: "Use sans font", shortcut: "", kind: "action", scope: "note", keywords: "font family inter sans serif proportional" },
  { id: "config:font-increase", label: "Increase font size", shortcut: "", kind: "action", scope: "note", keywords: "bigger text zoom larger" },
  { id: "config:font-decrease", label: "Decrease font size", shortcut: "", kind: "action", scope: "note", keywords: "smaller text zoom" },
  { id: "config:notes-view-list", label: "Notes view: List", shortcut: "", kind: "action", scope: "home", keywords: "home layout rows" },
  { id: "config:notes-view-grid", label: "Notes view: Grid", shortcut: "", kind: "action", scope: "home", keywords: "home layout cards" },
  { id: "config:notes-view-masonry", label: "Notes view: Masonry", shortcut: "", kind: "action", scope: "home", keywords: "home layout staggered" },
  { id: "ai:summarize", label: "Summarize", shortcut: "⌘⇧S", kind: "ai", scope: "note", keywords: "tldr brief" },
  { id: "ai:rewrite", label: "Rewrite", shortcut: "⌘⇧R", kind: "ai", scope: "note", keywords: "paraphrase rephrase" },
  { id: "ai:grammar", label: "Fix grammar", shortcut: "⌘⇧G", kind: "ai", scope: "note", keywords: "spelling mistakes" },
  { id: "ai:expand", label: "Expand", shortcut: "⌘⇧E", kind: "ai", scope: "note", keywords: "lengthen more" },
  { id: "ai:simplify", label: "Simplify", shortcut: "⌘⇧I", kind: "ai", scope: "note", keywords: "plain easier" },
  { id: "ai:todo", label: "Create todo list", shortcut: "⌘⇧Q", kind: "ai", scope: "note", keywords: "checklist tasks" },
  { id: "ai:edit", label: "Edit with AI", shortcut: "", kind: "ai", scope: "note", keywords: "change instruction prompt diff" },
];

function sel(listEl: HTMLDivElement | null, idx: number) {
  if (!listEl) return;
  const prev = listEl.querySelector("[data-sel]");
  if (prev) prev.removeAttribute("data-sel");
  const next = listEl.querySelector(`[data-i="${idx}"]`);
  if (next) {
    next.setAttribute("data-sel", "true");
    next.scrollIntoView({ block: "nearest" });
  }
}

export const CommandMenu = React.memo(function CommandMenu({
  open,
  setOpen,
  notes,
  noteId = null,
  openMode,
}: Props) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const idxRef = useRef(0);
  const lenRef = useRef(0);
  const router = useRouter();
  const { setTheme } = useTheme();
  const isPhone = useIsPhone();
  const [aiEnabled, setAiEnabled] = useAtom(aiEnabledAtom);
  const [autoSave, setAutoSave] = useAtom(autoSaveAtom);
  const [previewColors, setPreviewColors] = useAtom(previewColorsAtom);
  const [toolbarEnabled, setToolbarEnabled] = useAtom(toolbarEnabledAtom);
  const [spellCheck, setSpellCheck] = useAtom(spellCheckAtom);
  const [showToc, setShowToc] = useAtom(showTocAtom);
  const setFontFamily = useSetAtom(editorFontFamilyAtom);
  const [fontSize, setFontSize] = useAtom(editorFontSizeAtom);
  const setNotesView = useSetAtom(notesViewAtom);
  const content = useAtomValue(contentAtom);
  const title = useAtomValue(titleAtom);
  const setDeleteOpen = useSetAtom(deleteDialogOpenAtom);
  const setExportOpen = useSetAtom(exportDialogOpenAtom);
  const setEditAIOpen = useSetAtom(editAIDialogOpenAtom);
  const setEditAISelection = useSetAtom(editAISelectionAtom);
  const setZenMode = useSetAtom(zenMode);

  /**
   * Two distinct tools in one shell: Ctrl+P is the command runner
   * (commands only, never note listings) and Ctrl+O is the notes/tag
   * searcher. Modes switch live while open, and the query resets each
   * time because the two index different things.
   */
  const [mode, setMode] = useState<"commands" | "notes">("commands");
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    setQuery("");
    idxRef.current = 0;
  }, [mode]);

  // Global keybinds. Ctrl+O is the browsers' "Open file…" — preventDefault
  // on keydown owns it, the way web launchers do.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const meta = e.ctrlKey || e.metaKey;
      if (!meta || e.altKey || e.shiftKey) return;
      if (e.key !== "p" && e.key !== "o") return;
      e.preventDefault();
      const next = e.key === "p" ? "commands" : "notes";
      if (openRef.current) {
        if (modeRef.current === next) setOpen(false);
        else setMode(next); // hop between the two tools without closing
      } else {
        setMode(next);
        setOpen(true, next);
      }
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [setOpen]);

  // Focus + body lock on open
  useEffect(() => {
    if (open) {
      if (openMode) setMode(openMode);
      setQuery("");
      idxRef.current = 0;
      document.body.style.overflow = "hidden";
      inputRef.current?.focus();
      return () => { document.body.style.overflow = ""; };
    }
  }, [open, openMode]);

  // Lift the phone sheet above the virtual keyboard. Android's
  // `resizes-content` shrinks the layout viewport, so `bottom-0` already
  // lands there; iOS overlays the keyboard instead, and the gap between
  // the visual and layout viewports is exactly the keyboard's height (the
  // same tracking the note editor uses). The inline style overrides the
  // sheet's `bottom-0` only while it can answer for a keyboard.
  const [keyboardInset, setKeyboardInset] = useState(0);
  useEffect(() => {
    if (!open || !isPhone) {
      setKeyboardInset(0);
      return;
    }
    const vv = window.visualViewport;
    if (!vv) return;
    const sync = () => {
      const inset =
        Math.round(window.innerHeight) -
        Math.round(vv.height) -
        Math.round(vv.offsetTop);
      setKeyboardInset(Math.max(0, inset));
    };
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    window.addEventListener("orientationchange", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
      window.removeEventListener("orientationchange", sync);
      setKeyboardInset(0);
    };
  }, [open, isPhone]);

  // Build items for the active mode only — the command runner never lists
  // notes or tags, and the note searcher never lists commands.
  const allItems = useMemo<Item[]>(() => {
    if (mode === "commands") {
      return COMMANDS.filter(
        (c) => (c.scope !== "note" || Boolean(noteId)) &&
          (c.scope !== "home" || !noteId) &&
          (c.kind !== "ai" || aiEnabled),
      );
    }
    const tagSet = new Set<string>();
    notes.forEach((n) => getNoteTags(n).forEach((t) => tagSet.add(t)));
    const tags = Array.from(tagSet).sort();
    const tagItems: Item[] = tags.map((t) => ({
      id: `tag:${t}`, label: t, shortcut: "", kind: "tag" as const, tag: t,
    }));
    const noteItems: Item[] = [...notes]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((n) => ({
        id: `note:${n.id}`,
        label: n.title || "Untitled",
        shortcut: "",
        kind: "note" as const,
        noteId: n.id,
        sub: n.content?.slice(0, 50).replace(/[#*`\n]/g, " ").trim(),
      }));
    return [...tagItems, ...noteItems];
  }, [mode, notes, noteId, aiEnabled]);

  // Filter + rank: every item is scored by the fuzzy matcher against its
  // label (and, where present, its tag and content preview — the preview
  // counts less so running notes never eclipse the commands). With an
  // empty query everything scores 0 and the stable sort keeps the curated
  // order; with a query, best matches rise inside each section.
  const q = query.toLowerCase();
  type Scored = { item: Item; score: number };
  const scoreItem = (item: Item): Scored | null => {
    if (!q) return { item, score: 0 };
    let best: number | null = fuzzyScore(q, item.label);
    // An alias hit reaches a command by meaning ("light" → theme) but a
    // label hit should always outrank it when both exist.
    if (item.keywords) {
      const kwScore = fuzzyScore(q, item.keywords);
      if (kwScore !== null) best = kwScore * 0.75;
    }
    if (item.tag) {
      const tagScore = fuzzyScore(q, item.tag);
      if (tagScore !== null && (best === null || tagScore > best)) best = tagScore;
      const hashScore = fuzzyScore(q, `#${item.tag}`);
      if (hashScore !== null && (best === null || hashScore > best)) best = hashScore;
    }
    if (item.sub) {
      const subScore = fuzzyScore(q, item.sub);
      if (subScore !== null && (best === null || subScore * 0.4 > best)) {
        best = subScore * 0.4;
      }
    }
    return best === null ? null : { item, score: best };
  };
  const commandsMatched: Scored[] = [];
  const tagsMatched: Scored[] = [];
  const notesMatched: Scored[] = [];
  const insertsMatched: Scored[] = [];
  for (const item of allItems) {
    const scored = scoreItem(item);
    if (!scored) continue;
    if (item.kind === "note") notesMatched.push(scored);
    else if (item.kind === "tag") tagsMatched.push(scored);
    else if (item.kind === "insert") insertsMatched.push(scored);
    else commandsMatched.push(scored);
  }
  const byBest = (a: Scored, b: Scored) => b.score - a.score;
  const a = commandsMatched.sort(byBest).map((s) => s.item);
  const t = tagsMatched.sort(byBest).map((s) => s.item);
  const ins = insertsMatched.sort(byBest).map((s) => s.item);
  const n = notesMatched.sort(byBest).map((s) => s.item);
  const sections: { h: string; items: Item[] }[] = [];
  if (a.length) sections.push({ h: "Commands", items: a });
  if (ins.length) sections.push({ h: "Insert", items: ins });
  if (t.length) sections.push({ h: "Tags", items: t });
  if (n.length) sections.push({ h: "Notes", items: n });

  // useLayoutEffect tracks the *ranked* total per render.
  useLayoutEffect(() => {
    lenRef.current = a.length + ins.length + t.length + n.length;
    if (open) sel(listRef.current, idxRef.current);
  });

  // Run action
  const run = useCallback(
    (item: Item) => {
      setOpen(false);
      if (item.kind === "note" && item.noteId) { transitionPush(router, `/note/${item.noteId}`); return; }
      if (item.kind === "tag" && item.tag) { transitionPush(router, `/?tag=${item.tag}`); return; }
      if (item.id.startsWith("ins:")) {
        // NoteContent owns the insertion so the caret and preview mode
        // handling stay beside the editor it mutates.
        window.dispatchEvent(
          new CustomEvent("note:insert", { detail: item.id.slice(4) }),
        );
        return;
      }
      switch (item.id) {
        case "new": {
          import("@/lib/storage").then(async ({ createNote }) => {
            const note = await createNote();
            transitionPush(router, `/note/${note.id}`);
          });
          break;
        }
        case "new-temp": {
          import("@/lib/storage").then(async ({ createNote }) => {
            const note = await createNote("", { temp: true });
            transitionPush(router, `/note/${note.id}`);
          });
          break;
        }
        case "save": window.dispatchEvent(new CustomEvent("note:save")); break;
        case "copy": {
          const plain = getPlainText(content || "");
          if (!((title || "").trim() || (content || "").trim())) {
            toast.error("Nothing to copy");
            break;
          }
          if (!canCopyText(plain)) {
            toast.error("Note too large to copy");
            break;
          }
          void navigator.clipboard.writeText(plain).then(
            () => toast.success("Copied"),
            () => toast.error("Couldn't copy note"),
          );
          break;
        }
        case "delete": setDeleteOpen(true); break;
        case "export": setExportOpen(true); break;
        case "ai:edit": {
          const ta = getNoteEditor()?.textarea;
          if (ta && ta.selectionStart !== ta.selectionEnd) {
            const start = ta.selectionStart;
            const end = ta.selectionEnd;
            const base = ta.value;
            const text = base.slice(start, end);
            setEditAISelection(text.trim() ? { text, start, end, base } : null);
          } else {
            setEditAISelection(null);
          }
          setEditAIOpen(true);
          break;
        }
        case "help": transitionPush(router, "/help"); break;
        case "onboarding":
          window.setTimeout(() => window.dispatchEvent(new CustomEvent("note:show-onboarding")), 80);
          break;
        case "theme": { const d = document.documentElement.classList.contains("dark"); setTheme(d ? "light" : "dark"); break; }
        case "zen": setZenMode((p) => { const n = !p; persistZenMode(n); return n; }); break;
        case "readmode": window.dispatchEvent(new CustomEvent("note:readmode")); break;
        case "config:autosave": { const n = !autoSave; setAutoSave(n); persistAutoSave(n); break; }
        case "config:ai": { const n = !aiEnabled; setAiEnabled(n); persistAiEnabled(n); break; }
        case "config:preview-colors": { const n = !previewColors; setPreviewColors(n); persistPreviewColors(n); break; }
        case "config:toolbar": { const n = !toolbarEnabled; setToolbarEnabled(n); persistToolbarEnabled(n); break; }
        case "config:toc": { const n = !showToc; setShowToc(n); persistShowToc(n); break; }
        case "config:spellcheck": { const n = !spellCheck; setSpellCheck(n); persistSpellCheck(n); break; }
        case "config:font-mono": { setFontFamily("mono"); persistEditorFontFamily("mono"); break; }
        case "config:font-sans": { setFontFamily("sans"); persistEditorFontFamily("sans"); break; }
        case "config:font-increase": {
          const n = Math.min(22, fontSize + 1);
          setFontSize(n);
          persistEditorFontSize(n);
          break;
        }
        case "config:font-decrease": {
          const n = Math.max(12, fontSize - 1);
          setFontSize(n);
          persistEditorFontSize(n);
          break;
        }
        case "config:notes-view-list": { setNotesView("list"); persistNotesView("list"); break; }
        case "config:notes-view-grid": { setNotesView("grid"); persistNotesView("grid"); break; }
        case "config:notes-view-masonry": { setNotesView("masonry"); persistNotesView("masonry"); break; }
        default: if (item.id.startsWith("ai:")) window.dispatchEvent(new CustomEvent("note:ai", { detail: { action: item.id.replace("ai:", "") } }));
      }
    },
    [
      router, setOpen, setDeleteOpen, setExportOpen, setEditAIOpen, setEditAISelection, setZenMode, setTheme,
      content, title, autoSave, setAutoSave, aiEnabled, setAiEnabled, previewColors, setPreviewColors,
      toolbarEnabled, setToolbarEnabled, spellCheck, setSpellCheck, setFontFamily, fontSize, setFontSize,
      setNotesView, showToc, setShowToc,
    ],
  );

  // Keyboard — reads lenRef.current, never recreated
  const onInputKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const len = lenRef.current;
      if (len === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        idxRef.current = (idxRef.current + 1) % len;
        sel(listRef.current, idxRef.current);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        idxRef.current = (idxRef.current - 1 + len) % len;
        sel(listRef.current, idxRef.current);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const el = listRef.current?.querySelector(`[data-i="${idxRef.current}"]`);
        if (el) (el as HTMLElement).click();
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    },
    [setOpen],
  );

  if (!open) return null;

  let gi = -1;

  // One palette body shared by both shapes: the desktop floating card and
  // the phone bottom sheet (radix mounts the sheet's portal; the ref wiring
  // and keyboard handling are identical wherever this renders).
  const body = (
    <>
      {/* Input */}
      <div className="flex items-center gap-3 px-4 h-10">
        <SolarIcon icon="search" className="size-4 shrink-0 text-muted-foreground/70" />
        <input
          ref={inputRef}
          className="flex-1 bg-transparent text-base outline-none sm:text-sm placeholder:text-muted-foreground/50"
          placeholder={mode === "notes" ? "Search notes and #tags..." : "Type a command..."}
          value={query}
          onChange={(e) => { setQuery(e.target.value); idxRef.current = 0; }}
          onKeyDown={onInputKeyDown}
        />
      </div>

      {/* Results */}
      <div ref={listRef} className="max-h-[45svh] md:max-h-[340px] overflow-y-auto overscroll-contain py-1.5">
        {lenRef.current === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground/70">No results</div>
        ) : (
          sections.map((sec) => (
            <div key={sec.h}>
              <div className="px-4 pt-3 pb-1.5 text-[10px] font-medium uppercase tracking-widest text-muted-foreground/55">
                {sec.h}
              </div>
              {sec.items.map((item) => {
                const idx = ++gi;
                return (
                  <div
                    key={item.id}
                    data-i={idx}
                    className="flex items-center justify-between px-3 py-2 text-sm cursor-pointer mx-1 rounded-md data-[sel]:bg-accent data-[sel]:text-accent-foreground"
                    onClick={() => run(item)}
                    onMouseEnter={() => { idxRef.current = idx; sel(listRef.current, idx); }}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="truncate">{item.label}</span>
                      {item.kind === "tag" && <span className="text-xs text-muted-foreground/60">#{item.tag}</span>}
                      {item.kind === "note" && item.sub && (
                        <span className="hidden truncate text-xs text-muted-foreground/60 sm:inline">{item.sub}</span>
                      )}
                    </span>
                    <span className="flex items-center gap-2 shrink-0 ml-2">
                      {item.kind === "ai" && <span className="text-[10px] font-medium text-muted-foreground/60">AI</span>}
                      {item.shortcut && (
                        <kbd className="inline-flex h-[18px] items-center justify-center rounded-md bg-foreground/[0.06] px-1.5 font-mono text-[10px] leading-none text-muted-foreground">
                          {item.shortcut}
                        </kbd>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      {/* Footer: keyboard hints only mean anything where a keyboard sits. */}
      <div className="hidden md:flex items-center justify-between px-4 py-2 text-[10px] text-muted-foreground/60">
        <span>↑↓</span>
        <span>↵ {mode === "notes" ? "open" : "run"}</span>
        <span>esc</span>
      </div>
    </>
  );

  // Phones get a bottom sheet (Escape, scroll lock and backdrop dismissal
  // come from SheetLite); everything md+ keeps the floating palette near
  // the top, where the shortcut muscle memory is.
  if (isPhone) {
    return (
      <SheetLite
        open={open}
        onClose={() => setOpen(false)}
        style={keyboardInset > 0 ? { bottom: keyboardInset } : undefined}
      >
        {body}
      </SheetLite>
    );
  }

  return (
    <div className="fixed inset-0 z-[999] flex items-start justify-center pt-[15vh]">
      <div className="absolute inset-0 bg-background/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div className="relative w-full max-w-lg mx-4 overflow-hidden rounded-2xl bg-popover/95 text-popover-foreground [box-shadow:0_24px_70px_-20px_rgba(0,0,0,0.35)] backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
        {body}
      </div>
    </div>
  );
});
