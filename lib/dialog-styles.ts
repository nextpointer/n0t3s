/**
 * One surface for every confirmation dialog (delete note, bulk delete, ...),
 * so the note page and the home screen stay identical: shaded, rounded, no
 * heavy shadow, and narrow enough for a sentence or two.
 */
export const CONFIRM_DIALOG = {
  content:
    "w-[calc(100%-2rem)] max-w-sm gap-3 rounded-2xl border-border/60 p-5 shadow-none sm:max-w-sm dark:border-white/[0.07]",
  title: "text-sm font-semibold tracking-tight",
  description: "text-[13px] leading-relaxed text-muted-foreground",
  footer: "mt-1 flex justify-end gap-2",
  cancel: "h-8 rounded-xl px-3 text-xs shadow-none",
  confirm: "h-8 rounded-xl px-3 text-xs shadow-none",
} as const;
