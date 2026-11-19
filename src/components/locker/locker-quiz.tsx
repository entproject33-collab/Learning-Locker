"use client";

import { AlertCircle, ArrowLeft, ArrowRight, Check, Lock } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/lib/cn";
import type { LockerPublicQuiz } from "@/lib/types";
import { QuitButton } from "./quit-button";

type LockerQuizProps = {
  quiz: LockerPublicQuiz;
  answers: (number | null)[];
  current: number;
  threshold: number;
  error: string | null;
  onSelect: (index: number) => void;
  onJump: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onSubmit: () => void;
  onQuit: () => void;
  quitting: boolean;
  canQuit: boolean;
};

export function LockerQuiz({
  quiz,
  answers,
  current,
  threshold,
  error,
  onSelect,
  onJump,
  onPrev,
  onNext,
  onSubmit,
  onQuit,
  quitting,
  canQuit,
}: LockerQuizProps) {
  const total = quiz.questions.length;
  const question = quiz.questions[current];
  const selected = answers[current] ?? null;
  const remaining = answers.filter((answer) => answer == null).length;
  const allAnswered = remaining === 0;
  const isLast = current === total - 1;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      const number = Number(event.key);
      if (
        Number.isInteger(number) &&
        number >= 1 &&
        number <= question.options.length
      ) {
        event.preventDefault();
        onSelect(number - 1);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [question.options.length, onSelect]);

  return (
    <section className="mx-auto w-full max-w-3xl px-5 pb-8 pt-4 sm:px-8 sm:pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-coral/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-coral">
          <Lock className="size-3.5" />
          Box stays locked
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
            Question {current + 1} / {total}
          </span>
          {canQuit ? (
            <QuitButton compact onQuit={onQuit} quitting={quitting} />
          ) : null}
        </div>
      </div>

      <div className="mt-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cobalt">
          Quiz to unlock
        </p>
        <h1 className="mt-2 text-balance font-serif text-3xl leading-[1.08] sm:text-4xl">
          {quiz.title}
        </h1>
        <p className="mt-2 text-sm text-muted">
          Score {threshold} of {total} to open the box. No feedback until you
          submit.
        </p>
      </div>

      <div
        className="mt-5 h-1.5 overflow-hidden rounded-full bg-line/70"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current + 1}
        aria-label={`Question ${current + 1} of ${total}`}
      >
        <div
          className="h-full rounded-full bg-cobalt transition-all duration-500 ease-out"
          style={{ width: `${((current + 1) / total) * 100}%` }}
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Question navigator">
        {quiz.questions.map((_, index) => {
          const answered = answers[index] != null;
          const active = index === current;

          return (
            <button
              key={index}
              type="button"
              onClick={() => onJump(index)}
              aria-label={`Go to question ${index + 1}${answered ? ", answered" : ""}`}
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex size-8 items-center justify-center rounded-lg border text-[11px] font-bold transition",
                active
                  ? "border-ink bg-ink text-paper"
                  : answered
                    ? "border-cobalt/20 bg-cobalt/10 text-cobalt"
                    : "border-line bg-card text-muted hover:border-cobalt/30 hover:text-cobalt",
              )}
            >
              {index + 1}
            </button>
          );
        })}
      </div>

      <div className="mt-5 rounded-[28px] border border-line bg-card p-5 shadow-card sm:p-8">
        <div className="flex items-start gap-3 sm:gap-4">
          <span
            aria-hidden="true"
            className="font-serif text-4xl leading-none text-[#8f826a] sm:text-5xl"
          >
            {String(current + 1).padStart(2, "0")}
          </span>
          <h2 className="pt-0.5 text-balance text-lg font-bold leading-snug sm:text-2xl">
            {question.question}
          </h2>
        </div>

        <div className="mt-6 grid gap-2.5" role="group" aria-label="Answer options">
          {question.options.map((option, index) => {
            const isSelected = selected === index;

            return (
              <button
                key={`${index}-${option}`}
                type="button"
                onClick={() => onSelect(index)}
                aria-label={`Option ${String.fromCharCode(65 + index)}: ${option}`}
                aria-pressed={isSelected}
                className={cn(
                  "group flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition duration-150 sm:items-center sm:p-4",
                  isSelected
                    ? "border-cobalt bg-cobalt/[0.06] ring-2 ring-cobalt/15"
                    : "border-line bg-paper/30 hover:border-cobalt/35 hover:bg-cobalt/[0.035]",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg border text-xs font-extrabold transition sm:size-9 sm:rounded-xl",
                    isSelected
                      ? "border-cobalt bg-cobalt text-white"
                      : "border-line bg-card text-muted group-hover:border-cobalt/30 group-hover:text-cobalt",
                  )}
                >
                  {String.fromCharCode(65 + index)}
                </span>
                <span className="flex-1 text-sm leading-relaxed sm:text-[15px]">
                  {option}
                </span>
              </button>
            );
          })}
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-[#8f2f1b]"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}

        <div className="mt-6 border-t border-line pt-5">
          <p className="text-[11px] font-semibold text-muted">
            {allAnswered
              ? "All questions answered. Ready to submit."
              : `${remaining} question${remaining === 1 ? "" : "s"} still unanswered.`}
          </p>
          <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={onPrev}
              disabled={current === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-bold transition hover:border-ink/20 disabled:pointer-events-none disabled:opacity-40"
            >
              <ArrowLeft className="size-4" />
              Previous
            </button>

            {isLast ? (
              <button
                type="button"
                onClick={onSubmit}
                disabled={!allAnswered}
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-highlight px-5 py-3 text-sm font-bold text-ink shadow-[0_10px_24px_-12px_rgba(246,214,74,0.9)] transition hover:bg-[#ffdf62] disabled:pointer-events-none disabled:bg-ink/10 disabled:text-muted disabled:shadow-none sm:min-w-48"
              >
                Submit quiz
                <Check className="size-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onNext}
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-cobalt sm:min-w-48"
              >
                Next question
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-muted">
        The box stays locked until the server verifies your score.
      </p>
    </section>
  );
}
