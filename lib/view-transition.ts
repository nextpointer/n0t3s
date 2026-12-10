import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

type Nav = Pick<AppRouterInstance, "push" | "replace" | "back">;

/**
 * The editor route is heavy to snapshot and slow to mount, so a view
 * transition there freezes the page for longer than the cross-fade is worth -
 * measured at ~50-80ms extra per navigation. Light pages keep the effect.
 */
function isHeavyRoute(href?: string) {
  if (typeof document === "undefined") return false;
  if (document.querySelector(".note-editor-container")) return true;
  return !!href && /^\/note\//.test(href);
}

function withViewTransition(run: () => void, href?: string) {
  if (
    typeof document !== "undefined" &&
    "startViewTransition" in document &&
    !isHeavyRoute(href) &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    try {
      // Wrap navigation in a view transition to smooth route swaps and reduce flicker.
      (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(run);
      return;
    } catch {
      // fall through
    }
  }
  run();
}

export function transitionPush(router: Nav, href: string) {
  withViewTransition(() => router.push(href), href);
}

export function transitionReplace(router: Nav, href: string) {
  withViewTransition(() => router.replace(href), href);
}

export function transitionBack(router: Nav, fallback = "/") {
  withViewTransition(() => {
    if (typeof window !== "undefined" && window.history.length > 1) router.back();
    else router.push(fallback);
  });
}
