"use client";

import {
  CheckCircle2,
  ChevronDown,
  FileText,
  Plus,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { Quiz, QuizMeta, QuizQuestion } from "@/lib/types";
import { ScoreRing } from "./score-ring";

function getMessage(percent: number): string {
  if (percent === 100) return "Perfect score. Absolutely locked in.";
  if (percent >= 80) return "Strong work. You know this well.";
  if (percent >= 60) return "Solid start. A little review goes a long way.";
  if (percent >= 40) return "Good effort. Let's tighten up the misses.";
  return "Tough round. The review below is your friend.";
}

const STAT_TONES = {
  green: "text-emerald-700",
  coral: "text-coral",
  cobalt: "text-cobalt",
} as const;

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone: keyof typeof STAT_TONES;
}) {
  return (
    <div className="rounded-2xl border border-line bg-paper/40 px-3 py-3 text-center">
      <p className={cn("text-2xl font-extrabold", STAT_TONES[tone])}>{value}</p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
        {label}
      </p>
    </div>
  );
}

export function ReviewItem({
  question,
  index,
  selected,
  label,
}: {
  question: QuizQuestion;
  index: number;
  selected: number | null;
  label?: string;
}) {
  const isCorrect = selected === question.correctIndex;

  return (
    <details className="group rounded-2xl border border-line bg-card transition open:shadow-card">
      <summary className="flex cursor-pointer list-none items-start gap-3 p-4 [&::-webkit-details-marker]:hidden sm:p-5">
        <span
          className={cn(
            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl",
            isCorrect ? "bg-emerald-100 text-emerald-700" : "bg-coral/10 text-coral",
          )}
        >
          {isCorrect ? (
            <CheckCircle2 className="size-4" />
          ) : (
            <XCircle className="size-4" />
          )}
        </span>
        <span className="flex-1">
          <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            {label ?? `Question ${index + 1}`}
          </span>
          <span className="mt-1 block text-sm font-bold leading-snug sm:text-base">
            {question.question}
          </span>
        </span>
        <ChevronDown className="mt-1 size-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" />
      </summary>

      <div className="border-t border-line px-4 pb-5 pt-4 sm:px-5">
        <ul className="space-y-2">
          {question.options.map((option, optionIndex) => {
            const isCorrectOption = optionIndex === question.correctIndex;
            const isYourAnswer = optionIndex === selected;

            return (
              <li
                key={`${optionIndex}-${option}`}
                className={cn(
                  "flex items-start gap-3 rounded-xl border px-3 py-2.5 text-sm",
                  isCorrectOption
                    ? "border-emerald-600/30 bg-emerald-50"
                    : isYourAnswer
                      ? "border-coral/30 bg-coral/[0.06]"
                      : "border-line bg-paper/30",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold",
                    isCorrectOption
                      ? "bg-emerald-600 text-white"
                      : isYourAnswer
                        ? "bg-coral text-white"
                        : "border border-line bg-card text-muted",
                  )}
                >
                  {String.fromCharCode(65 + optionIndex)}
                </span>
                <span className="flex-1 leading-relaxed">{option}</span>
                <span className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                  {isCorrectOption ? (
                    <span className="rounded-full bg-emerald-600/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-700">
                      Correct
                    </span>
                  ) : null}
                  {isYourAnswer && !isCorrectOption ? (
                    <span className="rounded-full bg-coral/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-coral">
                      Yours
                    </span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="mt-3 rounded-xl bg-paper/60 p-3 text-sm leading-relaxed text-ink-soft">
          <span className="font-bold">Why: </span>
          {question.explanation}
        </div>
      </div>
    </details>
  );
}

type ResultsScreenProps = {
  quiz: Quiz;
  answers: (number | null)[];
  meta: QuizMeta | null;
  onRetake: () => void;
  onNewQuiz: () => void;
};

export function ResultsScreen({
  quiz,
  answers,
  meta,
  onRetake,
  onNewQuiz,
}: ResultsScreenProps) {
  const total = quiz.questions.length;
  const correct = quiz.questions.reduce(
    (score, question, index) =>
      answers[index] === question.correctIndex ? score + 1 : score,
    0,
  );
  const percent = total > 0 ? Math.round((correct / total) * 100) : 0;

  return (
    <section className="mx-auto w-full max-w-4xl px-5 pb-10 pt-4 sm:px-8 sm:pt-6">
      <div className="relative overflow-hidden rounded-[32px] border border-line bg-card p-6 shadow-card sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-28 size-72 rounded-full bg-highlight/30 blur-3xl"
        />

        <div className="relative flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-cobalt/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-cobalt">
            Quiz complete
          </span>
          <span className="inline-flex max-w-[260px] items-center gap-1.5 rounded-full border border-line bg-paper/50 px-3 py-1.5 text-xs font-semibold text-muted">
            <FileText className="size-3.5 shrink-0 text-cobalt" />
            <span className="truncate">{meta?.source ?? "Your notes"}</span>
          </span>
          {meta?.model === "mock" ? (
            <span className="rounded-full bg-highlight/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ink/70">
              Demo quiz
            </span>
          ) : null}
        </div>

        <div className="relative mt-6 grid gap-8 md:grid-cols-[auto_1fr] md:items-center">
          <div className="justify-self-center md:justify-self-start">
            <ScoreRing correct={correct} total={total} />
          </div>

          <div>
            <h1 className="max-w-lg text-balance font-serif text-4xl leading-[1.04] sm:text-5xl">
              {getMessage(percent)}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
              You answered {correct} of {total} correctly. Review the misses below —
              that&apos;s where the learning happens.
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onRetake}
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-cobalt"
              >
                <RotateCcw className="size-4 transition-transform group-hover:-rotate-12" />
                Retake quiz
              </button>
              <button
                type="button"
                onClick={onNewQuiz}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-5 py-3 text-sm font-bold transition hover:border-ink/20"
              >
                <Plus className="size-4" />
                New quiz
              </button>
            </div>
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-3 gap-2 border-t border-line pt-6 sm:gap-3">
          <Stat label="Correct" value={correct} tone="green" />
          <Stat label="Missed" value={total - correct} tone="coral" />
          <Stat label="Accuracy" value={`${percent}%`} tone="cobalt" />
        </div>
      </div>

      <div className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cobalt">
              Review
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl">
              Every answer, explained.
            </h2>
          </div>
          <p className="text-xs text-muted">
            {total - correct} to revisit · tap a question to open
          </p>
        </div>

        <div className="mt-5 space-y-3">
          {quiz.questions.map((question, index) => (
            <ReviewItem
              key={`${index}-${question.question}`}
              question={question}
              index={index}
              selected={answers[index] ?? null}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
