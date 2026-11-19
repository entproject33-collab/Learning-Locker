"use client";

import { DoorOpen } from "lucide-react";
import { cn } from "@/lib/cn";

type QuitButtonProps = {
  onQuit: () => void;
  quitting: boolean;
  compact?: boolean;
  className?: string;
};

export function QuitButton({
  onQuit,
  quitting,
  compact = false,
  className,
}: QuitButtonProps) {
  return (
    <button
      type="button"
      onClick={onQuit}
      disabled={quitting}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border border-coral/40 bg-coral/10 font-bold text-coral transition hover:bg-coral/15 disabled:cursor-not-allowed disabled:opacity-60",
        compact ? "px-3 py-2 text-xs" : "px-5 py-3 text-sm",
        className,
      )}
    >
      <DoorOpen className={compact ? "size-3.5" : "size-4"} />
      {quitting ? "Opening…" : "I am a quitter"}
    </button>
  );
}
