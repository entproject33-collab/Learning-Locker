"use client";

import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleDot,
  FileText,
  Keyboard,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Quiz } from "@/lib/types";

type OptionState = "idle" | "selected" | "correct" | "wrong" | "muted";

const OPTION_STYLES: Record<OptionState, string> = {
  idle: "border-line bg-paper/30 hover:border-cobalt/35 hover:bg-cobalt/[0.035]",
  selected: "border-cobalt bg-cobalt/[0.06] ring-2 ring-cobalt/15",
  correct: "border-emerald-600/40 bg-emerald-50",
  wrong: "border-coral/45 bg-coral/[0.07]",
  muted: "border-line bg-paper/20 opacity-55",
};

const BADGE_STYLES: Record<OptionState, string> = {
  idle: "border-line bg-card text-muted group-hover:border-cobalt/30 group-hover:text-cobalt",
  selected: "border-cobalt bg-cobalt text-white",
  correct: "border-emerald-600 bg-emerald-600 text-white",
  wrong: "border-coral bg-coral text-white",
  muted: "border-line bg-card text-muted",
};

type QuizScreenProps = {
  quiz: Quiz;
  source: string;
  truncated: boolean;
  onFinish: (answers: (number | null)[]) => void;
};

export function QuizScreen({ quiz, source, truncated, onFinish }: QuizScreenProps) {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    Array(quiz.questions.length).fill(null),
  );
  const [checked, setChecked] = useState(false);
  const nextButtonRef = useRef<HTMLButtonElement>(null);

  const total = quiz.questions.length;
  const question = quiz.questions[current];
  const selected = answers[current] ?? null;
  const isLast = current === total - 1;
  const isCorrect = checked && selected === question.correctIndex;

  const selectOption = useCallback(
    (index: number) => {
      if (checked) return;
      setAnswers((previous) =>
        previous.map((answer, answerIndex) => (answerIndex === current ? index : answer)),
      );
    },
    [checked, current],
  );

  const checkAnswer = useCallback(() => {
    if (selected == null) return;
    setChecked(true);
  }, [selected]);

  const nextQuestion = useCallback(() => {
    if (!checked) return;
    if (isLast) {
      onFinish(answers);
      return;
    }
    setCurrent((index) => index + 1);
    setChecked(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [answers, checked, isLast, onFinish]);

  useEffect(() => {
    if (!checked) return;
    nextButtonRef.current?.focus({ preventScroll: true });
  }, [checked]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      const number = Number(event.key);
      if (
        !checked &&
        Number.isInteger(number) &&
        number >= 1 &&
        number <= question.options.length
      ) {
        event.preventDefault();
        selectOption(number - 1);
        return;
      }

    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [checked, question.options.length, selectOption]);

  function optionState(index: number): OptionState {
    if (!checked) return selected === index ? "selected" : "idle";
    if (index === question.correctIndex) return "correct";
    if (index === selected) return "wrong";
    return "muted";
  }

  return (
    <section className="mx-auto w-full max-w-3xl px-5 pb-6 pt-4 sm:px-8 sm:pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex max-w-[260px] items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-xs font-semibold text-muted">
            <FileText className="size-3.5 shrink-0 text-cobalt" />
            <span className="truncate">{source}</span>
          </span>
          {truncated ? (
            <span className="rounded-full bg-highlight/40 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ink/70">
              Trimmed
            </span>
          ) : null}
        </div>
        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
          Question {current + 1} / {total}
        </span>
      </div>

      <div className="mt-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cobalt">
          Quiz in progress
        </p>
        <h1 className="mt-2 text-balance font-serif text-3xl leading-[1.08] sm:text-4xl">
          {quiz.title}
        </h1>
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

      <div className="mt-6 rounded-[28px] border border-line bg-card p-5 shadow-card sm:p-8">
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
            const state = optionState(index);
            return (
              <button
                key={`${index}-${option}`}
                type="button"
                onClick={() => selectOption(index)}
                disabled={checked}
                aria-label={`Option ${String.fromCharCode(65 + index)}: ${option}`}
                aria-pressed={selected === index}
                className={cn(
                  "group flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition duration-150 disabled:pointer-events-none disabled:cursor-default sm:items-center sm:p-4",
                  OPTION_STYLES[state],
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg border text-xs font-extrabold transition sm:size-9 sm:rounded-xl",
                    BADGE_STYLES[state],
                  )}
                >
                  {String.fromCharCode(65 + index)}
                </span>
                <span className="flex-1 text-sm leading-relaxed sm:text-[15px]">
                  {option}
                </span>
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center sm:mt-0">
                  {state === "correct" ? (
                    <CheckCircle2 className="size-5 text-emerald-600" />
                  ) : null}
                  {state === "wrong" ? <XCircle className="size-5 text-coral" /> : null}
                  {state === "selected" ? (
                    <CircleDot className="size-5 text-cobalt" />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="hidden items-center gap-1.5 text-[11px] font-semibold text-muted sm:flex">
            <Keyboard className="size-3.5" />
            Press 1–{question.options.length} to choose an answer
          </p>
          <button
            ref={nextButtonRef}
            type="button"
            onClick={checked ? nextQuestion : checkAnswer}
            disabled={!checked && selected == null}
            className="group inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-cobalt disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-muted sm:min-w-44"
          >
            {checked ? (isLast ? "See results" : "Next question") : "Check answer"}
            {checked ? (
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            ) : (
              <Check className="size-4" />
            )}
          </button>
        </div>

        {checked ? (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "mt-5 animate-pop rounded-2xl border p-4 sm:p-5",
              isCorrect
                ? "border-emerald-600/25 bg-emerald-50"
                : "border-coral/25 bg-coral/[0.055]",
            )}
          >
            <div
              className={cn(
                "flex items-center gap-2 text-sm font-bold",
                isCorrect ? "text-emerald-800" : "text-[#9a3412]",
              )}
            >
              {isCorrect ? (
                <CheckCircle2 className="size-5" />
              ) : (
                <XCircle className="size-5" />
              )}
              {isCorrect ? "Correct!" : "Not quite."}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {question.explanation}
            </p>
            {!isCorrect ? (
              <p className="mt-2.5 text-sm font-semibold leading-relaxed text-ink-soft">
                The answer is{" "}
                <span className="font-extrabold">
                  {String.fromCharCode(65 + question.correctIndex)}.
                </span>{" "}
                {question.options[question.correctIndex]}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <p className="mt-4 text-center text-xs text-muted">
        Your score is waiting at the end. No pressure.
      </p>
    </section>
  );
}
