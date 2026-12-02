"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createNote } from "@/lib/storage";

export default function NewNotePage() {
  const router = useRouter();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void createNote().then((note) => {
      router.replace(`/note/${note.id}`);
    });
  }, [router]);

  return <div className="h-dvh w-full bg-background" aria-hidden="true" />;
}
