"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";

const ONBOARDING_DISMISSED_KEY = "n0t3s:editor-onboarding-dismissed";
const VIEWPORT_PAD = 12;
const DISMISS_FADE_MS = 180;

interface Point {
  x: number;
  y: number;
}

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface ArrowGeometry {
  shaft: string;
  barbA: string;
  barbB: string;
  points: Point[];
}

interface HintItem {
  id: "top-actions" | "toolbar" | "editor-area" | "bottom-actions" | "note-stats";
  text: string;
  labelLeft: number;
  labelTop: number;
  labelWidth: number;
  labelRect: Rect;
  align: "left" | "right";
  tilt: number;
  delayMs: number;
  arrow: ArrowGeometry;
}

interface HintCandidate {
  text?: string;
  labelLeft: number;
  labelTop: number;
  labelWidth: number;
  align: "left" | "right";
  tilt: number;
  from: Point;
  to: Point;
  bendOrder?: readonly (1 | -1)[];
  curvature?: number;
  sCurve?: boolean;
}

interface OnboardingLayout {
  width: number;
  height: number;
  hints: HintItem[];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function toRect(r: DOMRect | Rect): Rect {
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
}

function isRectVisible(rect: DOMRect | null | undefined, minHeight = 1): rect is DOMRect {
  return Boolean(rect && rect.width > 0 && rect.height >= minHeight);
}

function intersectRects(a: Rect, b: Rect): Rect | null {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  const right = Math.min(a.right, b.right);
  const bottom = Math.min(a.bottom, b.bottom);
  if (right <= left || bottom <= top) return null;
  return { left, top, right, bottom };
}

function rectsOverlap(a: Rect, b: Rect, pad = 0): boolean {
  return !(
    a.right + pad <= b.left ||
    b.right + pad <= a.left ||
    a.bottom + pad <= b.top ||
    b.bottom + pad <= a.top
  );
}

function pointInRect(p: Point, r: Rect, pad = 0): boolean {
  return (
    p.x >= r.left - pad &&
    p.x <= r.right + pad &&
    p.y >= r.top - pad &&
    p.y <= r.bottom + pad
  );
}

function rectInsideViewport(r: Rect, vw: number, vh: number, pad = VIEWPORT_PAD): boolean {
  return r.left >= pad && r.top >= pad && r.right <= vw - pad && r.bottom <= vh - pad;
}

function estimateLabelHeight(text: string, compact: boolean): number {
  const lines = text.split("\n").length;
  const lineH = compact ? 16.5 : 17.5;
  return lines * lineH + 6;
}

/**
 * Builds an  asymmetric cubic Bezier shaft with a gently
 * cupped, hand-drawn two-stroke open arrowhead pointing into `to`.
 */
function buildHandDrawnArrow(
  from: Point,
  to: Point,
  bendSign: 1 | -1,
  curvature = 0.34,
  sCurve = false,
): ArrowGeometry {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const tx = dx / len;
  const ty = dy / len;
  const nx = -ty;
  const ny = tx;

  const bow = clamp(len * curvature, 13, 34) * bendSign;
  const c1: Point = {
    x: from.x + tx * (len * 0.24) + nx * (bow * 1.08),
    y: from.y + ty * (len * 0.24) + ny * (bow * 1.08),
  };
  const c2: Point = sCurve
    ? {
        x: from.x + tx * (len * 0.72) - nx * (bow * 0.42),
        y: from.y + ty * (len * 0.72) - ny * (bow * 0.42),
      }
    : {
        x: from.x + tx * (len * 0.68) + nx * (bow * 0.9),
        y: from.y + ty * (len * 0.68) + ny * (bow * 0.9),
      };

  const angle = Math.atan2(to.y - c2.y, to.x - c2.x);
  const headLen = clamp(len * 0.17, 8, 11);
  const spreadA = angle + 0.46;
  const spreadB = angle - 0.48;
  const lenA = headLen * 1.05;
  const lenB = headLen * 0.95;

  const pA: Point = {
    x: to.x - lenA * Math.cos(spreadA),
    y: to.y - lenA * Math.sin(spreadA),
  };
  const pB: Point = {
    x: to.x - lenB * Math.cos(spreadB),
    y: to.y - lenB * Math.sin(spreadB),
  };

  const ctrlA: Point = {
    x: (to.x + pA.x) / 2 - 1.5 * Math.sin(spreadA),
    y: (to.y + pA.y) / 2 + 1.5 * Math.cos(spreadA),
  };
  const ctrlB: Point = {
    x: (to.x + pB.x) / 2 + 1.4 * Math.sin(spreadB),
    y: (to.y + pB.y) / 2 - 1.4 * Math.cos(spreadB),
  };

  const points: Point[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    points.push({
      x:
        mt * mt * mt * from.x +
        3 * mt * mt * t * c1.x +
        3 * mt * t * t * c2.x +
        t * t * t * to.x,
      y:
        mt * mt * mt * from.y +
        3 * mt * mt * t * c1.y +
        3 * mt * t * t * c2.y +
        t * t * t * to.y,
    });
  }
  points.push(pA, pB, ctrlA, ctrlB);

  return {
    shaft: `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${to.x.toFixed(1)} ${to.y.toFixed(1)}`,
    barbA: `M ${to.x.toFixed(1)} ${to.y.toFixed(1)} Q ${ctrlA.x.toFixed(1)} ${ctrlA.y.toFixed(1)} ${pA.x.toFixed(1)} ${pA.y.toFixed(1)}`,
    barbB: `M ${to.x.toFixed(1)} ${to.y.toFixed(1)} Q ${ctrlB.x.toFixed(1)} ${ctrlB.y.toFixed(1)} ${pB.x.toFixed(1)} ${pB.y.toFixed(1)}`,
    points,
  };
}

let measureCtx: CanvasRenderingContext2D | null = null;
function measureTextPx(text: string, font: string): number {
  if (typeof document === "undefined") return text.length * 10;
  if (!measureCtx) {
    measureCtx = document.createElement("canvas").getContext("2d");
  }
  if (!measureCtx) return text.length * 10;
  measureCtx.font = font;
  return measureCtx.measureText(text).width;
}

/** Measures the tight visual bounds of visible buttons inside a container. */
function measureVisibleButtons(container: Element | null): Rect | null {
  if (!container) return null;
  const buttons = Array.from(container.querySelectorAll("button"));
  const rects = buttons
    .filter((btn) => !btn.closest('[aria-hidden="true"]'))
    .map((btn) => btn.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0);

  if (rects.length === 0) {
    const fallback = container.getBoundingClientRect();
    if (!isRectVisible(fallback)) return null;
    return toRect(fallback);
  }

  return {
    top: Math.min(...rects.map((r) => r.top)),
    left: Math.min(...rects.map((r) => r.left)),
    right: Math.max(...rects.map((r) => r.right)),
    bottom: Math.max(...rects.map((r) => r.bottom)),
  };
}

/**
 * Collects tight screen rectangles around visible title and editor text
 * (including empty-state placeholders) so onboarding hints never hide text.
 */
function collectTextObstacles(
  editorEl: Element | null,
  visibleEditorRect: Rect | null,
): {
  textRects: Rect[];
  editorHasContent: boolean;
  editorPadTop: number;
  placeholderRect: Rect | null;
} {
  const textRects: Rect[] = [];

  // Title text or "Untitled" placeholder
  const titleEl = document.getElementById("note-title-field") as HTMLTextAreaElement | null;
  if (titleEl) {
    const titleBox = titleEl.getBoundingClientRect();
    if (isRectVisible(titleBox)) {
      const sample = titleEl.value.trim() || "Untitled";
      const font = getComputedStyle(titleEl).font;
      const w = clamp(measureTextPx(sample, font) + 8, 64, titleBox.width);
      textRects.push({
        left: titleBox.left,
        top: titleBox.top,
        right: Math.min(titleBox.right, titleBox.left + w),
        bottom: titleBox.bottom,
      });
    }
  }

  let editorHasContent = false;
  let editorPadTop = 20;
  let placeholderRect: Rect | null = null;

  if (editorEl && visibleEditorRect) {
    const textarea = editorEl.querySelector("textarea.overtype-input") as HTMLTextAreaElement | null;
    const preview = editorEl.querySelector(".overtype-preview") as HTMLElement | null;

    if (textarea) {
      const parsedPad = parseFloat(getComputedStyle(textarea).paddingTop);
      if (Number.isFinite(parsedPad)) editorPadTop = parsedPad;
    }

    const rawValue = textarea?.value ?? "";
    const previewText = preview?.textContent ?? "";
    editorHasContent = rawValue.trim().length > 0 || previewText.trim().length > 0;

    if (!editorHasContent) {
      // Measure the exact "Start writing..." placeholder bounds on line 1.
      const taBox = textarea ? textarea.getBoundingClientRect() : null;
      const taStyle = textarea ? getComputedStyle(textarea) : null;
      const anchorLeft = taBox && isRectVisible(taBox) ? taBox.left : visibleEditorRect.left;
      const anchorTop = taBox && isRectVisible(taBox) ? taBox.top : visibleEditorRect.top;
      const padLeft = taStyle ? parseFloat(taStyle.paddingLeft) || 0 : 0;
      const padTop = taStyle ? parseFloat(taStyle.paddingTop) || editorPadTop : editorPadTop;
      const font = taStyle ? taStyle.font : "16px sans-serif";
      const fontSize = taStyle ? parseFloat(taStyle.fontSize) || 16 : 16;
      const lineHeight = taStyle ? parseFloat(taStyle.lineHeight) || fontSize * 1.6 : 26;
      const placeholderW = clamp(measureTextPx("Start writing...", font), 72, 220);
      const lineTop = anchorTop + padTop;

      placeholderRect = {
        left: anchorLeft + padLeft,
        top: Math.max(visibleEditorRect.top, lineTop),
        right: Math.min(visibleEditorRect.right, anchorLeft + padLeft + placeholderW),
        bottom: Math.min(visibleEditorRect.bottom, lineTop + lineHeight),
      };
      textRects.push(placeholderRect);
    } else if (preview) {
      const children = Array.from(preview.children);
      const range = document.createRange();
      let foundRects = false;

      for (const child of children) {
        const blockRect = child.getBoundingClientRect();
        if (blockRect.bottom < visibleEditorRect.top) continue;
        if (blockRect.top > visibleEditorRect.bottom) break;

        if (!child.textContent || child.textContent.trim().length === 0) {
          // Check media/hr blocks that have height without text.
          if (child.querySelector("hr, img, pre, code")) {
            const clipped = intersectRects(toRect(blockRect), visibleEditorRect);
            if (clipped) {
              textRects.push(clipped);
              foundRects = true;
            }
          }
          continue;
        }

        const walker = document.createTreeWalker(child, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        while (node) {
          if (node.textContent && node.textContent.trim().length > 0) {
            range.selectNodeContents(node);
            const clientRects = range.getClientRects();
            for (let i = 0; i < clientRects.length; i++) {
              const r = clientRects[i];
              if (r.width <= 0 || r.height <= 0) continue;
              const clipped = intersectRects(toRect(r), visibleEditorRect);
              if (clipped) {
                textRects.push(clipped);
                foundRects = true;
              }
            }
          }
          node = walker.nextNode();
        }
      }

      // Conservative fallback if text exists while preview DOM hasn't rendered yet.
      if (!foundRects) {
        textRects.push(visibleEditorRect);
      }
    } else {
      textRects.push(visibleEditorRect);
    }
  }

  return { textRects, editorHasContent, editorPadTop, placeholderRect };
}

function tryPlaceHint(
  id: HintItem["id"],
  defaultText: string,
  candidates: HintCandidate[],
  vw: number,
  vh: number,
  compact: boolean,
  delayMs: number,
  textObstacles: Rect[],
  uiObstacles: Rect[],
  ownTargetRect: Rect | null,
  placedHints: HintItem[],
): HintItem | null {
  const otherUiObstacles = ownTargetRect
    ? uiObstacles.filter((r) => r !== ownTargetRect)
    : uiObstacles;
  const otherTextObstacles = ownTargetRect
    ? textObstacles.filter((r) => r !== ownTargetRect)
    : textObstacles;

  for (const cand of candidates) {
    const text = cand.text ?? defaultText;
    const labelHeight = estimateLabelHeight(text, compact);
    const labelRect: Rect = {
      left: cand.labelLeft,
      top: cand.labelTop,
      right: cand.labelLeft + cand.labelWidth,
      bottom: cand.labelTop + labelHeight,
    };

    if (!rectInsideViewport(labelRect, vw, vh)) continue;
    if (textObstacles.some((r) => rectsOverlap(labelRect, r, 8))) continue;
    if (uiObstacles.some((r) => rectsOverlap(labelRect, r, 8))) continue;
    if (placedHints.some((h) => rectsOverlap(labelRect, h.labelRect, 14))) continue;
    if (
      placedHints.some((h) =>
        h.arrow.points.some((p) => pointInRect(p, labelRect, 10)),
      )
    ) {
      continue;
    }

    const bends = cand.bendOrder ?? [1, -1];
    for (const bendSign of bends) {
      const arrow = buildHandDrawnArrow(
        cand.from,
        cand.to,
        bendSign,
        cand.curvature ?? 0.34,
        cand.sCurve ?? false,
      );

      // Keep the entire shaft & barbs inside the viewport and clear of its own label.
      if (
        arrow.points.some(
          (p) => p.x < 6 || p.x > vw - 6 || p.y < 6 || p.y > vh - 6,
        )
      ) {
        continue;
      }
      if (arrow.points.some((p) => pointInRect(p, labelRect, 7))) continue;
      if (
        arrow.points.some((p) =>
          otherTextObstacles.some((r) => (r.bottom - r.top) > 8 && pointInRect(p, r, 5)),
        )
      ) {
        continue;
      }
      if (
        arrow.points.some((p) =>
          otherUiObstacles.some((r) => pointInRect(p, r, 5)),
        )
      ) {
        continue;
      }
      if (
        placedHints.some(
          (h) =>
            arrow.points.some((p) => pointInRect(p, h.labelRect, 10)) ||
            arrow.points.some((p) =>
              h.arrow.points.some((op) => Math.hypot(p.x - op.x, p.y - op.y) < 12),
            ),
        )
      ) {
        continue;
      }

      return {
        id,
        text,
        labelLeft: cand.labelLeft,
        labelTop: cand.labelTop,
        labelWidth: cand.labelWidth,
        labelRect,
        align: cand.align,
        tilt: cand.tilt,
        delayMs,
        arrow,
      };
    }
  }

  return null;
}

function computeOnboardingLayout(): OnboardingLayout {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const compact = vw < 640;

  const topActionsEl = document.querySelector('[data-onboarding="top-actions"]');
  const toolbarEl = document.querySelector('[data-onboarding="toolbar"]');
  const editorEl = document.querySelector('[data-onboarding="editor-area"]');
  const bottomActionsEl = document.querySelector('[data-onboarding="bottom-actions"]');
  const statsEl = document.querySelector(".note-stats");
  const tocAsideEl = document.querySelector("aside");
  const tocRailEl = document.querySelector('[data-onboarding="toc-rail"]');

  const topRectDom = topActionsEl?.getBoundingClientRect();
  const editorRectDom = editorEl?.getBoundingClientRect();
  const statsRectDom = statsEl?.getBoundingClientRect();
  const tocRectDom = tocAsideEl?.getBoundingClientRect();
  const tocRailRectDom = tocRailEl?.getBoundingClientRect();
  const backGroupDom = topActionsEl?.parentElement?.firstElementChild?.getBoundingClientRect();

  const topRect = isRectVisible(topRectDom) ? toRect(topRectDom) : null;
  const toolbarRect = measureVisibleButtons(toolbarEl);
  const editorRect = isRectVisible(editorRectDom, 80) ? toRect(editorRectDom) : null;
  const bottomBounds = measureVisibleButtons(bottomActionsEl);
  const statsRect = isRectVisible(statsRectDom) ? toRect(statsRectDom) : null;
  const tocRect = isRectVisible(tocRectDom) ? toRect(tocRectDom) : null;
  const tocRailRect = isRectVisible(tocRailRectDom) ? toRect(tocRailRectDom) : null;
  const backGroupRect = isRectVisible(backGroupDom) ? toRect(backGroupDom) : null;

  const scrollerRectDom = editorEl?.parentElement?.getBoundingClientRect();
  const visibleEditorRect =
    editorRect && scrollerRectDom
      ? intersectRects(editorRect, toRect(scrollerRectDom))
      : editorRect;

  const { textRects, editorHasContent, editorPadTop, placeholderRect } = collectTextObstacles(
    editorEl,
    visibleEditorRect,
  );

  const uiObstacles: Rect[] = [];
  if (backGroupRect) uiObstacles.push(backGroupRect);
  if (topRect) uiObstacles.push(topRect);
  if (toolbarRect) uiObstacles.push(toolbarRect);
  if (bottomBounds) uiObstacles.push(bottomBounds);
  if (statsRect) uiObstacles.push(statsRect);
  if (tocRect) uiObstacles.push(tocRect);
  if (tocRailRect) uiObstacles.push(tocRailRect);

  const hints: HintItem[] = [];

  // 1. Top-right actions (lives in header row, completely above the editor).
  if (topRect && topRect.bottom < vh - 120) {
    const labelW = compact ? 98 : 148;
    const text = compact ? "Undo, export\n& delete" : "Undo, redo, export\nor delete";
    const h = estimateLabelHeight(text, compact);
    const gap = compact ? 54 : 74;
    const candidates: HintCandidate[] = [
      {
        labelLeft: topRect.left - labelW - gap,
        labelTop: topRect.top + (compact ? 0 : 1),
        labelWidth: labelW,
        align: "right",
        tilt: -1.1,
        from: {
          x: topRect.left - (gap - 12),
          y: topRect.top + (compact ? 0 : 1) + h * 0.52,
        },
        to: {
          x: topRect.left - 8,
          y: topRect.top + (topRect.bottom - topRect.top) * 0.52,
        },
        bendOrder: [1, -1],
      },
      {
        labelLeft: clamp(topRect.left - labelW - 14, VIEWPORT_PAD, vw - labelW - VIEWPORT_PAD),
        labelTop: topRect.bottom + 18,
        labelWidth: labelW,
        align: "right",
        tilt: -1.2,
        from: {
          x: clamp(topRect.left - labelW - 14, VIEWPORT_PAD, vw - labelW - VIEWPORT_PAD) + labelW + 10,
          y: topRect.bottom + 24,
        },
        to: {
          x: topRect.left + 18,
          y: topRect.bottom + 6,
        },
        bendOrder: [1, -1],
      },
      {
        labelLeft: clamp(topRect.right - labelW, VIEWPORT_PAD, vw - labelW - VIEWPORT_PAD),
        labelTop: topRect.bottom + 36,
        labelWidth: labelW,
        align: "right",
        tilt: -1.1,
        from: {
          x: clamp(topRect.right - labelW, VIEWPORT_PAD, vw - labelW - VIEWPORT_PAD) + labelW * 0.55,
          y: topRect.bottom + 24,
        },
        to: {
          x: topRect.left + (topRect.right - topRect.left) * 0.42,
          y: topRect.bottom + 6,
        },
        bendOrder: [-1, 1],
      },
    ];

    const placed = tryPlaceHint(
      "top-actions",
      text,
      candidates,
      vw,
      vh,
      compact,
      60,
      textRects,
      uiObstacles,
      topRect,
      hints,
    );
    if (placed) hints.push(placed);
  }

  // 2. Formatting toolbar (points directly to the visible button row).
  if (toolbarRect && toolbarRect.bottom < vh - 140) {
    const defaultText = "Format text, lists\n& headings here";
    const compactToolbarText = "Format, lists\n& headings";
    const tightToolbarText = "Format &\nheadings";
    const tbMidX = (toolbarRect.left + toolbarRect.right) / 2;
    const tbMidY = (toolbarRect.top + toolbarRect.bottom) / 2;

    const rightBoundary = tocRailRect ? tocRailRect.left - 10 : vw - VIEWPORT_PAD;
    const makeRightCandidate = (text: string, labelW: number, gap: number, topOffset = -1): HintCandidate | null => {
      const labelLeft = toolbarRect.right + gap;
      if (labelLeft + labelW > rightBoundary) return null;
      return {
        text,
        labelLeft,
        labelTop: toolbarRect.top + topOffset,
        labelWidth: labelW,
        align: "left" as const,
        tilt: 1.1,
        from: { x: toolbarRect.right + Math.max(10, gap - 8), y: tbMidY },
        to: { x: toolbarRect.right + 6, y: tbMidY },
        bendOrder: [-1, 1] as const,
        curvature: 0.24,
      };
    };

    const upX = clamp(toolbarRect.right - 28, toolbarRect.left + 28, toolbarRect.right - 12);
    const belowLeft = clamp(upX - 10, toolbarRect.left + 8, rightBoundary - 84);
    const belowCompactLeft = clamp(upX - 8, toolbarRect.left + 8, rightBoundary - 72);

    const candidates = [
      // Below toolbar by default (right-biased), never cross the right dotted rail.
      {
        text: tightToolbarText,
        labelLeft: belowLeft,
        labelTop: toolbarRect.bottom + 34,
        labelWidth: 84,
        align: "left" as const,
        tilt: -0.8,
        from: { x: upX + 4, y: toolbarRect.bottom + 26 },
        to: { x: upX, y: toolbarRect.bottom + 5 },
        bendOrder: [1, -1] as const,
        curvature: 0.2,
      },
      {
        text: tightToolbarText,
        labelLeft: belowCompactLeft,
        labelTop: toolbarRect.bottom + 30,
        labelWidth: 72,
        align: "left" as const,
        tilt: -0.7,
        from: { x: upX + 2, y: toolbarRect.bottom + 22 },
        to: { x: upX - 2, y: toolbarRect.bottom + 5 },
        bendOrder: [1, -1] as const,
        curvature: 0.18,
      },
      // Fallback to right side when below is blocked by content.
      makeRightCandidate(defaultText, 136, 52),
      makeRightCandidate(compactToolbarText, 92, 32),
      makeRightCandidate(tightToolbarText, 84, 20, 0),
      makeRightCandidate(tightToolbarText, 72, 14, 0),
    ].filter((c): c is HintCandidate => c !== null && c.labelLeft + c.labelWidth <= rightBoundary);

    const placed = tryPlaceHint(
      "toolbar",
      defaultText,
      candidates,
      vw,
      vh,
      compact,
      140,
      textRects,
      uiObstacles,
      toolbarRect,
      hints,
    );
    if (placed) hints.push(placed);
  }

  // 3. Bottom action bar (on desktop sits in bottom margin row, below the editor).
  if (bottomBounds && bottomBounds.top > 120 && bottomBounds.top < vh + 4) {
    const text = "Preview, search,\nfocus & settings";
    const labelW = 148;
    const h = estimateLabelHeight(text, compact);
    const bottomMidX = (bottomBounds.left + bottomBounds.right) / 2;
    const bottomMidY = (bottomBounds.top + bottomBounds.bottom) / 2;

    const candidates: HintCandidate[] = compact
      ? [
          // Above-right diagonal sweep
          {
            labelLeft: vw - labelW - VIEWPORT_PAD,
            labelTop: bottomBounds.top - h - 52,
            labelWidth: labelW,
            align: "left",
            tilt: 1.0,
            from: {
              x: vw - labelW - VIEWPORT_PAD - 12,
              y: bottomBounds.top - h - 52 + h * 0.62,
            },
            to: { x: bottomMidX - 34, y: bottomBounds.top - 6 },
            bendOrder: [-1, 1],
          },
          {
            labelLeft: clamp(bottomMidX - labelW * 0.38, 96, vw - labelW - VIEWPORT_PAD),
            labelTop: bottomBounds.top - h - 50,
            labelWidth: labelW,
            align: "left",
            tilt: 1.0,
            from: {
              x: clamp(bottomMidX - labelW * 0.38, 96, vw - labelW - VIEWPORT_PAD) + labelW * 0.44,
              y: bottomBounds.top - 38,
            },
            to: { x: bottomMidX, y: bottomBounds.top - 6 },
            bendOrder: [-1, 1],
          },
        ]
      : [
          // Left of bottom-actions in the bottom bar row (completely below editorRect)
          {
            labelLeft: bottomBounds.left - labelW - 68,
            labelTop: bottomBounds.top - 18,
            labelWidth: labelW,
            align: "right",
            tilt: 1.1,
            from: {
              x: bottomBounds.left - 56,
              y: bottomBounds.top - 18 + h * 0.56,
            },
            to: { x: bottomBounds.left - 8, y: bottomMidY },
            bendOrder: [1, -1],
          },
          // Above-left of bottom-actions inside the 56px bottom gap
          {
            labelLeft: clamp(bottomMidX - labelW - 32, VIEWPORT_PAD, vw - labelW - VIEWPORT_PAD),
            labelTop: bottomBounds.top - h - 42,
            labelWidth: labelW,
            align: "right",
            tilt: 1.0,
            from: {
              x: clamp(bottomMidX - labelW - 32, VIEWPORT_PAD, vw - labelW - VIEWPORT_PAD) + labelW + 10,
              y: bottomBounds.top - h - 42 + h * 0.72,
            },
            to: { x: bottomMidX, y: bottomBounds.top - 6 },
            bendOrder: [-1, 1],
          },
        ];

    const placed = tryPlaceHint(
      "bottom-actions",
      text,
      candidates,
      vw,
      vh,
      compact,
      260,
      textRects,
      uiObstacles,
      bottomBounds,
      hints,
    );
    if (placed) hints.push(placed);
  }

  // 4. Word/char stats (desktop only, bottom-left of the editor bar).
  if (statsRect && statsRect.top > 120) {
    const text = "Word & character\ncount";
    const labelW = 128;
    const h = estimateLabelHeight(text, compact);
    const statsTargetX = statsRect.left + Math.min(72, (statsRect.right - statsRect.left) * 0.45);
    const labelLeft = clamp(statsRect.left + 2, VIEWPORT_PAD, vw - labelW - VIEWPORT_PAD);

    const candidates: HintCandidate[] = [
      // Above the stats: arrow drops down and lands just above the counter.
      {
        labelLeft,
        labelTop: statsRect.top - h - 48,
        labelWidth: labelW,
        align: "left",
        tilt: -1.0,
        from: { x: statsTargetX - 8, y: statsRect.top - 36 },
        to: { x: statsTargetX, y: statsRect.top - 5 },
        bendOrder: [-1, 1],
        curvature: 0.22,
      },
      // Slightly higher when space allows, same downward direction.
      {
        labelLeft,
        labelTop: statsRect.top - h - 64,
        labelWidth: labelW,
        align: "left",
        tilt: -0.9,
        from: { x: statsTargetX + 2, y: statsRect.top - 52 },
        to: { x: statsTargetX + 8, y: statsRect.top - 5 },
        bendOrder: [-1, 1],
        curvature: 0.24,
      },
      // Right of the stats: arrow sweeps left and lands above the counter's right edge.
      {
        labelLeft: statsRect.right + 46,
        labelTop: statsRect.top - h - 16,
        labelWidth: labelW,
        align: "left",
        tilt: -0.8,
        from: { x: statsRect.right + 36, y: statsRect.top - h - 16 + h * 0.72 },
        to: { x: statsRect.right - 18, y: statsRect.top - 5 },
        bendOrder: [1, -1],
        curvature: 0.26,
      },
    ];

    const placed = tryPlaceHint(
      "note-stats",
      text,
      candidates,
      vw,
      vh,
      compact,
      300,
      textRects,
      uiObstacles,
      statsRect,
      hints,
    );
    if (placed) hints.push(placed);
  }

  // 5. Editor canvas — placed only in open whitespace.
  if (visibleEditorRect && visibleEditorRect.bottom - visibleEditorRect.top >= 90) {
    const text = "Start writing here";
    const labelW = 132;
    const candidates: HintCandidate[] = [];

    if (!editorHasContent) {
      if (placeholderRect) {
        const startX = placeholderRect.left + Math.min(28, (placeholderRect.right - placeholderRect.left) * 0.3);
        const phMidY = (placeholderRect.top + placeholderRect.bottom) / 2;

        // Below "Start writing..." placeholder, arrow pointing directly up to the start of the placeholder
        const belowLeft = clamp(
          placeholderRect.left + (compact ? 42 : 56),
          VIEWPORT_PAD,
          vw - labelW - VIEWPORT_PAD,
        );
        const belowTop = placeholderRect.bottom + (compact ? 44 : 48);
        candidates.push({
          labelLeft: belowLeft,
          labelTop: belowTop,
          labelWidth: labelW,
          align: "left",
          tilt: 0,
          from: { x: belowLeft + 10, y: belowTop - 6 },
          to: { x: startX, y: placeholderRect.bottom + 2 },
          bendOrder: [-1, 1],
        });

        // Right of "Start writing..." placeholder, pointing directly to it
        const rightLabelLeft = placeholderRect.right + (compact ? 38 : 52);
        const rightLabelTop = placeholderRect.bottom + 12;
        candidates.push({
          labelLeft: rightLabelLeft,
          labelTop: rightLabelTop,
          labelWidth: labelW,
          align: "left",
          tilt: 0,
          from: { x: rightLabelLeft - 8, y: rightLabelTop + 10 },
          to: { x: placeholderRect.right + 4, y: phMidY },
          bendOrder: [1, -1],
        });
      } else {
        const lineY = visibleEditorRect.top + editorPadTop;
        const fallbackLeft = clamp(
          visibleEditorRect.left + (compact ? 56 : 72),
          VIEWPORT_PAD,
          vw - labelW - VIEWPORT_PAD,
        );
        const fallbackTop = lineY + (compact ? 58 : 60);
        candidates.push({
          labelLeft: fallbackLeft,
          labelTop: fallbackTop,
          labelWidth: labelW,
          align: "left",
          tilt: 0,
          from: { x: fallbackLeft + 10, y: fallbackTop - 6 },
          to: { x: visibleEditorRect.left + 24, y: lineY + 22 },
          bendOrder: [-1, 1],
        });
      }
    } else {
      const editorTextRects = textRects.filter((r) => rectsOverlap(r, visibleEditorRect, 2));
      const maxTextBottom =
        editorTextRects.length > 0
          ? Math.max(...editorTextRects.map((r) => r.bottom))
          : visibleEditorRect.bottom;
      const maxTextRight =
        editorTextRects.length > 0
          ? Math.max(...editorTextRects.map((r) => r.right))
          : visibleEditorRect.right;

      if (visibleEditorRect.bottom - maxTextBottom >= 115) {
        const labelLeft = clamp(
          visibleEditorRect.left + (compact ? 104 : 140),
          VIEWPORT_PAD,
          vw - labelW - VIEWPORT_PAD,
        );
        const labelTop = maxTextBottom + 54;
        candidates.push({
          labelLeft,
          labelTop,
          labelWidth: labelW,
          align: "left",
          tilt: -1.4,
          from: { x: labelLeft - 12, y: labelTop + 14 },
          to: { x: visibleEditorRect.left + 30, y: maxTextBottom + 20 },
          bendOrder: [1, -1],
        });
      }

      if (visibleEditorRect.right - maxTextRight >= 230) {
        const labelLeft = maxTextRight + 88;
        const labelTop = visibleEditorRect.top + editorPadTop + 42;
        candidates.push({
          labelLeft,
          labelTop,
          labelWidth: labelW,
          align: "left",
          tilt: -1.4,
          from: { x: labelLeft - 12, y: labelTop + 14 },
          to: { x: maxTextRight + 22, y: visibleEditorRect.top + editorPadTop + 14 },
          bendOrder: [1, -1],
        });
      }
    }

    const placed = tryPlaceHint(
      "editor-area",
      text,
      candidates,
      vw,
      vh,
      compact,
      200,
      textRects,
      uiObstacles,
      !editorHasContent ? placeholderRect : null,
      hints,
    );
    if (placed) hints.push(placed);
  }

  return { width: vw, height: vh, hints };
}

function readDismissedFlag(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

function persistDismissedFlag(): void {
  try {
    localStorage.setItem(ONBOARDING_DISMISSED_KEY, "1");
  } catch {
    // Ignore storage failures in restricted browsing contexts.
  }
}

export const EditorOnboarding = memo(function EditorOnboarding() {
  const [visible, setVisible] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const [layout, setLayout] = useState<OnboardingLayout | null>(null);
  const dismissTimerRef = useRef<number | null>(null);
  const dismissingRef = useRef(false);

  // Show on first visit, and allow replaying via the command palette ("note:show-onboarding").
  useEffect(() => {
    if (!readDismissedFlag() && !document.querySelector('[role="dialog"]')) {
      setVisible(true);
    }

    const onReplay = () => {
      if (dismissTimerRef.current !== null) {
        window.clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = null;
      }
      dismissingRef.current = false;
      setDismissing(false);
      setVisible(true);
    };

    window.addEventListener("note:show-onboarding", onReplay);
    return () => window.removeEventListener("note:show-onboarding", onReplay);
  }, []);

  const dismiss = useCallback(() => {
    if (dismissingRef.current) return;
    dismissingRef.current = true;
    persistDismissedFlag();

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      setVisible(false);
      return;
    }

    setDismissing(true);
    dismissTimerRef.current = window.setTimeout(() => {
      setVisible(false);
    }, DISMISS_FADE_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current !== null) {
        window.clearTimeout(dismissTimerRef.current);
      }
    };
  }, []);

  // Measure target elements, editor text bounds, and responsive layout changes.
  useEffect(() => {
    if (!visible || dismissing) return;

    let rafId = 0;
    let disposed = false;
    const scheduleMeasure = () => {
      if (disposed || dismissingRef.current || rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (!disposed && !dismissingRef.current) setLayout(computeOnboardingLayout());
      });
    };

    // Measure immediately, on next frame, and once OverType finishes mounting.
    setLayout(computeOnboardingLayout());
    scheduleMeasure();
    const mountTimer = window.setTimeout(scheduleMeasure, 80);

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleMeasure) : null;
    resizeObserver?.observe(document.body);

    const editorEl = document.querySelector('[data-onboarding="editor-area"]');
    const mutationObserver =
      editorEl && typeof MutationObserver !== "undefined"
        ? new MutationObserver(scheduleMeasure)
        : null;
    if (editorEl && mutationObserver) {
      mutationObserver.observe(editorEl, { childList: true, subtree: true, characterData: true });
    }

    if (typeof document.fonts !== "undefined") {
      void document.fonts.ready.then(scheduleMeasure);
    }

    window.addEventListener("resize", scheduleMeasure, { passive: true });
    window.addEventListener("scroll", scheduleMeasure, { capture: true, passive: true });

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(mountTimer);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
      window.removeEventListener("scroll", scheduleMeasure, true);
    };
  }, [visible, dismissing]);

  // Auto-dismiss as soon as the user starts interacting with the editor or UI.
  useEffect(() => {
    if (!visible) return;

    const onInput = () => dismiss();

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Shift" ||
        event.key === "Control" ||
        event.key === "Alt" ||
        event.key === "Meta" ||
        event.key === "CapsLock"
      ) {
        return;
      }
      dismiss();
    };

    const onPointerDown = () => {
      dismiss();
    };

    document.addEventListener("input", onInput, true);
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("wheel", dismiss, { passive: true });
    window.addEventListener("touchmove", dismiss, { passive: true });
    window.addEventListener("scroll", dismiss, { capture: true, passive: true });

    return () => {
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("wheel", dismiss);
      window.removeEventListener("touchmove", dismiss);
      window.removeEventListener("scroll", dismiss, true);
    };
  }, [visible, dismiss]);

  if (!visible || !layout || layout.hints.length === 0) return null;

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-[45] select-none transition-opacity duration-150 ease-out motion-reduce:transition-none ${
        dismissing ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Decorative hand-drawn arrows + handwritten annotations */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <svg
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          style={{ color: "var(--foreground)", opacity: 0.52 }}
        >
          {layout.hints.map((hint) => (
            <g
              key={hint.id}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d={hint.arrow.shaft}
                pathLength={100}
                className="onboarding-stroke"
                style={{ animationDelay: `${hint.delayMs}ms`, animationDuration: "320ms" }}
              />
              <path
                d={hint.arrow.barbA}
                pathLength={100}
                className="onboarding-stroke"
                style={{ animationDelay: `${hint.delayMs + 230}ms`, animationDuration: "150ms" }}
              />
              <path
                d={hint.arrow.barbB}
                pathLength={100}
                className="onboarding-stroke"
                style={{ animationDelay: `${hint.delayMs + 265}ms`, animationDuration: "150ms" }}
              />
            </g>
          ))}
        </svg>

        {layout.hints.map((hint) => (
          <div
            key={hint.id}
            className="onboarding-handwriting onboarding-label pointer-events-none absolute whitespace-pre-line text-[13px] leading-[1.28] tracking-[-0.01em] sm:text-[14px]"
            style={{
              left: hint.labelLeft,
              top: hint.labelTop,
              width: hint.labelWidth,
              textAlign: hint.align,
              color: "color-mix(in srgb, var(--foreground) 64%, transparent)",
              animationDelay: `${hint.delayMs}ms`,
            }}
          >
            {hint.text}
          </div>
        ))}
      </div>
    </div>
  );
});
