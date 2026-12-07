import { Suspense } from "react";
import type { Metadata } from "next";
import NotePageClient from "./NotePageClient";

export const metadata: Metadata = {
  title: "Note",
  // Notes are private and stored in the visitor's browser.
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={<div className="h-dvh w-full bg-background" aria-hidden="true" />}>
      <NotePageClient />
    </Suspense>
  );
}
