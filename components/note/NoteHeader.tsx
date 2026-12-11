"use client";

import { memo, useCallback } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { HistoryControls } from "./HistoryControls";
import { SolarIcon } from "@/lib/icons";
import {
  unsavedAtom,
  autoSaveAtom,
  savePromptDialogOpenAtom,
  navigationTargetAtom,
  discardEmptyNoteAtom,
  exportDialogOpenAtom,
  deleteDialogOpenAtom,
} from "@/store/noteAtom";
import { transitionPush } from "@/lib/view-transition";

/**
 * Top bar: a back arrow on the left, undo/redo and the document actions
 * (export, delete) on the right. Preferences live behind the gear in the
 * bottom bar.
 * The arrow runs the same safe-exit path as the bottom bar's notes button
 * (quiet-drop empty drafts, prompt on unsaved manual edits) so leaving a
 * note never loses work regardless of which control is used.
 */
export const NoteHeader = memo(function NoteHeader({ temp }: { temp?: boolean }) {
  const unsaved = useAtomValue(unsavedAtom);
  const autoSave = useAtomValue(autoSaveAtom);
  const setShowPrompt = useSetAtom(savePromptDialogOpenAtom);
  const setTarget = useSetAtom(navigationTargetAtom);
  const discardIfEmpty = useSetAtom(discardEmptyNoteAtom);
  const setExportOpen = useSetAtom(exportDialogOpenAtom);
  const setDeleteOpen = useSetAtom(deleteDialogOpenAtom);
  const router = useRouter();

  const handleBack = useCallback(async () => {
    if (await discardIfEmpty()) {
      transitionPush(router, "/");
      return;
    }
    if (unsaved && !autoSave) {
      setTarget("/");
      setShowPrompt(true);
    } else {
      transitionPush(router, "/");
    }
  }, [unsaved, autoSave, router, setTarget, setShowPrompt, discardIfEmpty]);

  return (
    <div className="fixed top-0 left-0 w-screen xl:w-5xl md:left-1/2 md:-translate-x-1/2 z-50 md:border-b-1 md:border-dashed flex justify-between items-center gap-2 p-2">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => void handleBack()}
          aria-label="Back to notes"
          title="All notes"
          className="flex size-8 items-center justify-center rounded-md text-foreground/45 transition-colors hover:text-foreground/90"
        >
          <SolarIcon icon="back" className="size-[15px]" />
        </button>
        {temp ? (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-foreground/[0.06] px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
            title="Temporary note — auto-deletes in 24 hours"
          >
            <SolarIcon icon="temp" className="size-3" />
            Temp
          </span>
        ) : null}
      </div>
      <div data-onboarding="top-actions" className="flex items-center gap-1">
        <HistoryControls />
        <button
          type="button"
          onClick={() => setExportOpen(true)}
          aria-label="Export note"
          title="Export"
          className="flex size-8 items-center justify-center rounded-md text-foreground/45 transition-colors hover:text-foreground/90"
        >
          <SolarIcon icon="export" className="size-[15px]" />
        </button>
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          aria-label="Delete note"
          title="Delete"
          className="flex size-8 items-center justify-center rounded-md text-foreground/45 transition-colors hover:text-destructive"
        >
          <SolarIcon icon="delete" className="size-[15px]" />
        </button>
      </div>
    </div>
  );
});
