import { Suspense } from "react";
import NotePageClient from "./NotePageClient";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-dvh w-full bg-background" aria-hidden="true" />}>
      <NotePageClient />
    </Suspense>
  );
}
