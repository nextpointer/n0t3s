import type { Metadata } from "next";

// The help page itself is a client component, so its metadata lives here.
export const metadata: Metadata = {
  title: "Help & shortcuts",
  description:
    "How to use n0t3s: markdown, inline #tags, wiki links, AI actions, keyboard shortcuts and exports.",
  alternates: { canonical: "/help" },
};

export default function HelpLayout({ children }: { children: React.ReactNode }) {
  return children;
}
