"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ReadOnlyEditor } from "@/components/ReadOnlyEditor";
import { SheetLite } from "@/components/ui/sheet-lite";
import { SolarIcon } from "@/lib/icons";
import { useRouter } from "next/navigation";
import { transitionBack } from "@/lib/view-transition";
import { extractToc, type TocItem } from "@/lib/toc";
import { TocList, TocRail, useCompactToc } from "@/components/note/TableOfContents";

const HELP_CONTENT = `
# n0t3s manual

**n0t3s** is a fast, private, local-first markdown notebook. Your notes live in this browser's storage, and AI runs only when you ask for it.

> New here? Read **Getting started**, then **Writing**. The rest is reference.

---

## Getting started

### Create a note

- Press the **+** button (top right) or open \`/new\`.
- On a phone, **hold** the create button to make a **temporary note**.
- On desktop, the clock button next to **+** does the same.

Temporary notes show a clock and delete themselves after 24 hours.

### Open a note

Click any card on the home list. Coming back keeps your filters, sort order and view.

### Pin a note

Write \`#pin\` anywhere in a note - it jumps to the top of the list.

### Delete a note

Settings (top bar) → Delete, or select notes and use the bulk Delete. Export first if you want a copy: deletion is permanent.

---

## Writing

Markdown is styled as you type:

- \`**bold**\` becomes **bold**, \`*italic*\` becomes *italic*, \`~~struck~~\` becomes ~~struck~~
- \`# Heading\` up to \`###### Heading 6\` (a space after the #s)
- \`> quote\` becomes a blockquote
- \`- item\` is a bullet, \`1. item\` a numbered list
- \`[label](https://example.com)\` is a link
- \`---\` on its own line draws a divider

### Tasks

\`- [ ] todo\` renders a checkbox and \`- [x] done\` a ticked one. Put the caret on the line and press \`Ctrl+Enter\` to tick it, or \`Ctrl+D\` to add or remove the todo marker. In read mode you can click the checkbox or the whole row.

- [ ] try the AI
- [x] read the manual

### Code

Wrap inline code in backticks. For a highlighted block, start a line with three backticks and a language name (\`js\`, \`ts\`, \`py\`, \`rs\`, ...).

### Save

Notes autosave. With autosave off (Config → Auto Save) use the palette's **Save** command or the Save button in the bottom bar.

---

## Tags

Type \`#anything\` and it becomes a tag pill, like #work. Tags are part of the text - delete the text and the tag is gone.

- \`#pin\` pins the note.
- Filter by tag with the funnel on the home list.
- The palette (\`Ctrl+O\`) searches notes and tags together.

---

## Wiki links

\`[[Note title]]\` links notes. Typing \`[[\` opens suggestions - pick with the arrow keys and Enter.

- Clicking a link in read mode opens that note.
- If it does not exist, opening it creates a note with that title.

---

## Reading and views

The eye button (or \`Ctrl+/\`) toggles **read mode**: rendered markdown, no syntax markers.

The view menu switches the editor between:

- **Edit** - markdown with styling
- **Raw** - plain text
- **Preview** - rendered output

The home list can show notes as **list**, **grid** or **masonry** - the choice is remembered.

### Zen mode

\`Ctrl+Shift+Space\` hides everything except the note.

### Table of contents

When enabled, the outline follows the right dotted rail (or opens as a sheet on a phone) from the contents button in the bottom bar.

---

## Formatting toolbar

The pill above the writing area formats **bold**, *italic*, strikethrough, inline code, headings **H1-H6**, bullet / numbered / task lists, quotes, links, dates and a divider. A button lights up when the caret is inside that kind of text.

On phones the toolbar sits above the keyboard and shows actions first - tap **T** for the format icons.

Hide it in Config → **Show toolbar**.

Handy shortcuts: \`Ctrl+B\` bold, \`Ctrl+I\` italic, \`Ctrl+K\` insert link.

---

## AI

AI is **off until you enable it**: Config → **No AI** (switch it off) or the palette command *Toggle AI features*.

Then select text and use:

- the right-click menu → **Rewrite**, **Summarize**, **Fix grammar**, **Prompt**
- \`Ctrl+Shift+R\` rewrite, \`Ctrl+Shift+S\` summarize, \`Ctrl+Shift+G\` grammar, \`Ctrl+Shift+E\` expand, \`Ctrl+Shift+M\` simplify, \`Ctrl+Shift+Q\` todo
- the sparkle next to the title to generate a title

Every AI edit lands in the undo history - \`Ctrl+Z\` reverts it.

---

## Command palette and search

- \`Ctrl+P\` - run commands
- \`Ctrl+O\` - search notes and tags

The two hop between each other while the palette is open.

---

## Export and share

Settings → Export offers **Markdown**, **Text**, **HTML**, **PDF** and **Picture**, plus Copy / Share where the browser supports it. The copy button in the bottom bar copies the whole note.

---

## Config

The sliders icon in the bottom bar holds:

- font size and family
- show toolbar
- table of contents
- spell check
- auto save
- preview colours
- AI

---

## Shortcuts

### Everywhere

- \`Ctrl+P\` - command palette
- \`Ctrl+O\` - search notes
- \`Ctrl+/\` - read mode
- \`Ctrl+Shift+Space\` - zen mode
- \`Ctrl+Z\` / \`Ctrl+Shift+Z\` - undo / redo

### Writing

- \`Ctrl+B\` / \`Ctrl+I\` - bold / italic
- \`Ctrl+K\` - insert link
- \`Ctrl+D\` - toggle the todo marker on the line
- \`Ctrl+Enter\` - tick the task at the caret
- \`Shift+Enter\` - new line without continuing a list

### Navigation

- \`Ctrl+Home\` / \`Ctrl+End\` - start / end of the note
- \`Home\` / \`End\` - start / end of the line
- \`Ctrl+←\` / \`Ctrl+→\` - one word at a time

### AI (when enabled)

- \`Ctrl+Shift+R\` rewrite, \`Ctrl+Shift+S\` summarize, \`Ctrl+Shift+G\` grammar
- \`Ctrl+Shift+E\` expand, \`Ctrl+Shift+M\` simplify, \`Ctrl+Shift+Q\` todo list

---

## Tips

- **Quick capture**: open \`/new\` - the editor is ready with the title focused.
- **Keep a scratch pad**: make a temporary note (hold the create button on a phone) and let it expire.
- **Find anything fast**: \`Ctrl+O\` searches titles, text and tags together.
- **One thought per note** makes wiki links and tags work better than one huge note.
- **Undo covers AI**: every rewrite, summary or generated title can be reverted with \`Ctrl+Z\`.

---

## Privacy and storage

Notes are stored in this browser's **IndexedDB** - no account, no server. The only network calls are the app itself and the AI requests you trigger (which send the text you selected). Clearing site data removes your notes, so export anything important.

The app installs as a PWA and keeps working offline once loaded.

---

*That's everything. Enjoy writing.*
`;

/** Keeps the outline of the docs in sync with the scroll and the rail. */
function HelpTableOfContents({ content, mode }: { content: string; mode: "normal" | "preview" }) {
  const items = useMemo(() => extractToc(content), [content]);
  const [active, setActive] = useState(0);
  const [extent, setExtent] = useState<{ top: number; height: number } | null>(null);
  const [open, setOpen] = useState(false);
  const compact = useCompactToc();
  const asideRef = useRef<HTMLElement>(null);
  const [railInset, setRailInset] = useState(12);
  // Start the dotted segments exactly where the curve begins.
  useLayoutEffect(() => {
    const el = asideRef.current;
    if (!el) return;
    const pad = parseFloat(getComputedStyle(el).paddingTop) || 0;
    setRailInset(el.offsetTop + pad);
  }, [extent, compact]);

  useEffect(() => {
    const textarea = document.getElementById("help-docs")?.querySelector<HTMLTextAreaElement>("textarea");
    const preview = document.getElementById("help-docs")?.querySelector<HTMLElement>(".overtype-preview");
    const target = mode === "preview" ? preview : textarea;
    if (!target) return;
    const update = () => {
      if (mode === "preview" && preview) {
        const headings = [...preview.querySelectorAll("h1, h2, h3")];
        const edge = preview.getBoundingClientRect().top + 32;
        let next = 0;
        headings.forEach((heading, i) => {
          if (heading.getBoundingClientRect().top <= edge) next = Math.min(i, items.length - 1);
        });
        setActive(next);
        return;
      }
      if (!textarea) return;
      const lineHeight = parseFloat(getComputedStyle(textarea).lineHeight) || 26;
      const topLine = Math.floor(textarea.scrollTop / lineHeight) + 1;
      let next = 0;
      items.forEach((item, i) => {
        if (item.line <= topLine) next = i;
      });
      setActive(next);
    };
    update();
    target.addEventListener("scroll", update, { passive: true });
    return () => target.removeEventListener("scroll", update);
  }, [items, mode]);

  const jump = (item: TocItem) => {
    const scroller = document.getElementById("help-docs");
    const textarea = scroller?.querySelector<HTMLTextAreaElement>("textarea");
    const preview = scroller?.querySelector<HTMLElement>(".overtype-preview");
    if (mode === "preview" && preview) {
      const target = [...preview.querySelectorAll("h1, h2, h3")][items.indexOf(item)];
      if (target) {
        const top = target.getBoundingClientRect().top - preview.getBoundingClientRect().top + preview.scrollTop;
        preview.scrollTo({ top: Math.max(0, top - 24), behavior: "smooth" });
      }
    } else if (textarea) {
      const lineHeight = parseFloat(getComputedStyle(textarea).lineHeight) || 26;
      textarea.scrollTop = Math.max(0, item.line * lineHeight - 24);
    }
    setOpen(false);
  };

  return (
    <>
      <TocRail
        top={compact || !extent ? null : Math.max(0, railInset + extent.top - 3)}
        bottom={compact || !extent ? null : railInset + extent.top + extent.height + 3}
      />
      <aside
        ref={asideRef}
        aria-label="Table of contents"
        className="absolute bottom-0 left-full top-10 z-20 -ml-px hidden w-56 py-3 min-[1480px]:block"
      >
        <TocList items={items} active={active} onJump={jump} className="max-h-full" coverRail onCurveExtent={setExtent} />
      </aside>

      {compact && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Table of contents"
          className="fixed bottom-4 right-4 z-30 flex items-center gap-1.5 rounded-full bg-foreground/[0.06] px-3 py-2 text-[12px] text-foreground/70 shadow-sm backdrop-blur transition-colors hover:text-foreground dark:bg-foreground/[0.1]"
        >
          <SolarIcon icon="toc" className="size-4" />
          Contents
        </button>
      )}

      <SheetLite open={open} onClose={() => setOpen(false)} side="right">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground/50">
            <SolarIcon icon="toc" className="size-3.5" />
            Contents
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close contents"
            className="rounded-full p-1.5 text-muted-foreground/60 transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
          >
            <SolarIcon icon="close" className="size-4" />
          </button>
        </div>
        <TocList items={items} active={active} onJump={jump} className="min-h-0 flex-1 px-4 pb-2" />
      </SheetLite>
    </>
  );
}

export default function HelpPage() {
  const router = useRouter();
  const content = HELP_CONTENT.trim();
  // Styled markdown by default; the eye switches to the rendered preview,
  // drawn without accent colours so it stays easy to read.
  const [preview, setPreview] = useState(false);

  return (
    <div className="flex h-full w-full flex-col selection:bg-primary/30">
      <div className="relative mx-auto flex w-full flex-1 flex-col md:w-5xl md:border-l-1 md:border-dashed">
        <header className="flex h-10 shrink-0 items-center justify-between border-b border-dashed px-4">
          <div className="flex h-full items-center gap-3">
            <button
              type="button"
              onClick={() => transitionBack(router)}
              aria-label="Back"
              title="Back"
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
            >
              <SolarIcon icon="back" className="size-3.5" />
            </button>
            <span className="flex h-7 items-center font-mono text-xs leading-none text-foreground/30">
              manual.md
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPreview((v) => !v)}
            aria-pressed={preview}
            aria-label="Toggle markdown preview"
            title="Preview"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
          >
            <SolarIcon icon="read" className="size-3.5" />
          </button>
        </header>

        <main className="flex-1 min-h-0 px-6 py-8 md:px-8">
          <ReadOnlyEditor content={content} mode={preview ? "preview" : "normal"} monochrome={preview} scrollerId="help-docs" />
        </main>

        <HelpTableOfContents content={content} mode={preview ? "preview" : "normal"} />
      </div>
    </div>
  );
}
