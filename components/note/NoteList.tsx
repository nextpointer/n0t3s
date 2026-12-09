"use client";
import { useRouter } from "next/navigation";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
import { SolarIcon } from "@/lib/icons";
import { motion } from "motion/react";
import BlurText from "@/components/ui/blur-text";
import { LANDING_BLUR, LANDING_EASE, LANDING_REVEAL } from "@/lib/landing-reveal";
import { useTheme } from "next-themes";
import { useIsPhone } from "@/hooks/use-is-phone";
import type { NotesOrder } from "@/components/note/NoteFilters";

type Props = {
  notes: Note[];
  orderBy?: NotesOrder;
  tagFilter: string;
  loading: boolean;
  view?: NoteCardView;
  selectedIds: Set<string>;
  onSelectionChange: (ids: Set<string>) => void;
  scrollRef?: React.RefObject<HTMLDivElement | null>;
};

type HeroFormat = { bold?: boolean; italic?: boolean; strike?: boolean };
type HeroCmd = "bold" | "italic" | "strike";

// Each word of the hero headline. `accent` = brighter text, `br` = mobile-only line break after, `space` = trailing space.
const HERO_TOKENS: {
  id: string;
  text: string;
  opposite?: string;
  accent?: boolean;
  br?: boolean;
  space?: boolean;
}[] = [
  { id: "a", text: "A", space: true },
  { id: "private", text: "private", opposite: "shared", accent: true, space: true },
  { id: "space", text: "space", br: true, space: true },
  { id: "for", text: "for", space: true },
  { id: "your", text: "your", space: true },
  { id: "thoughts", text: "thoughts", accent: true },
];

// The subline is driven by the same eyebrow: accent words take bold/italic,
// words with an `opposite` flip when struck. `plain` entries are punctuation.
const SUBLINE_TOKENS: {
  id: string;
  text: string;
  opposite?: string;
  accent?: boolean;
  plain?: boolean;
}[] = [
  { id: "fast", text: "Fast", opposite: "Slow", accent: true },
  { id: "sep-1", text: ", ", plain: true },
  { id: "open-source", text: "open-source", opposite: "closed source", accent: true },
  { id: "sep-2", text: ", and ", plain: true },
  { id: "ai-optional", text: "AI optional", opposite: "AI noisy", accent: true },
  { id: "sep-3", text: " Note Editor.", plain: true },
];

/** Tokens the eyebrow's bold/italic buttons act on. */
const FORMAT_IDS = ["private", "thoughts", "fast", "open-source", "ai-optional"] as const;
/** Tokens strikethrough acts on — they flip to their `opposite`. */
const STRIKE_IDS = ["private", "fast", "open-source", "ai-optional"] as const;

/**
 * Hero entrance: starts below the resting position, heavily blurred, and
 * glides straight up while the blur clears. The keyframes keep the blur and
 * the upward travel at the same normalized progress, so both finish together
 * instead of the blur clearing while the text is still sliding.
 */
const HERO_EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];
const HERO_REVEAL_FROM = { filter: "blur(14px)", opacity: 0, y: 8 };
const HERO_REVEAL_TO = [
  { filter: "blur(12.5px)", opacity: 0.25, y: 6 },
  { filter: "blur(9.5px)", opacity: 0.55, y: 3.5 },
  { filter: "blur(5px)", opacity: 0.8, y: 1.5 },
  { filter: "blur(0px)", opacity: 1, y: 0 },
];

type NetworkInformation = {
  saveData?: boolean;
  effectiveType?: string;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

/** "poster" = don't fetch any video (data saver / 2G). */
type DemoTier = "high" | "low" | "poster";

function readDemoTier(): DemoTier {
  if (typeof navigator === "undefined") return "high";
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  if (!connection) return "high";
  if (connection.saveData || connection.effectiveType === "slow-2g" || connection.effectiveType === "2g") {
    return "poster";
  }
  if (connection.effectiveType === "3g") return "low";
  return "high";
}

/** Connection quality, so the landing ships the smallest clip that fits. */
function useDemoTier(): DemoTier {
  const [tier, setTier] = useState<DemoTier>("high");
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
    setTier(readDemoTier());
    if (!connection?.addEventListener) return;
    const onChange = () => setTier(readDemoTier());
    connection.addEventListener("change", onChange);
    return () => connection.removeEventListener?.("change", onChange);
  }, []);
  return tier;
}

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
    const activeOrder = orderBy ?? "newest";
    rest.sort((a, b) => {
      if (activeOrder === "newest") return b.createdAt - a.createdAt;
      if (activeOrder === "oldest") return a.createdAt - b.createdAt;
      if (activeOrder === "title-asc" || activeOrder === "title-desc") {
        const at = (a.title || "Untitled").toLowerCase();
        const bt = (b.title || "Untitled").toLowerCase();
        return activeOrder === "title-asc" ? at.localeCompare(bt) : bt.localeCompare(at);
      }
      const ac = (a.content?.length ?? 0) + (a.title?.length ?? 0);
      const bc = (b.content?.length ?? 0) + (b.title?.length ?? 0);
      return activeOrder === "chars-desc" ? bc - ac : ac - bc;
    });
    const sorted = [...pinned, ...rest];
    return { sortedNotes: sorted, orderedIds: sorted.map((n) => n.id) };
  }, [notes, tagFilter, orderBy, tagsCache]);
  const selecting = selectedIds.size > 0;

  const lastAnchorRef = useRef<string | null>(null);
  const heroRef = useRef<HTMLHeadingElement | null>(null);
  const [heroFont, setHeroFont] = useState<"grotesk" | "mono" | "inter">(
    "grotesk",
  );
  const [heroFmt, setHeroFmt] = useState<Record<string, HeroFormat>>({});

  // Editor demo on the landing: theme-matched clip, lighter file on phones
  // and on slow connections (see useDemoTier).
  const { resolvedTheme } = useTheme();
  const isPhone = useIsPhone();
  const demoTier = useDemoTier();
  const demoTheme = resolvedTheme === "light" ? "light" : "dark";
  const demoVariant = isPhone ? "phone" : "desktop";
  const demoSrc =
    demoTier === "poster"
      ? null
      : `/demo/editor-${demoTheme}-${demoVariant}${demoTier === "low" ? "-low" : ""}.mp4`;
  const demoPoster = `/demo/editor-${demoTheme}-${demoVariant}.webp`;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoTimeRef = useRef(0);

  // Remember the playback position so a theme (or phone/desktop) swap can
  // resume the other clip at the same timestamp instead of restarting it.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const save = () => { videoTimeRef.current = video.currentTime; };
    video.addEventListener("timeupdate", save);
    return () => {
      // `video` is the element this effect ran for, even after the keyed
      // remount, so the outgoing clip's position is what gets stored.
      save();
      video.removeEventListener("timeupdate", save);
    };
  }, [demoSrc]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    // React omits the `muted` attribute from server markup, which blocks
    // autoplay; set it here and respect reduced-motion by keeping the poster.
    video.muted = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const resume = videoTimeRef.current;
    const start = () => {
      if (resume > 0) {
        const end = Number.isFinite(video.duration) ? Math.max(0, video.duration - 0.2) : resume;
        try { video.currentTime = Math.min(resume, end); } catch {}
      }
      if (reduce) video.pause();
      else void video.play().catch(() => {});
    };
    if (video.readyState >= 1) start();
    else video.addEventListener("loadedmetadata", start, { once: true });
    return () => video.removeEventListener("loadedmetadata", start);
  }, [demoSrc]);

  const applyHeroFormat = useCallback((cmd: HeroCmd) => {
    const targetIds = cmd === "strike" ? STRIKE_IDS : FORMAT_IDS;
    setHeroFmt((prev) => {
      const allOn = targetIds.every((id) => prev[id]?.[cmd]);
      const next = { ...prev };
      for (const id of targetIds) next[id] = { ...next[id], [cmd]: !allOn };
      return next;
    });
  }, []);

  const heroFontFamily =
    heroFont === "mono"
      ? "var(--space-mono), ui-monospace, monospace"
      : heroFont === "inter"
        ? "var(--font-inter), Inter, ui-sans-serif, sans-serif"
        : "var(--font-space-grotesk), 'Space Grotesk', ui-sans-serif, sans-serif";

  /** One styled word: accent colour, strike-to-opposite, bold and italic. */
  const renderToken = (tok: { id: string; text: string; opposite?: string; accent?: boolean }, accentClass: string) => {
    const f = heroFmt[tok.id];
    const struck = Boolean(f?.strike);
    const label = struck && tok.opposite ? tok.opposite : tok.text;
    // Non-breaking spaces keep words apart inside the animated flex groups
    // (whitespace at an inline-flex edge would otherwise collapse).
    const display = String(label).replace(/ /g, "\u00A0");
    return (
      <span
        data-word={tok.id}
        className={[
          tok.accent ? accentClass : "",
          struck ? "line-through" : "",
          f?.bold ? "font-medium" : "",
          f?.italic ? "italic" : "",
        ].join(" ")}
      >
        {display}
      </span>
    );
  };

  /** One hero line: token content plus its trailing space, as BlurText segments. */
  const toHeroSegments = (tokens: typeof HERO_TOKENS) =>
    tokens.map((tok) => ({
      key: tok.id,
      content: (
        <>
          {renderToken(tok, "text-foreground/90")}
          {tok.space ? "\u00A0" : ""}
        </>
      ),
    }));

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
          for (let i = Math.min(from, to); i <= Math.max(from, to); i++)
            next.add(orderedIds[i]);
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

  const navigateToNote = useCallback(
    (id: string) => {
      transitionPush(router, `/note/${id}`);
    },
    [router],
  );

  const handleNewNote = useCallback(async () => {
    const note = await createNote();
    transitionPush(router, `/note/${note.id}`);
  }, [router]);

  if (loading) {
    // Skeletons mirror the real cards and are clipped to the scroll area, so
    // they fill the screen without ever producing a scrollbar.
    const fill = "h-full min-h-0 overflow-hidden";
    if (view === "grid") {
      return (
        <div className={`grid grid-cols-2 content-start gap-2 px-4 pb-3 sm:gap-3 sm:px-1 lg:grid-cols-3 ${fill}`}>
          {Array.from({ length: 24 }).map((_, idx) => (
            <div
              key={idx}
              className="flex max-h-56 flex-col rounded-xl bg-foreground/[0.03] p-3 sm:max-h-64 sm:p-3.5 dark:bg-foreground/[0.04]"
            >
              <Skeleton className="h-[14px] w-4/5 rounded-sm" />
              <Skeleton className="mt-2 h-3 w-full rounded-sm" />
              <Skeleton className="mt-1.5 h-3 w-5/6 rounded-sm" />
              <Skeleton className="mt-1.5 h-3 w-2/3 rounded-sm" />
              <Skeleton className="mt-4 h-2.5 w-24 rounded-sm" />
            </div>
          ))}
        </div>
      );
    }
    if (view === "masonry") {
      return (
        <div className={`columns-2 gap-2 px-4 pb-3 sm:gap-3 sm:px-1 lg:columns-3 ${fill}`}>
          {Array.from({ length: 24 }).map((_, idx) => (
            <div
              key={idx}
              className="mb-2 flex break-inside-avoid flex-col rounded-xl bg-foreground/[0.03] p-3 sm:mb-3 sm:p-3.5 dark:bg-foreground/[0.04]"
            >
              <Skeleton className="h-[14px] w-4/5 rounded-sm" />
              <Skeleton className="mt-2 h-3 w-full rounded-sm" />
              <Skeleton className="mt-1.5 h-3 w-5/6 rounded-sm" />
              <Skeleton className="mt-1.5 h-3 w-2/3 rounded-sm" />
              <Skeleton className="mt-4 h-2.5 w-24 rounded-sm" />
            </div>
          ))}
        </div>
      );
    }
    return (
      <div className={`flex flex-col ${fill}`}>
        {Array.from({ length: 30 }).map((_, idx) => (
          <div
            key={idx}
            className="flex w-full items-center pb-0.5 sm:px-1 [content-visibility:auto] [contain-intrinsic-size:auto_52px]"
          >
            {/* Desktop checkbox placeholder - matches NoteCard */}
            <div
              className="mr-1 hidden h-8 w-8 shrink-0 items-center justify-center sm:flex"
              aria-hidden="true"
            >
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
      <div className="relative flex min-h-full w-full select-none flex-col items-center px-4 text-center sm:px-0">
        <div className="flex w-full flex-1 flex-col items-center">
          {/* my-auto centres vertically when there is room, and collapses to
              0 when the content is taller than the screen - so nothing gets
              clipped above the scroll area on short desktops. */}
          <div className="my-auto flex w-full flex-col items-center pb-8 sm:pb-0">
        <motion.div
          className="mb-2 inline-flex items-center gap-0.5 rounded-full bg-foreground/[0.04] p-1 text-muted-foreground/70"
          initial={{ opacity: 0, y: -3, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ delay: LANDING_REVEAL.eyebrow / 1000, duration: 0.35, ease: LANDING_EASE }}
        >
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              applyHeroFormat("bold");
            }}
            className={`inline-flex h-5 w-5 items-center justify-center rounded-full transition-colors hover:bg-foreground/[0.06] hover:text-foreground/80 ${
              FORMAT_IDS.every((id) => heroFmt[id]?.bold)
                ? "bg-foreground/[0.07] text-foreground/80"
                : ""
            }`}
            aria-label="Bold"
            aria-pressed={FORMAT_IDS.every((id) => heroFmt[id]?.bold)}
            title="Bold"
          >
            <SolarIcon icon="bold" className="size-3" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              applyHeroFormat("italic");
            }}
            className={`inline-flex h-5 w-5 items-center justify-center rounded-full transition-colors hover:bg-foreground/[0.06] hover:text-foreground/80 ${
              FORMAT_IDS.every((id) => heroFmt[id]?.italic)
                ? "bg-foreground/[0.07] text-foreground/80"
                : ""
            }`}
            aria-label="Italic"
            aria-pressed={FORMAT_IDS.every((id) => heroFmt[id]?.italic)}
            title="Italic"
          >
            <SolarIcon icon="italic" className="size-3" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              applyHeroFormat("strike");
            }}
            className={`inline-flex h-5 w-5 items-center justify-center rounded-full transition-colors hover:bg-foreground/[0.06] hover:text-foreground/80 ${
              STRIKE_IDS.every((id) => heroFmt[id]?.strike)
                ? "bg-foreground/[0.07] text-foreground/80"
                : ""
            }`}
            aria-label="Strikethrough"
            aria-pressed={STRIKE_IDS.every((id) => heroFmt[id]?.strike)}
            title="Strikethrough"
          >
            <SolarIcon icon="strike" className="size-3" />
          </button>
          <div className="mx-0.5 h-3 w-px bg-foreground/10" />
          <div className="flex items-center gap-0.5">
            {(
              [
                { id: "grotesk", label: "Grotesk" },
                { id: "mono", label: "Mono" },
                { id: "inter", label: "Inter" },
              ] as const
            ).map((font) => (
              <button
                key={font.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setHeroFont(font.id);
                }}
                className={`inline-flex h-5 items-center justify-center rounded-full px-1.5 text-[9px] font-medium tracking-wide transition-all ${
                  heroFont === font.id
                    ? "bg-foreground/[0.07] text-foreground/80"
                    : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground/80"
                }`}
                aria-label={`${font.label} font`}
                aria-pressed={heroFont === font.id}
                title={`${font.label} font`}
              >
                {font.label}
              </button>
            ))}
          </div>
        </motion.div>
        <h1
          ref={heroRef}
          className={`mb-2 w-full text-center text-[30px] leading-[1.1] text-foreground/45 dark:text-foreground/30 sm:text-3xl md:text-5xl outline-none ${heroFont === "mono" ? "tracking-[-0.08em]" : "tracking-tight"} ${heroFont === "inter" ? "font-light" : "font-thin"}`}
          style={{ fontFamily: heroFontFamily }}
        >
          <BlurText
            as="span"
            text="A private space"
            segments={toHeroSegments(HERO_TOKENS.slice(0, 3))}
            trigger="load"
            animationFrom={HERO_REVEAL_FROM}
            animationTo={HERO_REVEAL_TO}
            easing={HERO_EASE}
            delay={LANDING_BLUR.heroStagger}
            startDelay={0}
            stepDuration={LANDING_BLUR.stepDuration}
            className="justify-center"
          />
          <BlurText
            as="span"
            text="for your thoughts"
            segments={toHeroSegments(HERO_TOKENS.slice(3))}
            trigger="load"
            animationFrom={HERO_REVEAL_FROM}
            animationTo={HERO_REVEAL_TO}
            easing={HERO_EASE}
            delay={LANDING_BLUR.heroStagger}
            startDelay={LANDING_REVEAL.heroLine2}
            stepDuration={LANDING_BLUR.stepDuration}
            className="justify-center"
          />
        </h1>
        <p
          className="mb-4 w-full overflow-hidden whitespace-nowrap text-center text-[10px] leading-relaxed text-muted-foreground/60 min-[360px]:text-[11px] sm:mb-6 sm:text-sm md:text-base"
          style={{ fontFamily: heroFontFamily }}
        >
          <BlurText
            as="span"
            text="Fast, open-source, and AI optional Note Editor."
            segments={SUBLINE_TOKENS.map((tok) => ({
              key: tok.id,
              content: tok.plain ? tok.text.replace(/ /g, "\u00A0") : renderToken(tok, "text-foreground/85"),
            }))}
            trigger="load"
            direction="bottom"
            delay={LANDING_BLUR.sublineStagger}
            startDelay={LANDING_REVEAL.subline}
            stepDuration={LANDING_BLUR.sublineStepDuration}
            blur={4}
            distance={6}
            className="justify-center"
            style={{ flexWrap: "nowrap" }}
          />
        </p>
        <motion.div
          className="flex w-full flex-row items-center justify-center gap-3 sm:w-auto"
          initial={{ opacity: 0, y: 4, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ delay: LANDING_REVEAL.buttons / 1000, duration: 0.35, ease: LANDING_EASE }}
        >
          <Button
            variant="outline"
            onClick={() => transitionPush(router, "/help")}
            className="w-auto shadow-none"
          >
            Help
          </Button>
          <Button
            onClick={handleNewNote}
            className="w-auto transition-shadow sm:w-auto gap-2"
          >
            <SolarIcon icon="add" className="size-4" />
            Create first note
          </Button>
        </motion.div>
        <motion.div
          className="mb-4 mt-6 w-full rounded-2xl bg-foreground/[0.04] p-1.5 dark:bg-foreground/[0.06] sm:mt-12"
          initial={{ opacity: 0, y: 8, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ delay: LANDING_REVEAL.video / 1000, duration: 0.5, ease: LANDING_EASE }}
        >
          {demoSrc ? (
            <video
              key={demoSrc}
              ref={videoRef}
              className="block aspect-video w-full rounded-[10px] object-cover"
              poster={demoPoster}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-label="n0t3s editor demo"
            >
              <source src={demoSrc} type="video/mp4" />
            </video>
          ) : (
            // Data saver / 2G: keep the frame, skip the download entirely.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={demoPoster}
              alt="n0t3s editor demo"
              className="block aspect-video w-full rounded-[10px] object-cover"
            />
          )}
        </motion.div>
          </div>
        </div>
        <motion.h2
          className="pointer-events-none mt-2 h-[0.82em] w-full select-none overflow-hidden text-center text-[6rem] leading-none text-foreground/10 sm:mt-4 sm:text-9xl md:text-[9rem] [mask-image:linear-gradient(to_bottom,#000_15%,rgba(0,0,0,0.55)_55%,transparent_92%)] [-webkit-mask-image:linear-gradient(to_bottom,#000_15%,rgba(0,0,0,0.55)_55%,transparent_92%)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: LANDING_REVEAL.watermark / 1000, duration: 0.6, ease: "easeOut" }}
        >
          N0T3S
        </motion.h2>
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
    <div
      className="relative w-full max-w-full"
      style={{ height: rowVirtualizer.getTotalSize() }}
    >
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
