import { getNotes } from "./storage";

export type WikiLinkTrigger = { start: number; query: string };

/** Detect `[[query` at caret, outside fenced/inline code. */
export function getWikiLinkTriggerAt(source: string, caret: number): WikiLinkTrigger | null {
  if (caret <= 0 || caret > source.length) return null;

  const lineStart = source.lastIndexOf("\n", caret - 1) + 1;
  const lineBefore = source.slice(lineStart, caret);

  // Inline code: odd number of backticks before caret on this line.
  const backticks = (lineBefore.match(/`/g) ?? []).length;
  if (backticks % 2 === 1) return null;

  // Fenced code: unmatched opening fence above caret.
  let opening: string | null = null;
  for (const lineText of source.slice(0, caret).split("\n")) {
    const open = /^ {0,3}(`{3,})[^`]*$/.exec(lineText);
    if (opening) {
      if (new RegExp(`^ {0,3}${opening}[\\t ]*$`).test(lineText)) opening = null;
      continue;
    }
    if (open) opening = open[1];
  }
  if (opening) return null;

  // Find nearest `[[` before caret on same line, with no closing `]]` between.
  const openIdx = lineBefore.lastIndexOf("[[");
  if (openIdx === -1) return null;
  const afterOpen = lineBefore.slice(openIdx + 2);
  if (afterOpen.includes("]]") || afterOpen.includes("\n")) return null;
  // Avoid triggering inside a markdown link target like [text](...[[... not likely but safe)
  const start = lineStart + openIdx;
  return { start, query: afterOpen };
}

export async function getWikiNoteTitles(excludeId?: string): Promise<string[]> {
  const notes = await getNotes();
  const seen = new Set<string>();
  const titles: string[] = [];
  for (const n of notes) {
    if (excludeId && n.id === excludeId) continue;
    const t = (n.title || "").trim();
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    titles.push(t);
  }
  titles.sort((a, b) => a.localeCompare(b));
  return titles;
}
