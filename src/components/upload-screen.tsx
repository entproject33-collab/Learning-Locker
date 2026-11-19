"use client";

import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  UploadCloud,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  ACCEPT_STRING,
  DIFFICULTIES,
  DIFFICULTY_COPY,
  MIN_TEXT_CHARS,
  formatBytes,
} from "@/lib/constants";
import { cn } from "@/lib/cn";
import { validateFile } from "@/lib/file-validation";
import { SAMPLE_NOTES } from "@/lib/sample-notes";
import type { UploadState } from "@/lib/types";

type UploadScreenProps = {
  value: UploadState;
  onChange: (patch: Partial<UploadState>) => void;
  error: string | null;
  onError: (message: string | null) => void;
  onGenerate: () => void;
};

const STEPS = [
  {
    icon: UploadCloud,
    title: "Drop in your material",
    body: "A PDF, Word doc, text file, or pasted notes. Up to 4 MB of lecture slides, chapters, or reports.",
    color: "bg-highlight/35 text-ink",
  },
  {
    icon: Sparkles,
    title: "We find the through-lines",
    body: "The quiz engine reads for key ideas, definitions, and relationships — not just random sentences.",
    color: "bg-cobalt/10 text-cobalt",
  },
  {
    icon: Trophy,
    title: "Quiz yourself",
    body: "Answer 5–15 multiple-choice questions, get instant feedback, and review every explanation.",
    color: "bg-mint text-emerald-800",
  },
];


export function UploadScreen({
  value,
  onChange,
  error,
  onError,
  onGenerate,
}: UploadScreenProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const canGenerate =
    value.mode === "file"
      ? Boolean(value.file)
      : value.pastedText.trim().length >= MIN_TEXT_CHARS;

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
            <Sparkles className="size-3.5 text-cobalt" />
            Your notes, but make them a quiz
          </span>

          <h1 className="mx-auto mt-6 max-w-3xl text-balance text-[2.75rem] font-extrabold leading-[0.98] tracking-[-0.05em] sm:text-6xl lg:text-[4.6rem]">
            Turn any file into a{" "}
            <span className="relative isolate inline-block">
              <span
                aria-hidden="true"
                className="absolute inset-x-[-3%] bottom-[0.06em] -z-10 h-[0.32em] -rotate-[1.5deg] rounded-[2px] bg-highlight"
              />
              <em className="font-serif font-normal italic">quiz.</em>
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-balance text-base leading-relaxed text-muted sm:text-lg">
            Drop in lecture notes, a chapter, or a report. We pull out the big ideas and
            turn them into a multiple-choice quiz with explanations.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {["PDF", "DOCX", "TXT", "MD"].map((format) => (
              <span
                key={format}
                className="rounded-full border border-line bg-card px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] text-muted"
              >
                {format}
              </span>
            ))}
            <span className="px-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
              up to 4 MB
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
                  aria-label="Choose a file"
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
                        {formatBytes(value.file.size)} · Ready to quiz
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
                        {dragging ? "Drop it right here" : "Drop your file here"}
                      </span>
                      <span className="mt-1 text-sm text-muted">
                        or{" "}
                        <span className="font-bold text-cobalt underline decoration-cobalt/30 underline-offset-4 group-hover:decoration-cobalt">
                          browse your files
                        </span>
                      </span>
                      <span className="mt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                        PDF · DOCX · TXT · MD
                      </span>
                    </button>
                  )
                ) : (
                  <div className="flex flex-1 flex-col pt-3">
                    <label htmlFor="notes-input" className="sr-only">
                      Paste your notes
                    </label>
                    <textarea
                      id="notes-input"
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
                  <SlidersHorizontal className="size-4 text-highlight" />
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-paper/65">
                    Quiz settings
                  </h2>
                </div>

                <div className="mt-6">
                  <div className="flex items-center justify-between gap-3">
                    <p id="questions-label" className="text-sm font-bold">
                      Questions
                    </p>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-paper/60">
                      Multiple choice
                    </span>
                  </div>
                  <div
                    role="group"
                    aria-labelledby="questions-label"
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

                <div className="mt-5">
                  <p id="difficulty-label" className="text-sm font-bold">
                    Difficulty
                  </p>
                  <div
                    role="group"
                    aria-labelledby="difficulty-label"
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
                  <p className="mt-3 min-h-10 text-xs leading-relaxed text-paper/65">
                    {DIFFICULTY_COPY[value.difficulty]}
                  </p>
                </div>

                <div className="mt-auto border-t border-white/10 pt-5">
                  <p className="flex items-start gap-2 text-xs leading-relaxed text-paper/60">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-highlight" />
                    Four options per question, one right answer.
                  </p>
                  <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-paper/60">
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-highlight" />
                    A short explanation for every answer.
                  </p>
                </div>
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

            <div className="mt-2 rounded-[22px] border border-line bg-paper/40 p-4 sm:px-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-cobalt" />
                  <div>
                    <p className="text-xs font-bold">Your file stays yours.</p>
                    <p className="text-xs leading-relaxed text-muted">
                      Parsed in memory, never stored.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onGenerate}
                  disabled={!canGenerate}
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-highlight px-5 py-3 text-sm font-bold text-ink shadow-[0_10px_24px_-12px_rgba(246,214,74,0.9)] transition hover:bg-[#ffdf62] disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-muted disabled:shadow-none sm:min-w-56"
                >
                  Generate {value.count}-question quiz
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="mx-auto mt-24 w-full max-w-6xl scroll-mt-10 px-5 sm:px-8"
      >
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cobalt">
              How it works
            </p>
            <h2 className="mt-3 max-w-md font-serif text-4xl leading-[1.03] sm:text-5xl">
              From document to <em className="italic">done</em> in three steps.
            </h2>
          </div>
          <p className="max-w-lg text-sm leading-relaxed text-muted lg:justify-self-end">
            No prompt engineering, no blank page. Drop in what you&apos;re studying and
            start with a quiz that meets you where you are.
          </p>
        </div>

        <div className="mt-10 grid gap-3 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <div
              key={step.title}
              className="group relative overflow-hidden rounded-[24px] border border-line bg-card p-6 transition duration-300 hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="flex items-start justify-between">
                <div
                  className={cn(
                    "flex size-11 items-center justify-center rounded-2xl",
                    step.color,
                  )}
                >
                  <step.icon className="size-5" />
                </div>
                <span
                  aria-hidden="true"
                  className="font-serif text-3xl text-[#8f826a]"
                >
                  0{index + 1}
                </span>
              </div>
              <h3 className="mt-8 text-lg font-bold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
