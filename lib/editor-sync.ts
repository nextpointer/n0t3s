/**
 * Scroll synchronisation for the OverType editor.
 *
 * OverType stacks a transparent <textarea> over the rendered preview: the
 * caret and selection live in the textarea, the glyphs come from the preview.
 * The two layers only look aligned while they share the same scroll offset,
 * and OverType mirrors scrolling in exactly one place - when the textarea
 * itself fires a scroll event (`handleScroll`) - plus inside its internal
 * `_updateAutoHeight`.
 *
 * Anything that moves the caret or rebuilds metrics *programmatically*
 * bypasses that mirror, and then the caret sits over different text:
 *
 * - a font change (`reinit()` re-renders the preview, then the app restores
 *   the textarea's old scrollTop without re-mirroring it);
 * - an AI rewrite (the splice moves the caret and scrolls the textarea, then
 *   `updatePreview()` re-renders without re-syncing);
 * - an async code highlight (the preview grows after the scroll was synced);
 * - an over-limit paste (the value is rewritten and the caret jumps).
 *
 * Call this right after any of those, once the browser has applied the edit.
 */
export function syncEditorScroll(
  instance: { textarea?: HTMLTextAreaElement; preview?: HTMLElement } | null,
): void {
  const textarea = instance?.textarea;
  const preview = instance?.preview;
  if (!textarea || !preview) return;
  if (preview.scrollTop !== textarea.scrollTop) preview.scrollTop = textarea.scrollTop;
  if (preview.scrollLeft !== textarea.scrollLeft) preview.scrollLeft = textarea.scrollLeft;
}
