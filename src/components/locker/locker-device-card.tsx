"use client";

import { KeyRound, Lock, RefreshCw, Unlock } from "lucide-react";
import { cn } from "@/lib/cn";
import type { LockerDeviceState } from "@/lib/types";

type LockerDeviceCardProps = {
  status: LockerDeviceState | null;
  onResetDemo?: () => void;
  className?: string;
};

export function LockerDeviceCard({
  status,
  onResetDemo,
  className,
}: LockerDeviceCardProps) {
  const mode = status?.mode ?? "simulated";
  const locked = status?.locked ?? true;
  const phonePresent = status?.phonePresent;

  return (
    <aside className={cn("rounded-[22px] bg-ink p-5 text-paper", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-highlight text-ink">
            {locked ? <Lock className="size-4" /> : <Unlock className="size-4" />}
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-paper/45">
              Lock box
            </p>
            <p className="text-sm font-bold">
              {mode === "live" ? "Live device" : "Simulated box"}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em]",
            locked
              ? "bg-coral/15 text-coral"
              : "bg-emerald-400/15 text-emerald-300",
          )}
        >
          {locked ? "Locked" : "Open"}
        </span>
      </div>

      <dl className="mt-5 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-paper/45">Latch</dt>
          <dd className="font-semibold">{locked ? "Engaged" : "Released"}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-paper/45">Phone</dt>
          <dd className="font-semibold">
            {phonePresent === true
              ? "Inside"
              : phonePresent === false
                ? "Not detected"
                : "No sensor"}
          </dd>
        </div>
        {status?.message ? (
          <div className="flex items-start justify-between gap-3">
            <dt className="shrink-0 text-paper/45">Signal</dt>
            <dd className="text-right font-semibold leading-relaxed text-paper/80">
              {status.message}
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-5 flex items-start gap-2 border-t border-white/10 pt-4 text-[11px] leading-relaxed text-paper/45">
        <KeyRound className="mt-0.5 size-3.5 shrink-0 text-highlight" />
        Physical emergency release required. Keep the key accessible.
      </div>

      {onResetDemo && mode === "simulated" ? (
        <button
          type="button"
          onClick={onResetDemo}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-paper/60 transition hover:bg-white/5 hover:text-paper"
        >
          <RefreshCw className="size-3.5" />
          Reset demo box
        </button>
      ) : null}
    </aside>
  );
}
