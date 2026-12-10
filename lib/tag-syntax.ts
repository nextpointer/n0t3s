import OverTypeLib from "overtype";
import { renderTagsInLine } from "@/lib/tag-parse";

/**
 * Binds the inline `#tag` renderer to OverType's parser. Kept apart from
 * tag-parse.ts so the pure tag helpers (used by note cards, filters, storage)
 * never pull the editor into their bundle.
 */
let tagSyntaxInstalled = false;

/**
 * Register the tag renderer with OverType's parser. Safe to call repeatedly
 * (ownership is recorded in module state), and global by design — one
 * parser class drives every editor instance, so the help page's read-only
 * editor renders tag pills without extra wiring.
 */
export function installTagSyntax(): void {
  if (tagSyntaxInstalled) return;
  // The library's types blur the constructor/namespace boundary, but at
  // runtime the default export is the constructor carrying a static parser.
  const parserClass = (OverTypeLib as unknown as {
    MarkdownParser: { setCustomSyntax(processor: (html: string) => string): void };
  }).MarkdownParser;
  parserClass.setCustomSyntax(renderTagsInLine);
  tagSyntaxInstalled = true;
}
