"use client";

import { Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { Difficulty, QuestionCount } from "@/lib/constants";

const MESSAGES = [
  "Reading between the lines…",
  "Pulling out the key ideas…",
  "Writing plausible wrong answers…",
  "Double-checking the right one…",
  "Making sure it actually teaches you something…",
];

type LoadingScreenProps = {
  source: string;
  count: QuestionCount;
  difficulty: Difficulty;
  onCancel: () => void;
};

export function LoadingScreen({
  source,
  count,
  difficulty,
  onCancel,
}: LoadingScreenProps) {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setMessageIndex((index) => (index + 1) % MESSAGES.length);
    }, 2800);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <section className="mx-auto w-full max-w-2xl px-5 pt-6 sm:px-8 sm:pt-10">
      <div className="relative overflow-hidden rounded-[32px] bg-ink px-6 py-12 text-paper shadow-card sm:px-10 sm:py-14">
        <div
          aria-hidden="true"
          className="absolute -right-16 -top-16 size-56 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="absolute -right-6 -top-6 size-36 rounded-full border border-white/[0.07]"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -left-20 size-64 rounded-full bg-cobalt/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.045]"
          style={{
            backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />

        <div className="relative">
          <div className="mx-auto flex size-20 items-center justify-center rounded-[26px] bg-highlight text-ink shadow-[0_20px_50px_-20px_rgba(246,214,74,0.8)] animate-float">
            <Sparkles className="size-9" />
          </div>

          <p className="mt-8 text-center text-[10px] font-bold uppercase tracking-[0.26em] text-highlight">
            Building your quiz
          </p>
          <h1 className="mt-3 text-balance text-center font-serif text-4xl leading-tight sm:text-5xl">
            Finding the good stuff.
          </h1>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-paper/65">
            <span className="max-w-[220px] truncate font-semibold text-paper/80">
              {source}
            </span>
            <span aria-hidden="true">·</span>
            <span>{count} questions</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{difficulty}</span>
          </div>

          <div className="mx-auto mt-8 h-1.5 max-w-sm overflow-hidden rounded-full bg-white/10">
            <div className="animate-loading-bar h-full w-1/3 rounded-full bg-highlight" />
          </div>

          <p
            className="mt-4 min-h-5 text-center text-sm text-paper/65"
            role="status"
            aria-live="polite"
          >
            {MESSAGES[messageIndex]}
          </p>

          <button
            type="button"
            onClick={onCancel}
            className="mx-auto mt-8 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-paper/65 transition hover:bg-white/5 hover:text-paper"
          >
            <X className="size-3.5" />
            Cancel
          </button>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-muted">
        This usually takes 10–20 seconds. Longer documents take a little more.
      </p>
    </section>
  );
}
