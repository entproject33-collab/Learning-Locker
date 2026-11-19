"use client";

import { AlertCircle, FileText, Lock, Play, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { LOCKER_PASS_PERCENT } from "@/lib/constants";
import type {
  LockerDeviceState,
  LockerMode,
  LockerPublicCourse,
  LockerPublicQuiz,
  LockerSessionMeta,
} from "@/lib/types";
import { LockerDeviceCard } from "./locker-device-card";
import { QuitButton } from "./quit-button";

type LockerLockedProps = {
  mode: LockerMode;
  quiz?: LockerPublicQuiz;
  course?: LockerPublicCourse;
  meta: LockerSessionMeta;
  deviceStatus: LockerDeviceState | null;
  error: string | null;
  onStart: () => void;
  onQuit: () => void;
  quitting: boolean;
  canQuit: boolean;
  quitEmail: string;
  onResetDemo: () => void;
};

export function LockerLocked({
  mode,
  quiz,
  course,
  meta,
  deviceStatus,
  error,
  onStart,
  onQuit,
  quitting,
  canQuit,
  quitEmail,
  onResetDemo,
}: LockerLockedProps) {
  const isLearn = mode === "learn";
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const startedAt = new Date(meta.startedAt).getTime();
  const elapsed = now === null ? 0 : Math.max(0, now - startedAt);
  const minutes = Math.floor(elapsed / 60_000);
  const seconds = Math.floor((elapsed % 60_000) / 1000);

  return (
    <section className="mx-auto w-full max-w-4xl px-5 pb-8 pt-4 sm:px-8 sm:pt-6">
      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.85fr]">
        <div className="rounded-[32px] border border-line bg-card p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-coral/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-coral">
              <Lock className="size-3.5" />
              Box locked
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper/50 px-3 py-1.5 text-[11px] font-bold text-muted">
              <Timer className="size-3.5" />
              Locked for {minutes}:{String(seconds).padStart(2, "0")}
            </span>
          </div>

          <div className="mt-7 flex flex-col items-center text-center">
            <div className="flex size-24 items-center justify-center rounded-[30px] bg-ink text-highlight shadow-card">
              <Lock className="size-11" />
            </div>
            <h1 className="mt-6 text-balance font-serif text-4xl leading-[1.03] sm:text-5xl">
              The box is locked.
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
              {isLearn ? (
                <>
                  Your phone is inside. Score{" "}
                  <strong className="font-bold text-ink">
                    {LOCKER_PASS_PERCENT}% across all {meta.checkCount} lesson checks
                  </strong>{" "}
                  to open the latch.
                </>
              ) : (
                <>
                  Your phone is inside. Score{" "}
                  <strong className="font-bold text-ink">
                    {meta.threshold} of {meta.count}
                  </strong>{" "}
                  ({LOCKER_PASS_PERCENT}%) to open the latch.
                </>
              )}
            </p>
          </div>

          <div className="mt-7 rounded-2xl border border-line bg-paper/50 p-4">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-highlight/40 text-ink">
                <FileText className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                  {isLearn ? "Course ready" : "Quiz ready"}
                </p>
                <p className="mt-0.5 truncate text-sm font-bold">
                  {isLearn ? course?.title ?? "Your course" : quiz?.title ?? "Your quiz"}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {isLearn
                    ? `${meta.lessonCount ?? 0} lessons · ${meta.checkCount ?? 0} checks`
                    : `${meta.count} questions`}{" "}
                  · <span className="capitalize">{meta.difficulty}</span> · from{" "}
                  {meta.source}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="group mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-highlight px-5 py-3.5 text-sm font-bold text-ink shadow-[0_10px_24px_-12px_rgba(246,214,74,0.9)] transition hover:bg-[#ffdf62]"
          >
            <Play className="size-4" />
            {isLearn ? "Start learning" : "Start the quiz"}
          </button>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
            {isLearn
              ? "Work through each lesson. You'll get instant feedback after every check."
              : "Answer all questions, then submit. You can change answers before submitting."}
          </p>

          {canQuit ? (
            <>
              <QuitButton
                onQuit={onQuit}
                quitting={quitting}
                className="mt-4 w-full"
              />
              <p className="mt-2 text-center text-[11px] leading-relaxed text-muted">
                This opens the box and emails{" "}
                {quitEmail.trim() || "your accountability contact"}.
              </p>
            </>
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
        </div>

        <div className="flex flex-col gap-4">
          <LockerDeviceCard status={deviceStatus} onResetDemo={onResetDemo} />
          <div className="rounded-[22px] border border-line bg-card p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cobalt">
              If you fail
            </p>
            <h2 className="mt-2 font-serif text-2xl leading-tight">
              The box stays locked.
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {isLearn
                ? "You can try a new learning path from the same material. The phone stays inside until you pass."
                : "You can generate a fresh quiz from the same material and try again. The phone stays inside until you pass."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
