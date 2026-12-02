"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ViewMode } from "@/store/noteAtom";
import { getWikiLinkTriggerAt, getWikiNoteTitles } from "@/lib/wiki-link-syntax";
import type { ToolbarEditor } from "./EditorToolbar";

const MAX_ITEMS = 8;

const MIRROR_STYLE_KEYS = [
  "boxSizing","fontFamily","fontStyle","fontSize","fontWeight","letterSpacing",
  "lineHeight","paddingTop","paddingRight","paddingBottom","paddingLeft",
  "whiteSpace","wordWrap","overflowWrap","tabSize","textIndent",
] as const;

let caretMirror: HTMLDivElement | null = null;
function measureCaret(textarea: HTMLTextAreaElement, offset: number) {
  if (!caretMirror) caretMirror = document.createElement("div");
  const mirror = caretMirror;
  const cs = getComputedStyle(textarea);
  mirror.textContent = "";
  Object.assign(mirror.style, {
    position: "absolute", visibility: "hidden", left: "-9999px", top: "0",
    margin: "0", border: "0", width: `${textarea.clientWidth}px`,
  } as CSSStyleDeclaration);
  for (const key of MIRROR_STYLE_KEYS) mirror.style[key] = cs[key];
  mirror.textContent = textarea.value.slice(0, offset);
  const marker = document.createElement("span");
  marker.textContent = "\u200b";
  mirror.appendChild(marker);
  document.body.appendChild(mirror);
  const result = {
    x: marker.offsetLeft,
    y: marker.offsetTop,
    height: parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.6,
  };
  document.body.removeChild(mirror);
  return result;
}

interface PopoverState {
  items: string[];
  active: number;
  triggerStart: number;
  queryLen: number;
  x: number;
  y: number;
  placement: "above" | "below";
}

export function WikiLinkAutocomplete({
  editor,
  viewMode,
  anchor,
}: {
  editor: ToolbarEditor | null;
  viewMode: ViewMode;
  anchor: React.RefObject<HTMLElement | null>;
}) {
  const [titles, setTitles] = useState<string[]>([]);
  const [state, setState] = useState<PopoverState | null>(null);
  const stateRef = useRef<PopoverState | null>(null);
  stateRef.current = state;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  textareaRef.current = editor?.textarea ?? null;
  const titlesRef = useRef(titles);
  titlesRef.current = titles;

  // Refresh titles when editor is ready / on focus.
  useEffect(() => {
    let alive = true;
    const load = () => {
      void getWikiNoteTitles().then((t) => { if (alive) setTitles(t); }).catch(() => {});
    };
    load();
    const ta = editor?.textarea;
    ta?.addEventListener("focus", load);
    return () => { alive = false; ta?.removeEventListener("focus", load); };
  }, [editor]);

  const close = useCallback(() => {
    stateRef.current = null;
    setState(null);
  }, []);

  const open = useCallback((textarea: HTMLTextAreaElement) => {
    const caret = textarea.selectionStart;
    const trigger = getWikiLinkTriggerAt(textarea.value, caret);
    if (!trigger) { close(); return; }
    const q = trigger.query.trim().toLowerCase();
    const starts: string[] = [];
    const contains: string[] = [];
    for (const t of titlesRef.current) {
      const tl = t.toLowerCase();
      if (!q || tl.startsWith(q)) starts.push(t);
      else if (tl.includes(q)) contains.push(t);
    }
    const items = [...starts, ...contains].slice(0, MAX_ITEMS);
    if (items.length === 0) { close(); return; }

    const anchorEl = anchor.current;
    if (!anchorEl) { close(); return; }
    const caretBox = measureCaret(textarea, caret);
    const taRect = textarea.getBoundingClientRect();
    const anchorRect = anchorEl.getBoundingClientRect();

    const popW = 220;
    const popH = Math.min(items.length * 34 + 8, 240);
    let x = taRect.left + caretBox.x - textarea.scrollLeft - anchorRect.left;
    const rawY = taRect.top + caretBox.y - textarea.scrollTop - anchorRect.top;
    const belowY = rawY + caretBox.height + 6;
    const aboveY = rawY - popH - 6;
    const spaceBelow = anchorRect.height - belowY - 8;
    const spaceAbove = rawY - 8;
    const placement: "above" | "below" = spaceBelow < popH && spaceAbove > spaceBelow ? "above" : "below";
    let y = placement === "below" ? belowY : aboveY;

    // Clamp to anchor bounds.
    x = Math.min(Math.max(8, x), Math.max(8, anchorRect.width - popW - 8));
    y = Math.min(Math.max(8, y), Math.max(8, anchorRect.height - popH - 8));

    const next: PopoverState = { items, active: 0, triggerStart: trigger.start, queryLen: trigger.query.length, x, y, placement };
    stateRef.current = next;
    setState(next);
  }, [anchor, close]);

  const accept = useCallback((title: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const caret = textarea.selectionStart;
    const trigger = getWikiLinkTriggerAt(textarea.value, caret);
    if (!trigger) { close(); return; }
    const replacement = `[[${title}]]`;
    textarea.setRangeText(replacement, trigger.start, caret, "end");
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    textarea.focus();
    close();
  }, [close]);
  const acceptRef = useRef(accept);
  acceptRef.current = accept;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const evaluate = () => {
      if (document.activeElement !== textarea || viewMode === "preview") { close(); return; }
      open(textarea);
    };
    const onSelectionChange = () => { if (document.activeElement === textarea) evaluate(); };
    const onScroll = () => { if (stateRef.current) evaluate(); };
    textarea.addEventListener("input", evaluate);
    document.addEventListener("scroll", onScroll, { capture: true });
    document.addEventListener("selectionchange", onSelectionChange);
    return () => {
      textarea.removeEventListener("input", evaluate);
      document.removeEventListener("scroll", onScroll, { capture: true });
      document.removeEventListener("selectionchange", onSelectionChange);
    };
  }, [editor, open, close, viewMode]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const current = stateRef.current;
      if (!current) return;
      if (e.isComposing) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault(); e.stopPropagation();
        const delta = e.key === "ArrowDown" ? 1 : -1;
        const active = (current.active + delta + current.items.length) % current.items.length;
        stateRef.current = { ...current, active };
        setState(stateRef.current);
      } else if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault(); e.stopPropagation();
        acceptRef.current(current.items[current.active]);
      } else if (e.key === "Escape") {
        e.preventDefault(); e.stopPropagation();
        close();
      }
    };
    textarea.addEventListener("keydown", onKeyDown, true);
    return () => textarea.removeEventListener("keydown", onKeyDown, true);
  }, [editor, close]);

  useEffect(() => { if (viewMode === "preview") close(); }, [viewMode, editor, close]);
  if (!state) return null;

  return (
    <div
      role="listbox"
      aria-label="Note link suggestions"
      style={{ left: state.x, top: state.y }}
      className="absolute z-[70] min-w-[200px] max-w-[min(22rem,calc(100vw-1rem))] animate-in fade-in zoom-in-95 duration-100"
    >
      <div className="mx-auto max-h-[min(15rem,40vh)] overflow-y-auto rounded-2xl border border-border/60 bg-popover p-1 text-popover-foreground shadow-lg dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_12px_40px_rgba(0,0,0,0.35)] [scrollbar-width:thin]">
        <div className="flex flex-col gap-0.5">
          {state.items.map((title, index) => (
            <button
              key={title}
              type="button"
              role="option"
              aria-selected={index === state.active}
              data-active={index === state.active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => acceptRef.current(title)}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-[13px] text-foreground/80 transition-colors hover:bg-foreground/[0.05] data-[active=true]:bg-foreground/[0.06] data-[active=true]:text-foreground"
              title={title}
            >
              <span className="truncate">{title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
