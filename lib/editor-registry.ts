/**
 * Registry for the open note editor.
 *
 * The toolbar (HistoryControls) renders outside the editor component tree, so
 * it cannot read `editorRef` directly. NoteContent registers its instance on
 * mount and unregisters on teardown; the note editor is a singleton, so one
 * slot is all that is needed. Using glass-easel DOM queries instead would
 * risk grabbing the command palette's preview editor or the help page's
 * read-only demo.
 */

import type { ToolbarEditor } from "@/components/note/EditorToolbar";

/**
 * The real OverType instance exposes more than the toolbar buttons need.
 * These members are optional so lightweight stand-ins still satisfy the type,
 * while history/AI helpers can drive the editor's view mode without casting.
 */
export type RegisteredEditor = ToolbarEditor & {
  /** Root element; `container.dataset.mode` is "normal" | "plain" | "preview". */
  container?: HTMLElement;
  showNormalEditMode?: () => unknown;
  showPreviewMode?: () => unknown;
  updatePreview?: () => void;
};

let noteEditor: RegisteredEditor | null = null;

export function registerNoteEditor(editor: RegisteredEditor | null): void {
  noteEditor = editor;
}

export function getNoteEditor(): RegisteredEditor | null {
  return noteEditor;
}
