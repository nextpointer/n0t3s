import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

type Nav = Pick<AppRouterInstance, "push" | "replace" | "back">;

function withViewTransition(run: () => void) {
  if (
    typeof document !== "undefined" &&
    "startViewTransition" in document &&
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
  withViewTransition(() => router.push(href));
}

export function transitionReplace(router: Nav, href: string) {
  withViewTransition(() => router.replace(href));
}

export function transitionBack(router: Nav, fallback = "/") {
  withViewTransition(() => {
    if (typeof window !== "undefined" && window.history.length > 1) router.back();
    else router.push(fallback);
  });
}
