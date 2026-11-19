"use client";

import {
  AlertCircle,
  Check,
  FileText,
  KeyRound,
  Lock,
  Mail,
  Sparkles,
  UploadCloud,
  UserRound,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  ACCEPT_STRING,
  DIFFICULTIES,
  DIFFICULTY_COPY,
  LOCKER_PASS_PERCENT,
  MIN_TEXT_CHARS,
  formatBytes,
} from "@/lib/constants";
import { cn } from "@/lib/cn";
import { validateFile } from "@/lib/file-validation";
import { SAMPLE_NOTES } from "@/lib/sample-notes";
import type {
  LockerAccountability,
  LockerDeviceState,
  LockerMode,
  UploadState,
} from "@/lib/types";

type LockerSetupProps = {
  value: UploadState;
  onChange: (patch: Partial<UploadState>) => void;
  mode: LockerMode;
  onModeChange: (mode: LockerMode) => void;
  phoneInside: boolean;
  onPhoneInsideChange: (value: boolean) => void;
  accountability: LockerAccountability;
  onAccountabilityChange: (patch: Partial<LockerAccountability>) => void;
  deviceMode: "simulated" | "live";
  deviceStatus: LockerDeviceState | null;
  error: string | null;
  onError: (message: string | null) => void;
  onStart: () => void;
  onResetDemo: () => void;
};

const TEST_STEPS = [
  {
    number: "01",
    title: "Lock the phone",
    body: "Put it in the box. The latch closes once the quiz is ready.",
  },
  {
    number: "02",
    title: "Take the test",
    body: "One final quiz on this screen. No phone required.",
  },
  {
    number: "03",
    title: "Hit 80%",
    body: "The box opens for a few seconds. Miss it and the box stays locked.",
  },
];

const LEARN_STEPS = [
  {
    number: "01",
    title: "Lock the phone",
    body: "Put it in the box. The latch closes once the course is ready.",
  },
  {
    number: "02",
    title: "Learn the material",
    body: "Short lessons with teaching, key points, and checks along the way.",
  },
  {
    number: "03",
    title: "Pass the checks",
    body: "Score 80% across all lesson checks to open the box.",
  },
];

export function LockerSetup({
  value,
  onChange,
  mode,
  onModeChange,
  phoneInside,
  onPhoneInsideChange,
  accountability,
  onAccountabilityChange,
  deviceMode,
  deviceStatus,
  error,
  onError,
  onStart,
  onResetDemo,
}: LockerSetupProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const boxLocked = Boolean(deviceStatus?.locked);
  const phoneReady =
    deviceMode === "live" ? deviceStatus?.phonePresent !== false : phoneInside;
  const canGenerate =
    value.mode === "file"
      ? Boolean(value.file)
      : value.pastedText.trim().length >= MIN_TEXT_CHARS;
  const threshold = Math.ceil(value.count * (LOCKER_PASS_PERCENT / 100));
  const steps = mode === "learn" ? LEARN_STEPS : TEST_STEPS;

  function acceptFile(next: File | undefined) {
    if (!next) return;
    const validationError = validateFile(next);
    if (validationError) {
      onError(validationError);
      return;
    }
    onChange({ file: next, mode: "file" });
    onError(null);
  }

  function switchMode(mode: UploadState["mode"]) {
    onChange({ mode });
    onError(null);
  }

  return (
    <>
      <section className="relative mx-auto w-full max-w-4xl px-5 pt-6 sm:px-8 sm:pt-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-2 -z-10 h-[360px] w-[min(760px,92vw)] -translate-x-1/2 rounded-full bg-highlight/20 blur-3xl"
        />

        <div className="relative text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft shadow-sm">
            <Lock className="size-3.5 text-cobalt" />
            Locker mode · 80% to open
          </span>

          <h1 className="mx-auto mt-6 max-w-3xl text-balance text-[2.75rem] font-extrabold leading-[0.98] tracking-[-0.05em] sm:text-6xl lg:text-[4.6rem]">
            Lock it. Learn it.{" "}
            <span className="relative isolate inline-block">
              <span
                aria-hidden="true"
                className="absolute inset-x-[-3%] bottom-[0.06em] -z-10 h-[0.32em] -rotate-[1.5deg] rounded-[2px] bg-highlight"
              />
              <em className="font-serif font-normal italic">Earn the key.</em>
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-balance text-base leading-relaxed text-muted sm:text-lg">
            Choose a guided lesson path or a single test. Put your phone in the
            box, work on this screen, and score 80% to open the latch.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted/80">
            <span>Web prototype</span>
            <span aria-hidden="true">·</span>
            <span>
              {deviceMode === "live" ? "Live lock connected" : "Simulated box"}
            </span>
          </div>
        </div>

        <div className="relative mt-10">
          <div
            aria-hidden="true"
            className="absolute inset-x-5 -bottom-2 h-8 rounded-b-[30px] border border-line bg-paper-deep/80"
          />
          <div className="relative rounded-[30px] border border-line bg-card p-2 shadow-card">
            <div className="grid gap-2 lg:grid-cols-[1.12fr_0.88fr]">
              <div
                onDragEnter={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    return;
                  }
                  setDragging(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  acceptFile(event.dataTransfer.files?.[0]);
                }}
                className={cn(
                  "flex min-h-[340px] flex-col rounded-[22px] border border-dashed p-4 transition-colors sm:p-5",
                  dragging
                    ? "border-cobalt bg-cobalt/[0.05]"
                    : "border-line-strong bg-paper/60",
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div
                    role="group"
                    aria-label="Input method"
                    className="inline-flex rounded-xl border border-line bg-paper/80 p-1"
                  >
                    <button
                      type="button"
                      onClick={() => switchMode("file")}
                      aria-pressed={value.mode === "file"}
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-xs font-bold transition",
                        value.mode === "file"
                          ? "bg-card text-ink shadow-sm"
                          : "text-muted hover:text-ink",
                      )}
                    >
                      Upload file
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode("paste")}
                      aria-pressed={value.mode === "paste"}
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-xs font-bold transition",
                        value.mode === "paste"
                          ? "bg-card text-ink shadow-sm"
                          : "text-muted hover:text-ink",
                      )}
                    >
                      Paste text
                    </button>
                  </div>
                  <span className="text-[11px] font-semibold text-muted">
                    {value.mode === "file" ? "4 MB max" : "200 chars min"}
                  </span>
                </div>

                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPT_STRING}
                  aria-label="Choose a file for the locker quiz"
                  tabIndex={-1}
                  className="sr-only"
                  onChange={(event) => {
                    acceptFile(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />

                {value.mode === "file" ? (
                  value.file ? (
                    <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                      <div className="relative">
                        <div className="flex size-16 items-center justify-center rounded-2xl bg-highlight text-ink shadow-sm">
                          <FileText className="size-7" />
                        </div>
                        <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-paper">
                          <Check className="size-3" strokeWidth={3} />
                        </span>
                      </div>
                      <p className="mt-4 max-w-full truncate px-2 text-sm font-bold">
                        {value.file.name}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {formatBytes(value.file.size)} · Ready to lock
                      </p>
                      <div className="mt-4 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => inputRef.current?.click()}
                          className="rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-bold transition hover:border-ink/20"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onChange({ file: null });
                            onError(null);
                          }}
                          className="rounded-lg px-3 py-1.5 text-xs font-bold text-muted transition hover:bg-coral/10 hover:text-coral"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="group flex flex-1 flex-col items-center justify-center rounded-2xl py-8 text-center"
                    >
                      <span
                        className={cn(
                          "flex size-16 items-center justify-center rounded-2xl border transition",
                          dragging
                            ? "border-cobalt bg-cobalt text-white"
                            : "border-line bg-card text-cobalt group-hover:border-cobalt/30 group-hover:bg-cobalt/[0.04]",
                        )}
                      >
                        <UploadCloud className="size-7" />
                      </span>
                      <span className="mt-4 text-base font-bold">
                        {dragging ? "Drop it right here" : "Drop your study material"}
                      </span>
                      <span className="mt-1 text-sm text-muted">
                        or{" "}
                        <span className="font-bold text-cobalt underline decoration-cobalt/30 underline-offset-4 group-hover:decoration-cobalt">
                          browse your files
                        </span>
                      </span>
                      <span className="mt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-muted/70">
                        PDF · DOCX · TXT · MD
                      </span>
                    </button>
                  )
                ) : (
                  <div className="flex flex-1 flex-col pt-3">
                    <label htmlFor="locker-notes-input" className="sr-only">
                      Paste your study material
                    </label>
                    <textarea
                      id="locker-notes-input"
                      value={value.pastedText}
                      onChange={(event) => {
                        onChange({ pastedText: event.target.value });
                        onError(null);
                      }}
                      placeholder="Paste a chapter, an article, or your lecture notes here…"
                      className="min-h-[170px] flex-1 resize-none rounded-2xl border border-line bg-card p-4 text-sm leading-relaxed text-ink outline-none transition placeholder:text-muted/70 focus:border-cobalt/50 focus:ring-4 focus:ring-cobalt/10"
                    />
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <p
                        className={cn(
                          "text-[11px] font-semibold",
                          value.pastedText.trim().length >= MIN_TEXT_CHARS
                            ? "text-emerald-700"
                            : "text-muted",
                        )}
                      >
                        {value.pastedText.length.toLocaleString()} characters
                        {value.pastedText.trim().length >= MIN_TEXT_CHARS
                          ? " · ready"
                          : ` · ${MIN_TEXT_CHARS - value.pastedText.trim().length} to go`}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onChange({ pastedText: SAMPLE_NOTES, mode: "paste" });
                          onError(null);
                        }}
                        className="text-xs font-bold text-cobalt underline decoration-cobalt/30 underline-offset-4 transition hover:decoration-cobalt"
                      >
                        Try sample notes
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col rounded-[22px] bg-ink p-5 text-paper sm:p-6">
                <div className="flex items-center gap-2">
                  <Lock className="size-4 text-highlight" />
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-paper/65">
                    Box check
                  </h2>
                </div>

                <div className="mt-4">
                  <div
                    role="group"
                    aria-label="Session mode"
                    className="grid grid-cols-2 gap-1 rounded-xl bg-white/[0.06] p-1"
                  >
                    {(["learn", "test"] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => onModeChange(option)}
                        aria-pressed={mode === option}
                        className={cn(
                          "rounded-lg px-2 py-2 text-sm font-bold capitalize transition",
                          mode === option
                            ? "bg-highlight text-ink shadow-sm"
                            : "text-paper/65 hover:bg-white/10 hover:text-paper",
                        )}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-paper/50">
                    {mode === "learn"
                      ? "Tutor me through it: 3–5 lessons with checks along the way. 80% across all checks opens the box."
                      : "One final quiz. Score 80% to open the box."}
                  </p>
                </div>

                {deviceMode === "simulated" ? (
                  <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
                    <div>
                      <p className="text-sm font-bold">Phone in the box</p>
                      <p className="mt-0.5 text-[11px] text-paper/45">
                        {boxLocked
                          ? "Box is already locked"
                          : phoneInside
                            ? "Ready to lock"
                            : "Place your phone inside"}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={phoneInside}
                      aria-label="Phone is in the box"
                      disabled={boxLocked}
                      onClick={() => onPhoneInsideChange(!phoneInside)}
                      className={cn(
                        "relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-50",
                        phoneInside ? "bg-highlight" : "bg-white/15",
                      )}
                    >
                      <span
                        className={cn(
                          "absolute top-1 size-5 rounded-full bg-ink transition-all",
                          phoneInside ? "left-6" : "left-1",
                        )}
                      />
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-bold">Phone sensor</p>
                      <span
                        className={cn(
                          "text-[10px] font-bold uppercase tracking-[0.1em]",
                          deviceStatus?.phonePresent === true
                            ? "text-emerald-300"
                            : deviceStatus?.phonePresent === false
                              ? "text-coral"
                              : "text-paper/45",
                        )}
                      >
                        {deviceStatus?.phonePresent === true
                          ? "Inside"
                          : deviceStatus?.phonePresent === false
                            ? "Not detected"
                            : "No sensor"}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-paper/45">
                      The lock device checks the phone before closing.
                    </p>
                  </div>
                )}

                {boxLocked ? (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-coral/20 bg-coral/[0.08] p-3 text-[11px] leading-relaxed text-coral">
                    <Lock className="mt-0.5 size-3.5 shrink-0" />
                    The box is already locked. Generate a{" "}
                    {mode === "learn" ? "course" : "quiz"} to unlock it.
                  </div>
                ) : null}

                {mode === "test" ? (
                  <div className="mt-5">
                    <div className="flex items-center justify-between gap-3">
                      <p id="locker-questions-label" className="text-sm font-bold">
                        Questions
                      </p>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-paper/60">
                        Multiple choice
                      </span>
                    </div>
                    <div
                      role="group"
                      aria-labelledby="locker-questions-label"
                      className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-white/[0.06] p-1"
                    >
                      {[5, 10, 15].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => {
                            onChange({ count: count as UploadState["count"] });
                            onError(null);
                          }}
                          aria-pressed={value.count === count}
                          className={cn(
                            "rounded-lg px-2 py-2 text-sm font-bold transition",
                            value.count === count
                              ? "bg-highlight text-ink shadow-sm"
                              : "text-paper/65 hover:bg-white/10 hover:text-paper",
                          )}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mt-5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-bold">Lesson plan</p>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-paper/60">
                        Auto
                      </span>
                    </div>
                    <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
                      <p className="text-sm font-bold">3–5 lessons</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-paper/50">
                        Two checks per lesson, with instant feedback after each
                        answer.
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-4">
                  <p id="locker-difficulty-label" className="text-sm font-bold">
                    Difficulty
                  </p>
                  <div
                    role="group"
                    aria-labelledby="locker-difficulty-label"
                    className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-white/[0.06] p-1"
                  >
                    {DIFFICULTIES.map((difficulty) => (
                      <button
                        key={difficulty}
                        type="button"
                        onClick={() => {
                          onChange({ difficulty });
                          onError(null);
                        }}
                        aria-pressed={value.difficulty === difficulty}
                        className={cn(
                          "rounded-lg px-2 py-2 text-xs font-bold capitalize transition sm:text-sm",
                          value.difficulty === difficulty
                            ? "bg-highlight text-ink shadow-sm"
                            : "text-paper/65 hover:bg-white/10 hover:text-paper",
                        )}
                      >
                        {difficulty}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 min-h-8 text-[11px] leading-relaxed text-paper/50">
                    {DIFFICULTY_COPY[value.difficulty]}
                  </p>
                </div>

                <div className="mt-4 rounded-xl border border-highlight/20 bg-highlight/[0.08] p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-highlight">
                    Pass mark
                  </p>
                  <p className="mt-1 text-sm font-bold">
                    {mode === "learn"
                      ? "80% across all lesson checks"
                      : `${threshold} of ${value.count} correct`}
                  </p>
                  <p className="mt-0.5 text-[11px] text-paper/50">
                    {mode === "learn"
                      ? "The exact number depends on the lesson plan."
                      : "80% or higher opens the box."}
                  </p>
                </div>

                <p className="mt-auto flex items-start gap-2 border-t border-white/10 pt-4 text-[11px] leading-relaxed text-paper/45">
                  <Sparkles className="mt-0.5 size-3.5 shrink-0 text-highlight" />
                  The box locks only after the {mode === "learn" ? "course" : "quiz"} is
                  ready. If generation fails, nothing locks.
                </p>
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="mx-2 mt-2 flex items-start gap-2 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-[#8f2f1b]"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <p>{error}</p>
              </div>
            ) : null}

            <div className="mx-2 mt-2 rounded-[22px] border border-line bg-card p-4 sm:px-5">
              <div className="flex items-start gap-2.5">
                <UserRound className="mt-0.5 size-4 shrink-0 text-cobalt" />
                <div>
                  <p className="text-xs font-bold">Accountability</p>
                  <p className="text-xs leading-relaxed text-muted">
                    If you press “I am a quitter,” the box opens and this
                    address gets a message.
                  </p>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                    Your name
                  </span>
                  <input
                    type="text"
                    value={accountability.name}
                    onChange={(event) =>
                      onAccountabilityChange({ name: event.target.value })
                    }
                    placeholder="e.g. Jane"
                    autoComplete="name"
                    className="mt-1 w-full rounded-xl border border-line bg-paper/60 px-3 py-2 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-cobalt/50 focus:ring-4 focus:ring-cobalt/10"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                    Accountability email
                  </span>
                  <input
                    type="email"
                    value={accountability.email}
                    onChange={(event) =>
                      onAccountabilityChange({ email: event.target.value })
                    }
                    placeholder="you@example.com"
                    autoComplete="email"
                    inputMode="email"
                    className="mt-1 w-full rounded-xl border border-line bg-paper/60 px-3 py-2 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-cobalt/50 focus:ring-4 focus:ring-cobalt/10"
                  />
                </label>
              </div>

              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
                <Mail className="mt-0.5 size-3.5 shrink-0 text-cobalt" />
                Used only for the quit notification. Leave blank to skip the
                email.
              </p>
            </div>

            <div className="mt-2 rounded-[22px] border border-line bg-paper/40 p-4 sm:px-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <KeyRound className="mt-0.5 size-4 shrink-0 text-cobalt" />
                  <div>
                    <p className="text-xs font-bold">
                      Physical emergency release required.
                    </p>
                    <p className="text-xs leading-relaxed text-muted">
                      Keep the key accessible. Never rely on software alone.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onStart}
                  disabled={!canGenerate || !phoneReady}
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-highlight px-5 py-3 text-sm font-bold text-ink shadow-[0_10px_24px_-12px_rgba(246,214,74,0.9)] transition hover:bg-[#ffdf62] disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-muted disabled:shadow-none sm:min-w-64"
                >
                  {boxLocked
                    ? mode === "learn"
                      ? "Generate course to unlock"
                      : "Generate quiz to unlock"
                    : mode === "learn"
                      ? "Generate course & lock the box"
                      : "Generate quiz & lock the box"}
                  <Lock className="size-4 transition-transform group-hover:-rotate-6" />
                </button>
              </div>

              {deviceMode === "simulated" ? (
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="mt-3 text-[11px] font-bold text-muted underline decoration-line-strong underline-offset-4 transition hover:text-ink hover:decoration-ink/30"
                >
                  Reset simulated box
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.number}
              className="rounded-[20px] border border-line bg-card p-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-serif text-2xl text-[#8f826a]">
                  {step.number}
                </span>
                <span className="flex size-8 items-center justify-center rounded-xl bg-highlight/30 text-ink">
                  <Lock className="size-3.5" />
                </span>
              </div>
              <h2 className="mt-4 text-sm font-bold">{step.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
