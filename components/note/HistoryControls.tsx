"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SolarIcon } from "@/lib/icons";
import { getNoteEditor } from "@/lib/editor-registry";
import { nativeHistory } from "@/lib/editor-history";

/**
 * Mirrors the native undo/redo stack so the arrows can enable/disable.
 *
 * Stack depth is not exposed by the DOM, so this tracks it from edit events:
 * any edit enables undo and clears redo, an undo enables redo, and
 * `queryCommandEnabled` decides when a direction is spent. That query is only
 * trusted in browsers proven to answer it for textareas (it reports true right
 * after an edit); elsewhere the textarea value is compared with the content the
 * editor opened with, and redo depth is counted from undo/redo events.
 */
function useHistoryAvailability(): { canUndo: boolean; canRedo: boolean } {
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const baselineRef = useRef("");
  const redoDepthRef = useRef(0);
  // null = not detected yet, true/false = whether queryCommandEnabled works.
  const querySupportedRef = useRef<boolean | null>(null);

  useEffect(() => {
    const query = (command: "undo" | "redo") => {
      try {
        // Only meaningful while the editable has focus; every caller below
        // runs while the note textarea is focused.
        return document.queryCommandEnabled(command);
      } catch {
        return false;
      }
    };

    /** Detects a new note/editor (note switch, theme rebuild) and resets. */
    const syncEditor = () => {
      const ta = getNoteEditor()?.textarea ?? null;
      if (ta === textareaRef.current) return;
      textareaRef.current = ta;
      baselineRef.current = ta?.value ?? "";
      redoDepthRef.current = 0;
      setCanUndo(false);
      setCanRedo(false);
    };

    const onInput = (event: Event) => {
      syncEditor();
      const ta = textareaRef.current;
      // The title field and dialogs have their own history.
      if (!ta || event.target !== ta) return;

      const inputType = (event as InputEvent).inputType;
      if (inputType === "historyUndo" || inputType === "historyRedo") {
        if (querySupportedRef.current === null) {
          const supported = query("undo") || query("redo");
          if (supported) querySupportedRef.current = true;
        }
        const supported = querySupportedRef.current === true;
        if (inputType === "historyUndo") {
          redoDepthRef.current += 1;
          setCanRedo(supported ? query("redo") : true);
          setCanUndo(supported ? query("undo") : ta.value !== baselineRef.current);
        } else {
          redoDepthRef.current = Math.max(0, redoDepthRef.current - 1);
          setCanRedo(supported ? query("redo") : redoDepthRef.current > 0);
          setCanUndo(supported ? query("undo") : true);
        }
        return;
      }

      // A normal edit: undo is available and the redo branch is dropped.
      if (querySupportedRef.current === null) {
        querySupportedRef.current = query("undo");
      }
      redoDepthRef.current = 0;
      setCanUndo(true);
      setCanRedo(false);
    };

    // AI/external rewrites are edits too (they bypass typing).
    const onExternal = () => {
      syncEditor();
      redoDepthRef.current = 0;
      setCanUndo(true);
      setCanRedo(false);
    };

    const onFocus = () => syncEditor();

    document.addEventListener("input", onInput, true);
    document.addEventListener("focusin", onFocus);
    window.addEventListener("note:history", onExternal);
    window.addEventListener("note:ai-applied", onExternal);
    syncEditor();
    return () => {
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("focusin", onFocus);
      window.removeEventListener("note:history", onExternal);
      window.removeEventListener("note:ai-applied", onExternal);
    };
  }, []);

  return { canUndo, canRedo };
}

export const HistoryControls = memo(function HistoryControls() {
  const { canUndo, canRedo } = useHistoryAvailability();
  const handleUndo = useCallback(() => nativeHistory("undo"), []);
  const handleRedo = useCallback(() => nativeHistory("redo"), []);
  const keepFocus = (e: React.MouseEvent) => e.preventDefault();

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="size-8 px-0"
        onMouseDown={keepFocus}
        onClick={handleUndo}
        disabled={!canUndo}
        aria-label="Undo"
        title="Undo (Ctrl/Cmd+Z)"
      >
        <SolarIcon icon="undo" className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="size-8 px-0"
        onMouseDown={keepFocus}
        onClick={handleRedo}
        disabled={!canRedo}
        aria-label="Redo"
        title="Redo (Ctrl/Cmd+Shift+Z)"
      >
        <SolarIcon icon="redo" className="h-4 w-4" />
      </Button>
    </>
  );
});
