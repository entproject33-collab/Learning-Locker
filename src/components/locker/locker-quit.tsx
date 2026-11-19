"use client";

import { DoorOpen, Mail, RotateCcw } from "lucide-react";
import type { LockerQuitResponse } from "@/lib/types";

type LockerQuitProps = {
  notice: LockerQuitResponse;
  onNewSession: () => void;
};

export function LockerQuit({ notice, onNewSession }: LockerQuitProps) {
  return (
    <section className="mx-auto w-full max-w-2xl px-5 pb-8 pt-10 sm:px-8">
      <div className="rounded-[32px] border border-coral/30 bg-card p-6 shadow-card sm:p-8">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-coral/10 text-coral">
          <DoorOpen className="size-7" />
        </div>

        <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.16em] text-coral">
          Session ended
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight">You quit.</h1>

        <p className="mt-3 text-sm leading-relaxed text-muted">
          {notice.device.locked
            ? "The box didn't respond. Use the physical emergency release."
            : "The box is open. Take your phone."}
        </p>

        <div className="mt-4 rounded-xl border border-line bg-paper/50 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            {notice.mode === "learn" ? "Learning session" : "Test session"}
          </p>
          <p className="mt-1 text-sm font-bold leading-relaxed text-ink">
            {notice.courseTitle}
          </p>
          {notice.sourceTitle ? (
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              From {notice.sourceTitle}
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex items-start gap-2 rounded-xl border border-line bg-paper/50 p-3 text-xs leading-relaxed text-muted">
          <Mail className="mt-0.5 size-4 shrink-0 text-cobalt" />
          <p>{notice.emailMessage}</p>
        </div>

        {notice.emailSent ? (
          <p className="mt-4 rounded-xl border border-coral/20 bg-coral/[0.06] px-4 py-3 text-xs leading-relaxed text-[#8f2f1b]">
            “{notice.name} has no discipline and does not care about their
            education.”
          </p>
        ) : null}

        <button
          type="button"
          onClick={onNewSession}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-ink/90"
        >
          <RotateCcw className="size-4" />
          Start a new session
        </button>
      </div>
    </section>
  );
}
