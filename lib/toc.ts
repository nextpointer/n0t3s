export type TocItem = {
  /** 1 = h1, 2 = h2, 3 = h3 */
  level: 1 | 2 | 3;
  text: string;
  /** Character offset of the heading in the markdown source. */
  offset: number;
  /** 0-based line number. */
  line: number;
};

const FENCE = /^\s{0,3}(`{3,}|~{3,})/;
const HEADING = /^(#{1,3})\s+(.+?)\s*#*\s*$/;

/**
 * Pull h1-h3 headings out of a markdown note.
 *
 * Fenced code blocks are skipped, so a `# comment` inside a snippet never
 * shows up in the outline.
 */
export function extractToc(markdown: string): TocItem[] {
  const items: TocItem[] = [];
  const lines = (markdown ?? "").split("\n");
  let offset = 0;
  let fence: string | null = null;

  for (let line = 0; line < lines.length; line++) {
    const text = lines[line];
    const fenceMatch = FENCE.exec(text);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
      offset += text.length + 1;
      continue;
    }
    if (!fence) {
      const m = HEADING.exec(text);
      if (m) {
        // Strip inline markdown so the outline reads as plain text.
        const clean = m[2].replace(/[*_`~]/g, "").trim();
        if (clean) items.push({ level: m[1].length as 1 | 2 | 3, text: clean, offset, line });
      }
    }
    offset += text.length + 1;
  }
  return items;
}
