"use client";

import { Lock, Plus, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { LoadingScreen } from "@/components/loading-screen";
import { Logo } from "@/components/logo";
import { QuizScreen } from "@/components/quiz-screen";
import { ResultsScreen } from "@/components/results-screen";
import { UploadScreen } from "@/components/upload-screen";
import { MIN_TEXT_CHARS } from "@/lib/constants";
import type {
  Quiz,
  QuizApiError,
  QuizApiResponse,
  QuizMeta,
  UploadState,
} from "@/lib/types";

type Phase = "upload" | "loading" | "quiz" | "results";

const INITIAL_UPLOAD: UploadState = {
  mode: "file",
  file: null,
  pastedText: "",
  count: 10,
  difficulty: "medium",
};

function SiteHeader({ phase, onReset }: { phase: Phase; onReset: () => void }) {
  return (
    <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-6 sm:px-8">
      <button
        type="button"
        onClick={onReset}
        className="rounded-xl text-ink transition hover:opacity-75"
        aria-label="Learning Locker home"
      >
        <Logo />
      </button>

      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          href="/locker"
          aria-label="Locker mode"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-bold transition hover:border-ink/20"
        >
          <Lock className="size-3.5" />
          <span className="hidden sm:inline">Locker mode</span>
        </Link>

        {phase === "upload" ? (
          <a
            href="#how-it-works"
            className="hidden rounded-lg px-2 py-1 text-sm font-semibold text-muted transition hover:text-ink sm:inline-flex"
          >
            How it works
          </a>
        ) : (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-bold transition hover:border-ink/20"
          >
            <Plus className="size-3.5" />
            New quiz
          </button>
        )}

        <span className="hidden items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-muted md:inline-flex">
          <ShieldCheck className="size-3.5 text-cobalt" />
          No file storage
        </span>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="relative z-10 mx-auto mt-16 flex w-full max-w-6xl flex-col gap-2 border-t border-line px-5 py-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <p className="font-semibold">Learning Locker — built for active recall.</p>
      <p className="flex items-center gap-1.5">
        <Lock className="size-3" />
        Files are processed in memory and never stored.
      </p>
    </footer>
  );
}

export function QuizApp() {
  const [phase, setPhase] = useState<Phase>("upload");
  const [upload, setUpload] = useState<UploadState>(INITIAL_UPLOAD);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [meta, setMeta] = useState<QuizMeta | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [loadingSource, setLoadingSource] = useState("Your notes");
  const abortRef = useRef<AbortController | null>(null);

  const updateUpload = useCallback((patch: Partial<UploadState>) => {
    setUpload((previous) => ({ ...previous, ...patch }));
  }, []);

  const resetAll = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setPhase("upload");
    setUpload(INITIAL_UPLOAD);
    setError(null);
    setQuiz(null);
    setMeta(null);
    setAnswers([]);
    setAttempt(0);
    setLoadingSource("Your notes");
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [phase]);

  async function handleGenerate() {
    setError(null);

    const usingFile = upload.mode === "file";
    if (usingFile && !upload.file) {
      setError("Choose a file first.");
      return;
    }
    if (!usingFile && upload.pastedText.trim().length < MIN_TEXT_CHARS) {
      setError(
        `Paste at least ${MIN_TEXT_CHARS} characters so there's enough material to work with.`,
      );
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setLoadingSource(usingFile ? upload.file!.name : "Pasted notes");
    setPhase("loading");

    const form = new FormData();
    if (usingFile) {
      form.append("file", upload.file!);
    } else {
      form.append("text", upload.pastedText);
    }
    form.append("count", String(upload.count));
    form.append("difficulty", upload.difficulty);

    try {
      const response = await fetch("/api/quiz", {
        method: "POST",
        body: form,
        signal: controller.signal,
      });
      const payload = (await response.json().catch(() => null)) as
        | QuizApiResponse
        | QuizApiError
        | null;

      if (!response.ok) {
        const message =
          payload && "error" in payload
            ? payload.error
            : "We couldn't build that quiz. Please try again.";
        throw new Error(message);
      }

      if (!payload || !("quiz" in payload) || payload.quiz.questions.length === 0) {
        throw new Error("The quiz came back empty. Please try again.");
      }

      setQuiz(payload.quiz);
      setMeta(payload.meta);
      setAnswers(Array(payload.quiz.questions.length).fill(null));
      setAttempt(0);
      setPhase("quiz");
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === "AbortError") {
        setPhase("upload");
        return;
      }
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong. Please try again.",
      );
      setPhase("upload");
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  function handleCancel() {
    abortRef.current?.abort();
    abortRef.current = null;
    setPhase("upload");
  }

  const handleFinish = useCallback((completedAnswers: (number | null)[]) => {
    setAnswers(completedAnswers);
    setPhase("results");
  }, []);

  const handleRetake = useCallback(() => {
    setAnswers([]);
    setAttempt((currentAttempt) => currentAttempt + 1);
    setPhase("quiz");
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col">
      <SiteHeader phase={phase} onReset={resetAll} />

      <main className="relative flex-1">
        {phase === "upload" ? (
          <UploadScreen
            value={upload}
            onChange={updateUpload}
            error={error}
            onError={setError}
            onGenerate={handleGenerate}
          />
        ) : null}

        {phase === "loading" ? (
          <LoadingScreen
            source={loadingSource}
            count={upload.count}
            difficulty={upload.difficulty}
            onCancel={handleCancel}
          />
        ) : null}

        {phase === "quiz" && quiz ? (
          <QuizScreen
            key={attempt}
            quiz={quiz}
            source={meta?.source ?? "Your notes"}
            truncated={Boolean(meta?.truncated)}
            onFinish={handleFinish}
          />
        ) : null}

        {phase === "results" && quiz ? (
          <ResultsScreen
            quiz={quiz}
            answers={answers}
            meta={meta}
            onRetake={handleRetake}
            onNewQuiz={resetAll}
          />
        ) : null}
      </main>

      <SiteFooter />
    </div>
  );
}
