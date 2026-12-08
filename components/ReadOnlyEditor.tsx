"use client";

import { useEffect, useRef, memo } from "react";
import { OverType } from "overtype";
import { shikiPool } from "@/lib/shiki-worker-pool";
import { installTagSyntax } from "@/lib/tag-syntax";
import { useTheme } from "next-themes";

interface ReadOnlyEditorProps {
  content: string;
  /** OverType's normal editor view or the rendered markdown preview. */
  mode?: "normal" | "preview";
  /** Collapse every accent onto the body colour (used by the preview). */
  monochrome?: boolean;
  /** id for the scrolling element, so a table of contents can drive it. */
  scrollerId?: string;
}

// Cache for extracted inner HTML (fast path for re-renders)
const highlightCache = new Map<string, string>();
const pendingHighlights = new Set<string>();

export const ReadOnlyEditor = memo(
  function ReadOnlyEditor({ content, mode, monochrome = false, scrollerId }: ReadOnlyEditorProps) {
    const { resolvedTheme } = useTheme();
    const containerRef = useRef<HTMLDivElement | null>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const editorRef = useRef<any>(null);

    useEffect(() => {
      if (!containerRef.current || editorRef.current) return;

      // Same global tag renderer as the note editor, so manual.md demos it.
      installTagSyntax();

      const styles = getComputedStyle(document.documentElement);
      const read = (name: string) => styles.getPropertyValue(name).trim();
      const text = read("--editor-text");
      const colour = (name: string) => (monochrome ? text : read(name));

      const [editorInstance] = OverType.init(containerRef.current, {
        value: content,
        placeholder: "",
        autofocus: false,
        fontSize: "15px",
        lineHeight: 1.7,
        mobile: { fontSize: "14px", lineHeight: 1.5 },
        theme: {
          name: "minimal-hierarchy",
          // The preview layer uses its own palette - without this it falls
          // back to OverType's default navy.
          previewColors: {
            bg: "transparent",
            text,
            h1: colour("--editor-h1"),
            h2: colour("--editor-h2"),
            h3: colour("--editor-h3"),
            strong: colour("--editor-strong"),
            em: colour("--editor-em"),
            link: colour("--editor-link"),
            code: colour("--editor-code"),
            codeBg: read("--editor-code-bg"),
            blockquote: colour("--editor-blockquote"),
            hr: read("--editor-hr"),
          },
          colors: {
            bgPrimary: "transparent",
            bgSecondary: "transparent",
            text,
            h1: colour("--editor-h1"),
            h2: colour("--editor-h2"),
            h3: colour("--editor-h3"),
            strong: colour("--editor-strong"),
            em: colour("--editor-em"),
            link: colour("--editor-link"),
            code: colour("--editor-code"),
            codeBg: read("--editor-code-bg"),
            blockquote: colour("--editor-blockquote"),
            hr: read("--editor-hr"),
            syntaxMarker: monochrome ? text : read("--editor-syntax"),
            cursor: "transparent",
            selection: read("--editor-selection"),
          },
        },
        smartLists: true,
        textareaProps: { spellCheck: false, readOnly: true },
      });

      editorRef.current = editorInstance;

      return () => {
        if (editorRef.current) {
          editorRef.current.destroy();
          editorRef.current = null;
        }
      };
    }, [content, monochrome]);

    // Normal = styled markdown in the read-only editor, preview = rendered.
    useEffect(() => {
      const editor = editorRef.current;
      if (!editor || !mode) return;
      if (mode === "preview") editor.showPreviewMode?.();
      else editor.showNormalEditMode?.();
    }, [mode]);

    useEffect(() => {
      if (!editorRef.current) return;

      const shikiTheme =
        resolvedTheme === "dark" ? "github-dark" : "github-light";

      const syncShikiHighlighter = (code: string, language: string) => {
        const cacheKey = `${language}:${shikiTheme}:${code}`;

        if (highlightCache.has(cacheKey)) {
          return highlightCache.get(cacheKey)!;
        }

        if (!pendingHighlights.has(cacheKey)) {
          pendingHighlights.add(cacheKey);

          const langMap: Record<string, string> = {
            js: "javascript",
            ts: "typescript",
            py: "python",
            rs: "rust",
          };
          const normalizedLang = langMap[language] || language || "text";

          shikiPool.highlight(code, normalizedLang, shikiTheme)
            .then((highlighted) => {
              const match = highlighted.match(/<code[^>]*>([\s\S]*?)<\/code>/);
              const resultHtml = match ? match[1] : code;
              highlightCache.set(cacheKey, resultHtml);
              if (editorRef.current) editorRef.current.updatePreview();
            })
            .catch((error) => console.warn("Shiki highlighting failed:", error))
            .finally(() => pendingHighlights.delete(cacheKey));
        }
        return code;
      };

      editorRef.current.setCodeHighlighter(syncShikiHighlighter);
      editorRef.current.updatePreview();
    }, [resolvedTheme]);

    return (
      <div className="relative flex flex-col w-full h-full min-h-[60vh]">
        <div
          ref={containerRef}
          id={scrollerId}
          className="w-full h-full overflow-y-auto note-editor-container custom-scrollbar"
          style={{
            fontFamily: "'Jetbrains Mono', 'Space Mono', monospace",
            fontWeight: "500",
          }}
        />
      </div>
    );
  },
  (prevProps, nextProps) =>
    prevProps.content === nextProps.content &&
    prevProps.mode === nextProps.mode &&
    prevProps.monochrome === nextProps.monochrome &&
    prevProps.scrollerId === nextProps.scrollerId,
);
