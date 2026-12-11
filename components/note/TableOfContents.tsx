"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { useAtom, useAtomValue } from "jotai";
import { contentAtom, showTocAtom, tocOpenAtom, zenMode } from "@/store/noteAtom";
import { getNoteEditor } from "@/lib/editor-registry";
import { extractToc, type TocItem } from "@/lib/toc";
import { SheetLite } from "@/components/ui/sheet-lite";
import { SolarIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";

/**
 * Table of contents for the open note.
 *
 * The outline is one SVG path: each heading is a point, indented by level, and
 * consecutive points are joined by a cubic Bézier with vertical tangents, so
 * every h1/h2/h3 transition bends instead of cornering. The active heading is
 * marked by its text alone - the line does not move.
 *
 * Wide screens get a transparent rail hugging the right dotted border, full
 * height; when the outline overflows it gains a rounded background and a
 * bottom fade. Narrow/zoomed windows and phones use a right-side sheet.
 */

const ROW_H = 28;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** Connector x-offset: the shallowest heading in the note sits on the rail. */
const xFor = (level: number, base: number) => (level - base) * 12;
/** Below this the 224px rail no longer fits beside the note column. */
const PANEL_QUERY = "(min-width: 1590px)";

function findScroller(from: HTMLElement | null): HTMLElement | null {
  let el = from;
  while (el) {
    const { overflowY } = getComputedStyle(el);
    if (/(auto|scroll)/.test(overflowY) && el.scrollHeight > el.clientHeight) return el;
    el = el.parentElement;
  }
  return null;
}

/** True when the viewport is too narrow for the rail. */
export function useCompactToc(): boolean {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(PANEL_QUERY);
    const sync = () => setCompact(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return compact;
}

/**
 * Index of the heading to highlight. Follows the caret while it is on screen,
 * and the top visible heading once the editor is scrolled (so the outline
 * tracks scrolling too), in edit and preview mode alike.
 */
function useActiveItem(items: TocItem[]): number {
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (!items.length) return;
    const update = () => {
      const editor = getNoteEditor();
      const ta = editor?.textarea as HTMLTextAreaElement | undefined;
      if (!ta) return;
      const container = (editor as unknown as { container?: HTMLElement }).container;
      const preview = container?.dataset.mode === "preview"
        ? container.querySelector<HTMLElement>(".overtype-preview")
        : null;

      if (preview) {
        const headings = [...preview.querySelectorAll("h1, h2, h3")];
        const scroller = findScroller(preview) ?? preview;
        const edge = scroller.getBoundingClientRect().top + 12;
        let next = 0;
        headings.forEach((h, i) => {
          if (h.getBoundingClientRect().top <= edge) next = Math.min(i, items.length - 1);
        });
        setActive(next);
        return;
      }

      const lineHeight = parseFloat(getComputedStyle(ta).lineHeight) || 26;
      const caretLine = ta.value.slice(0, ta.selectionStart ?? 0).split("\n").length - 1;
      const topLine = Math.floor(ta.scrollTop / lineHeight);
      const caretVisible = caretLine >= topLine && caretLine <= topLine + ta.clientHeight / lineHeight;
      const targetLine = caretVisible ? caretLine : topLine + 1;
      let next = 0;
      for (let i = 0; i < items.length; i++) if (items[i].line <= targetLine) next = i;
      setActive(next);
    };
    update();
    // Document-level so it also works when the editor registers later.
    document.addEventListener("selectionchange", update);
    document.addEventListener("input", update, true);
    document.addEventListener("click", update, true);
    document.addEventListener("scroll", update, true);
    return () => {
      document.removeEventListener("selectionchange", update);
      document.removeEventListener("input", update, true);
      document.removeEventListener("click", update, true);
      document.removeEventListener("scroll", update, true);
    };
  }, [items]);
  return items.length ? Math.min(active, items.length - 1) : 0;
}

function jumpTo(item: TocItem) {
  const editor = getNoteEditor();
  const ta = editor?.textarea as HTMLTextAreaElement | undefined;
  if (!ta) return;
  try {
    ta.focus({ preventScroll: true });
    // Select the heading text itself, past the leading "### " markers.
    const start = item.offset + item.level + 1;
    ta.setSelectionRange(start, start + item.text.length);

    const lineHeight = parseFloat(getComputedStyle(ta).lineHeight) || 26;
    // The editor either scrolls itself or auto-resizes inside a column.
    ta.scrollTop = Math.max(0, item.line * lineHeight - ta.clientHeight / 3);
    const parent = findScroller(ta.parentElement);
    if (parent) {
      const top = ta.getBoundingClientRect().top - parent.getBoundingClientRect().top + parent.scrollTop;
      parent.scrollTop = Math.max(0, top + item.line * lineHeight - parent.clientHeight / 3);
    }

    // Read mode hides the textarea: scroll the rendered heading instead.
    const container = (editor as unknown as { container?: HTMLElement }).container;
    if (container?.dataset.mode === "preview") {
      const headings = [...container.querySelectorAll(".overtype-preview h1, .overtype-preview h2, .overtype-preview h3")];
      // The rendered heading still contains its "## " marker text.
      const label = (h: Element) => (h.textContent ?? "").replace(/^#+\s*/, "").trim();
      const match = headings.find((h) => label(h) === item.text);
      match?.scrollIntoView({ block: "center" });
    }
  } catch {
    // Editor gone mid-click; nothing to do.
  }
}

/** Tracks whether a scroll container has content beyond its box. */
function useOverflow(): [RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOverflowing(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  });
  return [ref, overflowing];
}

/** Hidden scrollbar plus a soft bottom fade while there is more to scroll. */
const scrollStyle = (overflowing: boolean): CSSProperties => ({
  scrollbarWidth: "none",
  msOverflowStyle: "none",
  ...(overflowing
    ? {
        maskImage: "linear-gradient(to bottom, #000 calc(100% - 40px), transparent)",
        WebkitMaskImage: "linear-gradient(to bottom, #000 calc(100% - 40px), transparent)",
      }
    : {}),
});

/** The curved connector through every heading, with a moving highlight. */
const Outline = memo(function Outline({ items, active, base }: { items: TocItem[]; active: number; base: number }) {
  const height = items.length * ROW_H;
  const width = useMemo(() => Math.max(...items.map((i) => xFor(i.level, base))) + 12, [items, base]);
  const path = useMemo(() => {
    // Both ends sit exactly on the dotted rail, so the dotted line flows into
    // the curve and back out with no sideways step; only the middle bends
    // carry the heading levels.
    const xs = items.map((item, i) => (i === 0 || i === items.length - 1 ? 0 : xFor(item.level, base)));
    let d = "";
    items.forEach((item, i) => {
      const x = xs[i];
      const y = i * ROW_H + ROW_H / 2;
      if (i === 0) {
        d += `M ${x} ${y}`;
        return;
      }
      const px = xs[i - 1];
      const py = (i - 1) * ROW_H + ROW_H / 2;
      const mid = (py + y) / 2;
      // Control points share the midpoint y, so the curve leaves and enters
      // vertically - the rounded elbow.
      d += ` C ${px} ${mid} ${x} ${mid} ${x} ${y}`;
    });
    return d;
  }, [items, base]);

  const activeY = active * ROW_H + ROW_H / 2;
  const clip = `inset(${activeY - ROW_H / 2}px 0 ${height - activeY - ROW_H / 2}px 0)`;

  return (
    <div aria-hidden className="pointer-events-none absolute left-[0.5px] top-0" style={{ width, height }}>
      <svg width={width} height={height} className="absolute inset-0 overflow-visible">
        <path
          d={path}
          fill="none"
          strokeWidth={1}
          strokeDasharray="1.5 3.5"
          strokeLinecap="round"
          style={{ stroke: "var(--border)" }}
        />
      </svg>
      {/* Moving slice: the same path clipped to the active row. */}
      <div
        className="absolute inset-0"
        style={{ clipPath: clip, WebkitClipPath: clip, transition: `clip-path 280ms ${EASE}` }}
      >
        <svg width={width} height={height} className="absolute inset-0 overflow-visible">
          <path d={path} fill="none" stroke="currentColor" strokeWidth={1.5} className="text-foreground/70" />
        </svg>
      </div>
    </div>
  );
});

export const TocList = memo(function TocList({
  items,
  active,
  onJump,
  className,
  coverRail = false,
  onCurveExtent,
}: {
  items: TocItem[];
  active: number;
  onJump: (item: TocItem) => void;
  className?: string;
  /** Report the curve extent so the dotted rail can be split around it. */
  coverRail?: boolean;
  onCurveExtent?: (extent: { top: number; height: number } | null) => void;
}) {
  const [ref, overflowing] = useOverflow();
  const base = useMemo(() => (items.length ? Math.min(...items.map((i) => i.level)) : 1), [items]);
  // Resizing changes the list height without changing its content, so the
  // measured extent has to be refreshed explicitly.
  const [resizeTick, setResizeTick] = useState(0);
  useEffect(() => {
    const onResize = () => setResizeTick((t) => t + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Report the curve's vertical extent so the parent can split the dotted rail
  // around it (dotted above, curve, dotted below).
  useLayoutEffect(() => {
    if (!coverRail || !onCurveExtent) return;
    const el = ref.current;
    if (!el) return;
    if (overflowing) {
      onCurveExtent({ top: 0, height: el.clientHeight });
      return;
    }
    const rows = el.querySelectorAll<HTMLElement>("li button");
    const first = rows[0];
    const last = rows[rows.length - 1];
    if (!first || !last) {
      onCurveExtent(null);
      return;
    }
    const er = el.getBoundingClientRect();
    const fr = first.getBoundingClientRect();
    const lr = last.getBoundingClientRect();
    const top = fr.top + fr.height / 2 - er.top;
    onCurveExtent({ top, height: Math.max(0, lr.top + lr.height / 2 - er.top - top) });
    return () => onCurveExtent(null);
  }, [coverRail, items.length, overflowing, ref, onCurveExtent, resizeTick]);

  // Keep the active entry in view - this is what makes the outline follow the
  // editor when notes are switched or the editor is scrolled. Re-runs once the
  // rail's height settles (`overflowing`), otherwise the first pass measures
  // an unconstrained list where everything already "fits".
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const el = ref.current;
      const item = el?.querySelector<HTMLElement>(`[data-toc="${active}"]`);
      if (!el || !item) return;
      const ir = item.getBoundingClientRect();
      const cr = el.getBoundingClientRect();
      if (ir.top < cr.top) el.scrollTop += ir.top - cr.top;
      else if (ir.bottom > cr.bottom) el.scrollTop += ir.bottom - cr.bottom;
    });
    return () => cancelAnimationFrame(raf);
  }, [active, items, overflowing, ref]);

  if (!items.length) return null;

  return (
    <div className={cn("relative flex min-h-0 flex-col", className)}>
      <div ref={ref} className="min-h-0 flex-1 overflow-y-auto rounded-2xl py-1" style={scrollStyle(overflowing)}>
        <div className="relative">
          <Outline items={items} active={active} base={base} />
          <ul className="relative">
            {items.map((item, i) => (
              <li key={`${item.offset}-${i}`} style={{ height: ROW_H }}>
                <button
                  type="button"
                  data-toc={i}
                  onClick={() => onJump(item)}
                  title={item.text}
                  style={{ paddingLeft: xFor(item.level, base) + 16 }}
                  className={cn(
                    "flex h-full w-full items-center truncate rounded-md pr-1 text-left text-[12px] tracking-[-0.01em] transition-colors duration-200",
                    i === active
                      ? "font-medium text-foreground"
                      : "text-muted-foreground/50 hover:text-foreground/75",
                  )}
                >
                  <span className="truncate">{item.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
});

/**
 * The note column's right dotted border, drawn here so a curve can be spliced
 * into it: dashed above `top`, dashed below `bottom`, nothing in between.
 * Passing null for both draws the full rail.
 */
export const TocRail = memo(function TocRail({ top, bottom }: { top: number | null; bottom: number | null }) {
  return (
    <div data-onboarding="toc-rail" aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-0 hidden w-px md:block">
      {top !== null && bottom !== null && bottom > top ? (
        <>
          <div className="absolute inset-x-0 top-0 border-l border-dashed border-border" style={{ height: top }} />
          <div className="absolute inset-x-0 border-l border-dashed border-border" style={{ top: bottom, bottom: 0 }} />
        </>
      ) : (
        <div className="absolute inset-0 border-l border-dashed border-border" />
      )}
    </div>
  );
});

export const TableOfContents = memo(function TableOfContents() {
  const content = useAtomValue(contentAtom);
  const enabled = useAtomValue(showTocAtom);
  const items = useMemo(() => extractToc(content), [content]);
  const active = useActiveItem(items);
  const compact = useCompactToc();
  const zen = useAtomValue(zenMode);
  // Shared with the bottom-bar button so it can show an active state.
  const [tocOpen, setTocOpen] = useAtom(tocOpenAtom);

  // The rail is on by default on wide screens, but on a phone the sheet is an
  // overlay: it must never open by itself when a note opens.
  useEffect(() => {
    setTocOpen(!compact);
  }, [compact, setTocOpen]);
  const [curveExtent, setCurveExtent] = useState<{ top: number; height: number } | null>(null);
  const asideRef = useRef<HTMLElement>(null);
  const [railInset, setRailInset] = useState(12);
  // Where the curve can start inside the note column: the rail's own top plus
  // its padding. Measured so the dotted segments always meet the curve.
  useLayoutEffect(() => {
    const el = asideRef.current;
    if (!el) return;
    const pad = parseFloat(getComputedStyle(el).paddingTop) || 0;
    setRailInset(el.offsetTop + pad);
  }, [curveExtent, compact, enabled]);

  // The bottom-bar button drives whichever surface fits the viewport.
  useEffect(() => {
    const onToc = () => {
      // Only hide/unhide: the feature itself is owned by the config switch.
      setTocOpen((v) => !v);
    };
    window.addEventListener("note:toc", onToc);
    return () => window.removeEventListener("note:toc", onToc);
  }, [setTocOpen]);

  const onJump = useCallback((item: TocItem) => {
    jumpTo(item);
    // Only the phone sheet closes on pick; the wide rail stays put.
    if (compact) setTocOpen(false);
  }, [compact, setTocOpen]);

  // The note column's right border now lives here so the TOC can replace it
  // with the curve: dotted above, curve, dotted below. `top` is the aside's
  // top padding (py-3) plus the extent inside the list.
  // Trim a couple of px past the curve's ends: the dashed border and the
  // dotted curve round differently, and without the gap both could paint at
  // the junction.
  const RAIL_GAP = 3;
  const railTop = curveExtent ? Math.max(0, railInset + curveExtent.top - RAIL_GAP) : 0;
  const railBottom = curveExtent ? railInset + curveExtent.top + curveExtent.height + RAIL_GAP : 0;

  return (
    <>
      {/* Zen hides the chrome: keep the rail only while the TOC itself is up. */}
      {(!zen || (enabled && !compact && tocOpen)) && (
        <TocRail top={enabled && !compact && tocOpen && curveExtent ? railTop : null} bottom={enabled && !compact && tocOpen && curveExtent ? railBottom : null} />
      )}

      {enabled && (
      <>
      {/* Wide: transparent rail hugging the right dotted border, full height */}
      <aside
        ref={asideRef}
        aria-label="Table of contents"
        className={cn(
          "absolute bottom-0 left-full top-12 z-20 -ml-px w-48 py-3",
          tocOpen && !compact ? "hidden min-[1590px]:block" : "hidden",
        )}
      >
        <TocList
          items={items}
          active={active}
          onJump={onJump}
          className="max-h-full"
          coverRail
          onCurveExtent={setCurveExtent}
        />
      </aside>

      {/* Compact: right-side sheet */}
      <SheetLite open={compact && tocOpen} onClose={() => setTocOpen(false)} side="right">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="flex items-center gap-2 text-[11px] font-medium capitalize text-muted-foreground/50">
            <SolarIcon icon="toc" className="size-3.5" />
            Contents
          </span>
          <button
            type="button"
            onClick={() => setTocOpen(false)}
            aria-label="Close contents"
            className="rounded-full p-1.5 text-muted-foreground/60 transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
          >
            <SolarIcon icon="close" className="size-4" />
          </button>
        </div>
        <TocList items={items} active={active} onJump={onJump} className="min-h-0 flex-1 px-3 pb-3" />
      </SheetLite>
      </>
      )}
    </>
  );
});
