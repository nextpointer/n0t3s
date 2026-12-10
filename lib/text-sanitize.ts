/**
 * Clean up text that arrives from elsewhere - a paste out of a chat UI or an
 * AI reply - before it reaches the editor.
 *
 * The editor draws a transparent textarea over a rendered preview, so both
 * layers must lay the same characters out identically. Copying from web chat
 * interfaces carries characters that survive the clipboard invisibly and can
 * wrap differently in the two layers: non-breaking spaces, zero-width marks,
 * byte-order marks, CRLF line endings and half-decoded HTML entities. They are
 * also invisible to the reader, who then sees the caret drift.
 */
export function sanitizePastedText(input: string): string {
  return input
    .replace(/\r\n?/g, "\n")
    .replace(/\u00A0/g, " ")
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
    .replace(/&#x20;/gi, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    // Ampersand last so a decoded entity is never decoded twice.
    .replace(/&amp;/g, "&");
}
