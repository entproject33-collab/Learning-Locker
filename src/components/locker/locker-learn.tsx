"use client";

import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import type {
  LockerLearnFeedback,
  LockerPublicCourse,
} from "@/lib/types";
import { QuitButton } from "./quit-button";

type LearnStage = "lesson" | "check";

type LockerLearnProps = {
  course: LockerPublicCourse;
  stage: LearnStage;
  lessonIndex: number;
  checkIndex: number;
  feedback: LockerLearnFeedback | null;
  answeredChecks: number;
  totalChecks: number;
  checking: boolean;
  error: string | null;
  onStartCheck: () => void;
  onAnswer: (answer: number) => void;
  onNext: () => void;
  onQuit: () => void;
  quitting: boolean;
  canQuit: boolean;
};

export function LockerLearn({
  course,
  stage,
  lessonIndex,
  checkIndex,
  feedback,
  answeredChecks,
  totalChecks,
  checking,
  error,
  onStartCheck,
  onAnswer,
  onNext,
  onQuit,
  quitting,
  canQuit,
}: LockerLearnProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const lesson = course.lessons[lessonIndex];
  const question = lesson?.check.questions[checkIndex];
  const isLastCheckInLesson =
    checkIndex === (lesson?.check.questions.length ?? 1) - 1;
  const isLastLesson = lessonIndex === course.lessons.length - 1;
  const progress = totalChecks > 0 ? (answeredChecks / totalChecks) * 100 : 0;

  if (!lesson || !question) {
    return (
      <section className="mx-auto w-full max-w-3xl px-5 py-10">
        <p className="text-sm text-muted">This lesson could not be loaded.</p>
      </section>
    );
  }

  const feedbackSelected = feedback?.selected ?? null;

  function optionState(index: number) {
    if (!feedback) return selected === index ? "selected" : "idle";
    if (index === feedback.correctIndex) return "correct";
    if (index === feedback.selected) return "wrong";
    return "muted";
  }

  return (
    <section className="mx-auto w-full max-w-3xl px-5 pb-8 pt-4 sm:px-8 sm:pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-coral/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-coral">
          <Lock className="size-3.5" />
          Box stays locked
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
            Lesson {lessonIndex + 1} / {course.lessons.length} · Check{" "}
            {checkIndex + 1} / {lesson.check.questions.length}
          </span>
          {canQuit ? (
            <QuitButton compact onQuit={onQuit} quitting={quitting} />
          ) : null}
        </div>
      </div>

      <div className="mt-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cobalt">
          {course.title}
        </p>
        <h1 className="mt-2 text-balance font-serif text-3xl leading-[1.08] sm:text-4xl">
          {lesson.title}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted">
          <span className="rounded-full border border-line bg-card px-2.5 py-1">
            {answeredChecks} of {totalChecks} checks answered
          </span>
          <span className="rounded-full border border-line bg-card px-2.5 py-1">
            80% across all checks opens the box
          </span>
        </div>
      </div>

      <div
        className="mt-5 h-1.5 overflow-hidden rounded-full bg-line/70"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={totalChecks}
        aria-valuenow={answeredChecks}
        aria-label={`${answeredChecks} of ${totalChecks} lesson checks answered`}
      >
        <div
          className="h-full rounded-full bg-cobalt transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {stage === "lesson" ? (
        <div className="mt-6 rounded-[28px] border border-line bg-card p-5 shadow-card sm:p-8">
          <div className="space-y-4 text-[15px] leading-relaxed text-ink-soft">
            {lesson.teaching.split(/\n{2,}/).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-line bg-paper/50 p-4">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-cobalt" />
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cobalt">
                Key points
              </p>
            </div>
            <ul className="mt-3 space-y-2">
              {lesson.keyPoints.map((point) => (
                <li key={point} className="flex items-start gap-2 text-sm leading-relaxed">
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={onStartCheck}
            className="group mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3.5 text-sm font-bold text-paper transition hover:bg-cobalt"
          >
            Check your understanding
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </button>
          <p className="mt-3 text-center text-[11px] text-muted">
            Two quick checks per lesson. You&apos;ll see the answer and an
            explanation right away.
          </p>
        </div>
      ) : (
        <div className="mt-6 rounded-[28px] border border-line bg-card p-5 shadow-card sm:p-8">
          <div className="flex items-start gap-3 sm:gap-4">
            <span
              aria-hidden="true"
              className="font-serif text-4xl leading-none text-[#8f826a] sm:text-5xl"
            >
              {String(checkIndex + 1).padStart(2, "0")}
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                Check {checkIndex + 1} of {lesson.check.questions.length}
              </p>
              <h2 className="mt-1 text-balance text-lg font-bold leading-snug sm:text-2xl">
                {question.question}
              </h2>
            </div>
          </div>

          <div className="mt-6 grid gap-2.5" role="group" aria-label="Answer options">
            {question.options.map((option, index) => {
              const state = optionState(index);

              return (
                <button
                  key={`${index}-${option}`}
                  type="button"
                  onClick={() => {
                    if (!feedback && !checking) setSelected(index);
                  }}
                  disabled={Boolean(feedback) || checking}
                  aria-label={`Option ${String.fromCharCode(65 + index)}: ${option}`}
                  aria-pressed={selected === index || feedbackSelected === index}
                  className={cn(
                    "group flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition duration-150 disabled:pointer-events-none sm:items-center sm:p-4",
                    state === "selected" &&
                      "border-cobalt bg-cobalt/[0.06] ring-2 ring-cobalt/15",
                    state === "correct" && "border-emerald-600/40 bg-emerald-50",
                    state === "wrong" && "border-coral/45 bg-coral/[0.07]",
                    state === "muted" && "border-line bg-paper/20 opacity-55",
                    state === "idle" &&
                      "border-line bg-paper/30 hover:border-cobalt/35 hover:bg-cobalt/[0.035]",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg border text-xs font-extrabold transition sm:size-9 sm:rounded-xl",
                      state === "selected" && "border-cobalt bg-cobalt text-white",
                      state === "correct" && "border-emerald-600 bg-emerald-600 text-white",
                      state === "wrong" && "border-coral bg-coral text-white",
                      state === "muted" && "border-line bg-card text-muted",
                      state === "idle" &&
                        "border-line bg-card text-muted group-hover:border-cobalt/30 group-hover:text-cobalt",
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
                    {state === "wrong" ? (
                      <XCircle className="size-5 text-coral" />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>

          {feedback ? (
            <div
              role="status"
              aria-live="polite"
              className={cn(
                "mt-5 animate-pop rounded-2xl border p-4 sm:p-5",
                feedback.correct
                  ? "border-emerald-600/25 bg-emerald-50"
                  : "border-coral/25 bg-coral/[0.055]",
              )}
            >
              <div
                className={cn(
                  "flex items-center gap-2 text-sm font-bold",
                  feedback.correct ? "text-emerald-800" : "text-[#9a3412]",
                )}
              >
                {feedback.correct ? (
                  <CheckCircle2 className="size-5" />
                ) : (
                  <XCircle className="size-5" />
                )}
                {feedback.correct ? "Correct!" : "Not quite."}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {feedback.explanation}
              </p>
              {!feedback.correct ? (
                <p className="mt-2.5 text-sm font-semibold leading-relaxed text-ink-soft">
                  The answer is{" "}
                  <span className="font-extrabold">
                    {String.fromCharCode(65 + feedback.correctIndex)}.
                  </span>{" "}
                  {question.options[feedback.correctIndex]}
                </p>
              ) : null}
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-[#8f2f1b]"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{error}</p>
            </div>
          ) : null}

          <div className="mt-6 border-t border-line pt-5">
            {feedback ? (
              <button
                type="button"
                onClick={onNext}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-highlight px-5 py-3 text-sm font-bold text-ink shadow-[0_10px_24px_-12px_rgba(246,214,74,0.9)] transition hover:bg-[#ffdf62]"
              >
                {isLastCheckInLesson && isLastLesson
                  ? "See your result"
                  : isLastCheckInLesson
                    ? `Continue to lesson ${lessonIndex + 2}`
                    : "Next check"}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (selected != null) onAnswer(selected);
                }}
                disabled={selected == null || checking}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-cobalt disabled:pointer-events-none disabled:bg-ink/15 disabled:text-muted"
              >
                {checking ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Checking…
                  </>
                ) : (
                  <>
                    Check answer
                    <Check className="size-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
