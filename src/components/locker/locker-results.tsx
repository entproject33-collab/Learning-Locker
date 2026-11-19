"use client";

import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Lock,
  Plus,
  RefreshCw,
  Sparkles,
  Unlock,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { LOCKER_PASS_PERCENT } from "@/lib/constants";
import type {
  LockerDeviceState,
  LockerQuestion,
  LockerTestGradeResponse,
  QuizQuestion,
} from "@/lib/types";
import { ReviewItem } from "@/components/results-screen";
import { ScoreRing } from "@/components/score-ring";
import { LockerDeviceCard } from "./locker-device-card";
import { QuitButton } from "./quit-button";

type LockerResultsProps = {
  grade: LockerTestGradeResponse;
  deviceStatus: LockerDeviceState | null;
  error: string | null;
  onRetryQuiz: () => void;
  onChangeMaterial: () => void;
  onNewSession: () => void;
  onRetryUnlock: () => void;
  onQuit: () => void;
  quitting: boolean;
  canQuit: boolean;
};

function FailedReviewItem({
  question,
  index,
  selected,
  correct,
}: {
  question: LockerQuestion;
  index: number;
  selected: number | null;
  correct: boolean;
}) {
  return (
    <details className="group rounded-2xl border border-line bg-card transition open:shadow-card">
      <summary className="flex cursor-pointer list-none items-start gap-3 p-4 [&::-webkit-details-marker]:hidden sm:p-5">
        <span
          className={cn(
            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl",
            correct ? "bg-emerald-100 text-emerald-700" : "bg-coral/10 text-coral",
          )}
        >
          {correct ? (
            <CheckCircle2 className="size-4" />
          ) : (
            <XCircle className="size-4" />
          )}
        </span>
        <span className="flex-1">
          <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            Question {index + 1}
          </span>
          <span className="mt-1 block text-sm font-bold leading-snug sm:text-base">
            {question.question}
          </span>
        </span>
        <ChevronDown className="mt-1 size-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="border-t border-line px-4 pb-5 pt-4 sm:px-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
          Your answer
        </p>
        <p className="mt-1 text-sm leading-relaxed">
          {selected != null
            ? `${String.fromCharCode(65 + selected)}. ${question.options[selected]}`
            : "No answer selected."}
        </p>
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-paper/60 p-3 text-xs leading-relaxed text-muted">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-coral" />
          Correct answers and explanations are hidden until you pass. Try a fresh
          quiz from the same material.
        </div>
      </div>
    </details>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone: "green" | "coral" | "cobalt";
}) {
  const tones = {
    green: "text-emerald-700",
    coral: "text-coral",
    cobalt: "text-cobalt",
  };

  return (
    <div className="rounded-2xl border border-line bg-paper/40 px-3 py-3 text-center">
      <p className={cn("text-2xl font-extrabold", tones[tone])}>{value}</p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
        {label}
      </p>
    </div>
  );
}

export function LockerResults({
  grade,
  deviceStatus,
  error,
  onRetryQuiz,
  onChangeMaterial,
  onNewSession,
  onRetryUnlock,
  onQuit,
  quitting,
  canQuit,
}: LockerResultsProps) {
  const { passed, score, total, percent, threshold, device, quiz, results } = grade;
  const unlockFailed = passed && device.locked;
  const unlocked = passed && !device.locked;
  const [seconds, setSeconds] = useState(device.unlockSeconds ?? 8);

  useEffect(() => {
    if (!unlocked) return;
    const interval = window.setInterval(() => {
      setSeconds((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [unlocked]);

  const displayDevice =
    unlocked && seconds === 0
      ? { ...(deviceStatus ?? device), locked: true, message: "Box relocked." }
      : deviceStatus ?? device;

  const reviewQuestions: QuizQuestion[] = quiz.questions.map((question, index) => ({
    ...question,
    correctIndex: results[index]?.correctIndex ?? 0,
    explanation: results[index]?.explanation ?? "",
  }));

  return (
    <section className="mx-auto w-full max-w-4xl px-5 pb-8 pt-4 sm:px-8 sm:pt-6">
      <div
        className={cn(
          "relative overflow-hidden rounded-[32px] border bg-card p-6 shadow-card sm:p-10",
          unlocked
            ? "border-emerald-600/25"
            : unlockFailed
              ? "border-amber-500/30"
              : "border-coral/25",
        )}
      >
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -right-24 -top-28 size-72 rounded-full blur-3xl",
            unlocked ? "bg-emerald-400/15" : "bg-coral/10",
          )}
        />

        <div className="relative flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em]",
              unlocked
                ? "bg-emerald-100 text-emerald-800"
                : unlockFailed
                  ? "bg-amber-100 text-amber-800"
                  : "bg-coral/10 text-coral",
            )}
          >
            {unlocked ? <Unlock className="size-3.5" /> : <Lock className="size-3.5" />}
            {unlocked
              ? "Box unlocked"
              : unlockFailed
                ? "Quiz passed · box still locked"
                : "Box stays locked"}
          </span>
          <span className="rounded-full border border-line bg-paper/50 px-3 py-1.5 text-[11px] font-semibold text-muted">
            Pass mark {threshold}/{total} · {LOCKER_PASS_PERCENT}%
          </span>
        </div>

        <div className="relative mt-6 grid gap-8 md:grid-cols-[auto_1fr] md:items-center">
          <div className="justify-self-center md:justify-self-start">
            <ScoreRing correct={score} total={total} />
          </div>

          <div>
            <h1 className="max-w-xl text-balance font-serif text-4xl leading-[1.04] sm:text-5xl">
              {unlocked
                ? "You earned the key."
                : unlockFailed
                  ? "You passed, but the box didn't open."
                  : "Not quite yet."}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
              You scored {score}/{total} ({percent}%).{" "}
              {unlocked
                ? seconds > 0
                  ? `The latch is open for ${seconds} second${seconds === 1 ? "" : "s"}.`
                  : "The latch has relocked. Close the lid to re-arm the box."
                : unlockFailed
                  ? "The quiz is passed, but the lock device didn't respond. Use the physical emergency release or retry the unlock."
                  : `You needed ${threshold}/${total} (${LOCKER_PASS_PERCENT}%). The phone stays in the box.`}
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              {unlocked ? (
                <button
                  type="button"
                  onClick={onNewSession}
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-cobalt"
                >
                  <Plus className="size-4" />
                  Start a new session
                </button>
              ) : unlockFailed ? (
                <>
                  <button
                    type="button"
                    onClick={onRetryUnlock}
                    className="group inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-ink transition hover:bg-amber-400"
                  >
                    <RefreshCw className="size-4" />
                    Try unlock again
                  </button>
                  <button
                    type="button"
                    onClick={onNewSession}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-5 py-3 text-sm font-bold transition hover:border-ink/20"
                  >
                    Start over
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onRetryQuiz}
                    className="group inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-cobalt"
                  >
                    <RefreshCw className="size-4 transition-transform group-hover:rotate-45" />
                    Try a new quiz
                  </button>
                  <button
                    type="button"
                    onClick={onChangeMaterial}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-5 py-3 text-sm font-bold transition hover:border-ink/20"
                  >
                    Change material
                  </button>
                </>
              )}
              {!unlocked && canQuit ? (
                <QuitButton onQuit={onQuit} quitting={quitting} />
              ) : null}
            </div>

            {error ? (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-[#8f2f1b]"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <p>{error}</p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-3 gap-2 border-t border-line pt-6 sm:gap-3">
          <Stat label="Correct" value={score} tone="green" />
          <Stat label="Missed" value={total - score} tone="coral" />
          <Stat label="Accuracy" value={`${percent}%`} tone="cobalt" />
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <LockerDeviceCard status={displayDevice} />
        <div className="rounded-[22px] border border-line bg-card p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-cobalt" />
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cobalt">
              What next
            </p>
          </div>
          <h2 className="mt-2 font-serif text-2xl leading-tight">
            {unlocked
              ? "Take your phone. Close the lid."
              : "The phone stays inside."}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {unlocked
              ? "The box relocks after a few seconds. Start a new session whenever you want to lock it again."
              : "Try a fresh quiz from the same material, or change the material and generate a new one. The box stays locked either way."}
          </p>
        </div>
      </div>

      <div className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cobalt">
              Review
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl">
              {passed ? "Every answer, explained." : "Review the misses."}
            </h2>
          </div>
          <p className="text-xs text-muted">
            {passed
              ? "Tap a question to open it."
              : "Correct answers stay hidden until you pass."}
          </p>
        </div>

        <div className="mt-5 space-y-3">
          {passed
            ? quiz.questions.map((question, index) => (
                <ReviewItem
                  key={`${index}-${question.question}`}
                  question={reviewQuestions[index]}
                  index={index}
                  selected={results[index]?.selected ?? null}
                />
              ))
            : quiz.questions.map((question, index) => (
                <FailedReviewItem
                  key={`${index}-${question.question}`}
                  question={question}
                  index={index}
                  selected={results[index]?.selected ?? null}
                  correct={results[index]?.correct ?? false}
                />
              ))}
        </div>
      </div>
    </section>
  );
}
