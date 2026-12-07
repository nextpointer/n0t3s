import { getNoteEditor } from "@/lib/editor-registry";

/**
 * Runs `fn` with the note textarea rendered, editable and focused.
 *
 * In read/preview mode OverType hides the textarea (`display: none`), and both
 * `execCommand` edits and the native undo/redo commands silently do nothing
 * against a hidden element. Programmatic writes (`setRangeText`, `value = …`)
 * would "work" there but bypass the browser's edit history entirely, which is
 * what left AI rewrites un-undoable. Flipping to edit mode for the duration of
 * the command keeps every change on the same native stack, then restores the
 * reader's mode.
 *
 * Returns `fn`'s result, or null when there is no registered editor.
 */
export function withEditableTextarea<T>(
  fn: (textarea: HTMLTextAreaElement) => T,
  options: { restoreMode?: boolean } = {},
): T | null {
  const { restoreMode = true } = options;
  const editor = getNoteEditor();
  const textarea = editor?.textarea as HTMLTextAreaElement | undefined;
  if (!editor || !textarea) return null;

  const inPreview = editor.container?.dataset.mode === "preview";
  if (inPreview) editor.showNormalEditMode?.();

  try {
    try {
      textarea.focus({ preventScroll: true });
    } catch {
      // Focus can fail while the element is being re-rendered; the edit
      // commands below simply no-op in that case.
    }
    return fn(textarea);
  } finally {
    if (inPreview && restoreMode) editor.showPreviewMode?.();
  }
}

/**
 * Walk the browser's native undo/redo stack — the same one Ctrl+Z and the OS
 * edit menu drive. Routing through {@link withEditableTextarea} means the
 * toolbar arrows also work while the note is in read mode.
 */
export function nativeHistory(command: "undo" | "redo"): void {
  withEditableTextarea(() => {
    document.execCommand(command);
  });
}
