"use client";

import { Loader2, Lock } from "lucide-react";
import { useEffect, useState } from "react";

const QUIZ_MESSAGES = [
  "Writing your quiz…",
  "Checking the questions…",
  "Locking the box…",
  "Almost ready…",
];

const COURSE_MESSAGES = [
  "Planning your lessons…",
  "Writing the teaching sections…",
  "Adding check questions…",
  "Locking the box…",
];

const GRADING_MESSAGES = [
  "Checking your answers…",
  "Verifying the 80% threshold…",
  "Talking to the box…",
];

export function LockerBusy({
  mode,
  variant = "quiz",
}: {
  mode: "generating" | "grading";
  variant?: "quiz" | "course";
}) {
  const messages =
    mode === "grading"
      ? GRADING_MESSAGES
      : variant === "course"
        ? COURSE_MESSAGES
        : QUIZ_MESSAGES;
  const isCourse = mode === "generating" && variant === "course";
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setMessageIndex((index) => (index + 1) % messages.length);
    }, 2200);
    return () => window.clearInterval(interval);
  }, [messages.length]);

  return (
    <section className="mx-auto w-full max-w-2xl px-5 pt-6 sm:px-8 sm:pt-10">
      <div className="relative overflow-hidden rounded-[32px] bg-ink px-6 py-12 text-paper shadow-card sm:px-10">
        <div
          aria-hidden="true"
          className="absolute -right-16 -top-16 size-56 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -left-20 size-64 rounded-full bg-cobalt/20 blur-3xl"
        />

        <div className="relative text-center">
          <div className="mx-auto flex size-20 items-center justify-center rounded-[26px] bg-highlight text-ink shadow-[0_20px_50px_-20px_rgba(246,214,74,0.8)] animate-float">
            {mode === "generating" ? (
              <Lock className="size-9" />
            ) : (
              <Loader2 className="size-9 animate-spin" />
            )}
          </div>

          <p className="mt-8 text-[10px] font-bold uppercase tracking-[0.26em] text-highlight">
            {mode === "generating" ? "Preparing the lock" : "Checking your score"}
          </p>
          <h1 className="mt-3 text-balance font-serif text-4xl leading-tight sm:text-5xl">
            {mode === "generating"
              ? isCourse
                ? "Building your course."
                : "Building your quiz."
              : "The box is checking."}
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-paper/60">
            {mode === "generating"
              ? `The box locks as soon as the ${isCourse ? "course" : "quiz"} is ready.`
              : "It stays locked until we verify 80% or higher."}
          </p>

          <div className="mx-auto mt-8 h-1.5 max-w-sm overflow-hidden rounded-full bg-white/10">
            <div className="animate-loading-bar h-full w-1/3 rounded-full bg-highlight" />
          </div>

          <p
            className="mt-4 min-h-5 text-sm text-paper/65"
            role="status"
            aria-live="polite"
          >
            {messages[messageIndex]}
          </p>
          <p className="mt-6 text-[11px] text-paper/35">Keep this tab open.</p>
        </div>
      </div>
    </section>
  );
}
