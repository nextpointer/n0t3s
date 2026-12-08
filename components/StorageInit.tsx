"use client";

import { useEffect } from "react";
import { useSetAtom } from "jotai";
import {
  autoSaveAtom,
  zenMode,
  toolbarEnabledAtom,
  aiEnabledAtom,
  previewColorsAtom,
  editorFontSizeAtom,
  editorFontFamilyAtom,
  spellCheckAtom,
  storageReadyAtom,
  notesViewAtom,
  showTocAtom,
  loadPersistedSettings,
} from "@/store/noteAtom";
import { migrateFromLocalStorage, migrateTagsToInline } from "@/lib/storage";

export function StorageInit() {
  const setAutoSave = useSetAtom(autoSaveAtom);
  const setZenMode = useSetAtom(zenMode);
  const setToolbarEnabled = useSetAtom(toolbarEnabledAtom);
  const setAiEnabled = useSetAtom(aiEnabledAtom);
  const setPreviewColors = useSetAtom(previewColorsAtom);
  const setEditorFontSize = useSetAtom(editorFontSizeAtom);
  const setEditorFontFamily = useSetAtom(editorFontFamilyAtom);
  const setSpellCheck = useSetAtom(spellCheckAtom);
  const setStorageReady = useSetAtom(storageReadyAtom);
  const setNotesView = useSetAtom(notesViewAtom);
  const setShowToc = useSetAtom(showTocAtom);

  useEffect(() => {
    migrateFromLocalStorage();
    // Note/list loading waits for this: an editor that loads mid-migration
    // could autosave untouched (pre-seed) content over the rewritten record.
    migrateTagsToInline().finally(() => setStorageReady(true));
    loadPersistedSettings(
      setAutoSave,
      setZenMode,
      setToolbarEnabled,
      setAiEnabled,
      setPreviewColors,
      setEditorFontSize,
      setSpellCheck,
      setNotesView,
      setEditorFontFamily,
      setShowToc,
    );
  }, [
    setAutoSave,
    setZenMode,
    setToolbarEnabled,
    setAiEnabled,
    setPreviewColors,
    setEditorFontSize,
    setEditorFontFamily,
    setSpellCheck,
    setStorageReady,
    setNotesView,
    setShowToc,
  ]);

  return null;
}
