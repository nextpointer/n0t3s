"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";
import {
  unsavedAtom,
  saveLoadingAtom,
  autoSaveAtom,
  zenMode,
  search,
  viewModeAtom,
  persistZenMode,
  contentAtom,
  titleAtom,
  showTocAtom,
} from "@/store/noteAtom";
import { SolarIcon } from "@/lib/icons";
import { ConfigMenu } from "./ConfigMenu";
import { transitionPush } from "@/lib/view-transition";
import { canCopyText, getPlainText } from "@/lib/export-note";

interface NoteActionsProps {
  save: (isAutoSave?: boolean) => void;
}

export const NoteActions = memo(function NoteActions({ save }: NoteActionsProps) {
  const [zen, setZenMode] = useAtom(zenMode);
  const [viewMode, setViewMode] = useAtom(viewModeAtom);
  const router = useRouter();

  const handleToggleZen = useCallback(() => {
    const next = !zen;
    setZenMode(next);
    persistZenMode(next);
  }, [zen, setZenMode]);

  const previewing = viewMode === "preview";
  const handleTogglePreview = useCallback(() => {
    setViewMode(previewing ? "edit" : "preview");
  }, [previewing, setViewMode]);

  const unsaved = useAtomValue(unsavedAtom);
  const loading = useAtomValue(saveLoadingAtom);
  const autoSave = useAtomValue(autoSaveAtom);
  const setSearchOpen = useSetAtom(search);
  const content = useAtomValue(contentAtom);
  const title = useAtomValue(titleAtom);
  const showToc = useAtomValue(showTocAtom);
  const [copyBusy, setCopyBusy] = useState(false);

  const stats = useMemo(() => {
    const t = content || "";
    const words = t.trim() ? t.trim().split(/\s+/).length : 0;
    return { words, chars: t.length };
  }, [content]);

  const plainText = useMemo(() => getPlainText(content || ""), [content]);
  const copyAllowed = canCopyText(plainText);
  const noteIsEmpty = !((title || "").trim() || (content || "").trim());

  const handleSave = useCallback(() => {
    save(false);
  }, [save]);

  const handleCopy = useCallback(async () => {
    if (copyBusy || !copyAllowed || noteIsEmpty) return;
    setCopyBusy(true);
    try {
      await navigator.clipboard.writeText(plainText);
      toast.success("Copied");
    } catch (error) {
      console.error("Copy failed:", error);
      toast.error("Couldn't copy note");
    } finally {
      setCopyBusy(false);
    }
  }, [copyBusy, copyAllowed, noteIsEmpty, plainText]);

  return (
    <div className="note-actions-bar md:relative fixed inset-x-0 bottom-0 md:inset-x-auto md:right-8 md:left-0 flex flex-row h-11 md:h-auto pb-[max(0.35rem,env(safe-area-inset-bottom))] md:pb-1 gap-1 md:gap-3 items-center justify-evenly md:justify-between bg-background/95 backdrop-blur md:bg-transparent md:backdrop-blur-none border-t border-border/40 md:border-0 z-30">
      {/* Desktop: word/char counter, vertically middle-aligned with the bottom
          icons (shares their md:mt-10 offset). Hidden on phone. */}
      <div
        className="note-stats pointer-events-none hidden md:mt-10 md:flex items-center gap-3 text-[10px] tracking-[0.16em] text-muted-foreground md:p-1"
        style={{ fontFamily: "'Jetbrains Mono', 'Space Mono', monospace" }}
        aria-label={`${stats.words} words, ${stats.chars} characters`}
      >
        <span>{stats.words.toLocaleString()} words</span>
        <span aria-hidden className="text-muted-foreground/60">·</span>
        <span>{stats.chars.toLocaleString()} chars</span>
      </div>
      <div className="flex w-full flex-row items-center justify-between px-4 md:w-auto md:justify-end md:gap-3 md:px-0">
      {showToc && (
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("note:toc"))}
          aria-label="Table of contents"
          title="Contents"
          className="cursor-pointer rounded-full p-2.5 md:mt-10 md:p-1 text-foreground/45 transition-colors hover:text-foreground/90"
        >
          <SolarIcon icon="toc" className="size-[15px] pointer-events-none" />
        </button>
      )}

      {!zen && (
        <button
          type="button"
          onClick={() => setSearchOpen("notes")}
          aria-label="Open notes list"
          title="Notes (Ctrl+O)"
          className="cursor-pointer rounded-full p-2.5 md:mt-10 md:p-1 text-foreground/45 transition-colors hover:text-foreground/90"
        >
          <SolarIcon icon="notes" className="size-[15px] pointer-events-none" />
        </button>
      )}

      {!zen && (
        <button
          type="button"
          onClick={() => setSearchOpen("commands")}
          aria-label="Command palette"
          title="Commands (Ctrl+P)"
          className="cursor-pointer rounded-full p-2.5 md:mt-10 md:p-1 text-foreground/45 transition-colors hover:text-foreground/90"
        >
          <SolarIcon icon="search" className="size-[15px] pointer-events-none" />
        </button>
      )}

      <button
        type="button"
        onClick={handleTogglePreview}
        aria-pressed={previewing}
        aria-label="Toggle read mode"
        title="Read mode (Ctrl+/)"
        className={cn(
          "cursor-pointer rounded-full p-2.5 md:mt-10 md:p-1 transition-colors",
          previewing ? "text-foreground/90" : "text-foreground/45 hover:text-foreground/90",
        )}
      >
        <SolarIcon icon="read" className="size-[15px] pointer-events-none" />
      </button>

      {zen ? (
        <button
          type="button"
          onClick={handleToggleZen}
          aria-label="Exit zen mode"
          title="Exit zen mode (Ctrl+Shift+Z)"
          className="cursor-pointer rounded-full p-2.5 md:mt-10 md:p-1 text-foreground/45 transition-colors hover:text-foreground/90"
        >
          <SolarIcon icon="zenExit" className="size-[15px] pointer-events-none" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleToggleZen}
          aria-label="Enter zen mode"
          title="Zen mode (Ctrl+Shift+Z)"
          className="cursor-pointer rounded-full p-2.5 md:mt-10 md:p-1 text-foreground/45 transition-colors hover:text-foreground/90"
        >
          <SolarIcon icon="zen" className="size-[15px] pointer-events-none" />
        </button>
      )}

      {/* leaving a note · finding · reading · focus · prefs · save */}

      {!zen && (
        <button
          type="button"
          onClick={() => transitionPush(router, "/help")}
          aria-label="Help and shortcuts"
          title="Help & shortcuts (?)"
          className="cursor-pointer rounded-full p-2.5 md:mt-10 md:p-1 text-foreground/45 transition-colors hover:text-foreground/90"
        >
          <SolarIcon icon="help" className="size-[15px] pointer-events-none" />
        </button>
      )}

      {!zen && <ConfigMenu />}

      {!zen && !autoSave && (
        <Button
          variant={unsaved ? "default" : "ghost"}
          className="h-8 min-w-[4.5rem] justify-center rounded-full px-3 text-xs sm:text-sm md:mt-10"
          onClick={handleSave}
          disabled={!unsaved || loading}
        >
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <Loader className="text-background" /> Saving
            </span>
          ) : (
            "Save"
          )}
        </Button>
      )}

      {!zen && (
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copy note"
          title={!copyAllowed ? "Note too large to copy" : noteIsEmpty ? "Nothing to copy" : "Copy note"}
          disabled={copyBusy || !copyAllowed || noteIsEmpty}
          className={cn(
            "order-first cursor-pointer rounded-full p-2.5 transition-colors md:order-last md:mt-10 md:p-1",
            copyBusy || !copyAllowed || noteIsEmpty
              ? "text-foreground/20"
              : "text-foreground/45 hover:text-foreground/90",
          )}
        >
          <SolarIcon icon="copy" className="size-[15px] pointer-events-none" />
        </button>
      )}
      </div>
    </div>
  );
});
