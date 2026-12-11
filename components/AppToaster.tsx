"use client";

import { Toaster } from "react-hot-toast";
import { SolarIcon } from "@/lib/icons";

export function AppToaster() {
  return (
    <Toaster
      position="bottom-center"
      containerStyle={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
      toastOptions={{
        className: "text-[13px] font-medium tracking-[-0.01em] border border-foreground/[0.06] dark:border-transparent",
        style: {
          background: "var(--secondary)",
          color: "var(--secondary-foreground)",
          borderRadius: "14px",
          boxShadow: "none",
          padding: "12px 16px",
          gap: "6px",
        },
        success: {
          icon: <SolarIcon icon="checkCircle" className="size-[16px] shrink-0 text-secondary-foreground" />,
        },
        error: {
          icon: <SolarIcon icon="close" className="size-[16px] shrink-0 text-secondary-foreground" />,
        },
      }}
    />
  );
}
