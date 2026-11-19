"use client";

import { ArrowLeft, KeyRound, Lock } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { MIN_TEXT_CHARS } from "@/lib/constants";
import type {
  LockerAccountability,
  LockerCheckResponse,
  LockerDeviceState,
  LockerGradeResponse,
  LockerLearnFeedback,
  LockerMode,
  LockerPublicCourse,
  LockerPublicQuiz,
  LockerQuitResponse,
  LockerSessionMeta,
  LockerSessionResponse,
  UploadState,
} from "@/lib/types";
import { LockerBusy } from "./locker-busy";
import { LockerLearn } from "./locker-learn";
import { LockerLearnResults } from "./locker-learn-results";
import { LockerLocked } from "./locker-locked";
import { LockerQuit } from "./locker-quit";
import { LockerQuiz } from "./locker-quiz";
import { LockerResults } from "./locker-results";
import { LockerSetup } from "./locker-setup";

type Phase =
  | "setup"
  | "generating"
  | "locked"
  | "learning"
  | "quiz"
  | "grading"
  | "results"
  | "quit";

type LearnStage = "lesson" | "check";

type LearnProgress = {
  stage: LearnStage;
  lessonIndex: number;
  checkIndex: number;
  feedback: LockerLearnFeedback | null;
  answeredChecks: number;
};

type LockerClientSession = {
  token: string;
  mode: LockerMode;
  quiz?: LockerPublicQuiz;
  course?: LockerPublicCourse;
  meta: LockerSessionMeta;
};

type PersistedLockerState = {
  version: 2;
  token: string;
  mode: LockerMode;
  quiz?: LockerPublicQuiz;
  course?: LockerPublicCourse;
  meta: LockerSessionMeta;
  answers: (number | null)[];
  current: number;
  phase: "locked" | "learning" | "quiz" | "results";
  grade?: LockerGradeResponse;
  learnProgress?: LearnProgress;
};

const STORAGE_KEY = "learning-locker:locker-session";
const ACCOUNTABILITY_KEY = "learning-locker:accountability";
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;

const INITIAL_UPLOAD: UploadState = {
  mode: "file",
  file: null,
  pastedText: "",
  count: 10,
  difficulty: "medium",
};

const INITIAL_LEARN_PROGRESS: LearnProgress = {
  stage: "lesson",
  lessonIndex: 0,
  checkIndex: 0,
  feedback: null,
  answeredChecks: 0,
};

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as unknown;

  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : "Something went wrong. Please try again.";
    throw new Error(message);
  }

  return payload as T;
}

export function LockerApp() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [upload, setUpload] = useState<UploadState>(INITIAL_UPLOAD);
  const [lockerMode, setLockerMode] = useState<LockerMode>("learn");
  const [phoneInside, setPhoneInside] = useState(true);
  const [session, setSession] = useState<LockerClientSession | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const [learnProgress, setLearnProgress] =
    useState<LearnProgress>(INITIAL_LEARN_PROGRESS);
  const [checking, setChecking] = useState(false);
  const [grade, setGrade] = useState<LockerGradeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deviceStatus, setDeviceStatus] = useState<LockerDeviceState | null>(null);
  const [accountability, setAccountability] = useState<LockerAccountability>({
    name: "",
    email: "",
  });
  const [quitting, setQuitting] = useState(false);
  const [quitNotice, setQuitNotice] = useState<LockerQuitResponse | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const updateUpload = useCallback((patch: Partial<UploadState>) => {
    setUpload((previous) => ({ ...previous, ...patch }));
  }, []);

  const updateAccountability = useCallback(
    (patch: Partial<LockerAccountability>) => {
      setAccountability((previous) => ({ ...previous, ...patch }));
    },
    [],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(ACCOUNTABILITY_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<LockerAccountability>;
        setAccountability({
          name: typeof parsed.name === "string" ? parsed.name : "",
          email: typeof parsed.email === "string" ? parsed.email : "",
        });
      } catch {
        // Ignore malformed local data.
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        ACCOUNTABILITY_KEY,
        JSON.stringify(accountability),
      );
    } catch {
      // Ignore storage failures.
    }
  }, [accountability]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedLockerState>;

          if (parsed.version !== 2 || !parsed.token || !parsed.meta || !parsed.mode) {
            window.localStorage.removeItem(STORAGE_KEY);
            return;
          }

          if (parsed.mode === "learn" && !parsed.course) {
            window.localStorage.removeItem(STORAGE_KEY);
            return;
          }
          if (parsed.mode === "test" && !parsed.quiz) {
            window.localStorage.removeItem(STORAGE_KEY);
            return;
          }

          const startedAt = new Date(parsed.meta.startedAt).getTime();
          const fresh =
            Number.isFinite(startedAt) && Date.now() - startedAt < SESSION_TTL_MS;

          if (!fresh) {
            window.localStorage.removeItem(STORAGE_KEY);
            return;
          }

          const questionCount =
            parsed.mode === "test" ? parsed.quiz?.questions.length ?? 0 : 0;
          const restoredGrade =
            parsed.grade && parsed.grade.mode === parsed.mode ? parsed.grade : null;

          setSession({
            token: parsed.token,
            mode: parsed.mode,
            quiz: parsed.quiz,
            course: parsed.course,
            meta: parsed.meta,
          });
          setLockerMode(parsed.mode);
          setAnswers(
            Array.isArray(parsed.answers) && parsed.answers.length === questionCount
              ? parsed.answers
              : Array(questionCount).fill(null),
          );
          setCurrent(
            typeof parsed.current === "number"
              ? Math.min(
                  Math.max(0, parsed.current),
                  Math.max(0, questionCount - 1),
                )
              : 0,
          );
          setLearnProgress(parsed.learnProgress ?? INITIAL_LEARN_PROGRESS);
          setGrade(restoredGrade);
          setDeviceStatus(restoredGrade?.device ?? parsed.meta.device ?? null);
          setPhase(
            parsed.phase === "results" && restoredGrade
              ? "results"
              : parsed.phase === "learning" && parsed.mode === "learn"
                ? "learning"
                : parsed.phase === "quiz" && parsed.mode === "test"
                  ? "quiz"
                  : "locked",
          );
        }
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      } finally {
        setHydrated(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    if (!session) {
      window.localStorage.removeItem(STORAGE_KEY);
      return;
    }

    if (phase === "results" && grade?.passed) {
      window.localStorage.removeItem(STORAGE_KEY);
      return;
    }

    if (
      phase !== "locked" &&
      phase !== "learning" &&
      phase !== "quiz" &&
      !(phase === "results" && grade)
    ) {
      return;
    }

    const persistedPhase =
      phase === "learning"
        ? "learning"
        : phase === "quiz"
          ? "quiz"
          : phase === "results"
            ? "results"
            : "locked";

    const data: PersistedLockerState = {
      version: 2,
      token: session.token,
      mode: session.mode,
      quiz: session.quiz,
      course: session.course,
      meta: session.meta,
      answers,
      current,
      phase: persistedPhase,
      grade: grade ?? undefined,
      learnProgress,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [hydrated, session, answers, current, phase, grade, learnProgress]);

  useEffect(() => {
    let cancelled = false;

    async function loadDeviceStatus() {
      try {
        const response = await fetch("/api/locker/device/status", {
          cache: "no-store",
        });
        const data = (await response.json()) as LockerDeviceState;

        if (cancelled) return;

        setDeviceStatus((previous) => {
          // Keep the local simulator state, but keep live hardware fresh.
          if (data.mode === "live") return data;
          return previous ?? data;
        });
      } catch {
        // Keep the last known status.
      }
    }

    loadDeviceStatus();
    const interval = window.setInterval(loadDeviceStatus, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  function clearSessionState() {
    setSession(null);
    setAnswers([]);
    setCurrent(0);
    setLearnProgress(INITIAL_LEARN_PROGRESS);
    setChecking(false);
    setGrade(null);
    setError(null);
    setPhase("setup");
  }

  function handleNewSession() {
    const previousMode = session?.mode ?? lockerMode;
    clearSessionState();
    setLockerMode(previousMode);
    setUpload(INITIAL_UPLOAD);
    setPhoneInside(true);
    setQuitNotice(null);
    setQuitting(false);
    setDeviceStatus((previous) => ({
      mode: previous?.mode ?? "simulated",
      locked: false,
      message: "Box open. Close the lid to re-arm.",
    }));
  }

  function handleChangeMaterial() {
    clearSessionState();
    setUpload(INITIAL_UPLOAD);
    setPhoneInside(true);
  }

  function handleResetDemo() {
    clearSessionState();
    setUpload(INITIAL_UPLOAD);
    setPhoneInside(true);
    setDeviceStatus({
      mode: "simulated",
      locked: false,
      message: "Simulated box reset.",
    });
  }

  async function handleStart() {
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

    setError(null);
    setPhase("generating");

    const form = new FormData();
    if (usingFile) {
      form.append("file", upload.file!);
    } else {
      form.append("text", upload.pastedText);
    }
    form.append("count", String(upload.count));
    form.append("difficulty", upload.difficulty);
    form.append("mode", lockerMode);
    form.append("name", accountability.name.trim());
    form.append("email", accountability.email.trim());

    try {
      const response = await fetch("/api/locker/session", {
        method: "POST",
        body: form,
      });
      const data = await readJson<LockerSessionResponse>(response);

      setSession({
        token: data.token,
        mode: data.mode,
        quiz: data.quiz,
        course: data.course,
        meta: data.meta,
      });
      setLockerMode(data.mode);
      setGrade(null);
      setError(null);
      setLearnProgress(INITIAL_LEARN_PROGRESS);
      setDeviceStatus({
        ...data.meta.device,
        phonePresent:
          data.meta.device.phonePresent ??
          (data.meta.device.mode === "simulated" ? phoneInside : undefined),
      });

      if (data.mode === "test") {
        setAnswers(Array(data.quiz?.questions.length ?? 0).fill(null));
        setCurrent(0);
      } else {
        setAnswers([]);
        setCurrent(0);
      }

      setPhase("locked");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong. Please try again.",
      );
      setPhase("setup");
    }
  }

  function handleStartLearning() {
    setError(null);
    setPhase("learning");
  }

  function handleStartCheck() {
    setError(null);
    setLearnProgress((previous) => ({
      ...previous,
      stage: "check",
      feedback: null,
    }));
  }

  async function handleCheckAnswer(answer: number) {
    if (!session || session.mode !== "learn" || !session.course || checking) {
      return;
    }

    setError(null);
    setChecking(true);

    try {
      const response = await fetch("/api/locker/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: session.token,
          lessonIndex: learnProgress.lessonIndex,
          questionIndex: learnProgress.checkIndex,
          answer,
        }),
      });
      const data = await readJson<LockerCheckResponse>(response);

      setSession((previous) =>
        previous ? { ...previous, token: data.token } : previous,
      );
      setLearnProgress((previous) => ({
        ...previous,
        feedback: {
          selected: answer,
          correct: data.correct,
          correctIndex: data.correctIndex,
          explanation: data.explanation,
        },
        answeredChecks: data.answered,
      }));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setChecking(false);
    }
  }

  function handleNextCheck() {
    if (!session || session.mode !== "learn" || !session.course) return;

    setError(null);
    const { lessonIndex, checkIndex } = learnProgress;
    const lesson = session.course.lessons[lessonIndex];

    if (!lesson) return;

    if (checkIndex < lesson.check.questions.length - 1) {
      setLearnProgress((previous) => ({
        ...previous,
        stage: "check",
        checkIndex: previous.checkIndex + 1,
        feedback: null,
      }));
      return;
    }

    if (lessonIndex < session.course.lessons.length - 1) {
      setLearnProgress((previous) => ({
        ...previous,
        stage: "lesson",
        lessonIndex: previous.lessonIndex + 1,
        checkIndex: 0,
        feedback: null,
      }));
      return;
    }

    void handleCompleteLearn();
  }

  async function handleCompleteLearn() {
    if (!session || session.mode !== "learn") return;

    setError(null);
    setPhase("grading");

    try {
      const response = await fetch("/api/locker/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: session.token }),
      });
      const data = await readJson<LockerGradeResponse>(response);

      if (data.mode !== "learn") {
        throw new Error("Unexpected response from the locker.");
      }

      setGrade(data);
      setDeviceStatus({
        ...data.device,
        phonePresent:
          data.device.phonePresent ??
          (data.device.mode === "simulated" ? phoneInside : undefined),
      });
      setPhase("results");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong. Please try again.",
      );
      setPhase("learning");
    }
  }

  async function handleGrade() {
    if (!session || session.mode !== "test") return;

    setError(null);
    setPhase("grading");

    try {
      const response = await fetch("/api/locker/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: session.token, answers }),
      });
      const data = await readJson<LockerGradeResponse>(response);

      if (data.mode !== "test") {
        throw new Error("Unexpected response from the locker.");
      }

      setGrade(data);
      setDeviceStatus({
        ...data.device,
        phonePresent:
          data.device.phonePresent ??
          (data.device.mode === "simulated" ? phoneInside : undefined),
      });
      setPhase("results");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong. Please try again.",
      );
      setPhase("quiz");
    }
  }

  async function handleRetrySession() {
    if (!session) return;

    setError(null);
    setPhase("generating");

    try {
      const response = await fetch("/api/locker/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: session.token }),
      });
      const data = await readJson<LockerSessionResponse>(response);

      setSession({
        token: data.token,
        mode: data.mode,
        quiz: data.quiz,
        course: data.course,
        meta: data.meta,
      });
      setLockerMode(data.mode);
      setGrade(null);
      setLearnProgress(INITIAL_LEARN_PROGRESS);
      setDeviceStatus({
        ...data.meta.device,
        phonePresent:
          data.meta.device.phonePresent ??
          (data.meta.device.mode === "simulated" ? true : undefined),
      });

      if (data.mode === "learn") {
        setAnswers([]);
        setCurrent(0);
        setPhase("learning");
      } else {
        setAnswers(Array(data.quiz?.questions.length ?? 0).fill(null));
        setCurrent(0);
        setPhase("quiz");
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong. Please try again.",
      );
      setPhase("results");
    }
  }

  async function handleQuit() {
    if (!session || quitting) return;

    setError(null);
    setQuitting(true);

    try {
      const response = await fetch("/api/locker/quit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: session.token }),
      });
      const data = await readJson<LockerQuitResponse>(response);

      setDeviceStatus({
        ...data.device,
        phonePresent:
          data.device.phonePresent ??
          (data.device.mode === "simulated" ? true : undefined),
      });
      setQuitNotice(data);
      setPhase("quit");
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The box didn't open. Use the physical emergency release.",
      );
    } finally {
      setQuitting(false);
    }
  }

  function handleSelectAnswer(index: number) {
    setAnswers((previous) =>
      previous.map((answer, answerIndex) =>
        answerIndex === current ? index : answer,
      ),
    );
  }

  const deviceMode = deviceStatus?.mode ?? session?.meta.device.mode ?? "simulated";
  const generatingMode = session?.mode ?? lockerMode;
  const canQuit = Boolean(
    deviceStatus?.locked && deviceStatus?.phonePresent === true,
  );

  return (
    <div className="relative flex min-h-screen flex-col">
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-6 sm:px-8">
        <Link
          href="/"
          className="rounded-xl text-ink transition hover:opacity-75"
          aria-label="Learning Locker home"
        >
          <Logo />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold text-muted transition hover:text-ink"
          >
            <ArrowLeft className="size-3.5" />
            <span className="hidden sm:inline">Quiz generator</span>
          </Link>
          <span className="hidden items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-muted sm:inline-flex">
            <Lock className="size-3.5 text-cobalt" />
            Locker mode
          </span>
        </div>
      </header>

      <main className="relative flex-1">
        {phase === "setup" ? (
          <LockerSetup
            value={upload}
            onChange={updateUpload}
            mode={lockerMode}
            onModeChange={setLockerMode}
            phoneInside={phoneInside}
            onPhoneInsideChange={setPhoneInside}
            accountability={accountability}
            onAccountabilityChange={updateAccountability}
            deviceMode={deviceMode}
            deviceStatus={deviceStatus}
            error={error}
            onError={setError}
            onStart={handleStart}
            onResetDemo={handleResetDemo}
          />
        ) : null}

        {phase === "generating" ? (
          <LockerBusy
            mode="generating"
            variant={generatingMode === "learn" ? "course" : "quiz"}
          />
        ) : null}

        {phase === "locked" && session ? (
          <LockerLocked
            mode={session.mode}
            quiz={session.quiz}
            course={session.course}
            meta={session.meta}
            deviceStatus={deviceStatus}
            error={error}
            onStart={
              session.mode === "learn"
                ? handleStartLearning
                : () => {
                    setError(null);
                    setPhase("quiz");
                  }
            }
            onQuit={handleQuit}
            quitting={quitting}
            canQuit={canQuit}
            quitEmail={accountability.email}
            onResetDemo={handleResetDemo}
          />
        ) : null}

        {phase === "learning" && session?.mode === "learn" && session.course ? (
          <LockerLearn
            key={`${learnProgress.stage}-${learnProgress.lessonIndex}-${learnProgress.checkIndex}`}
            course={session.course}
            stage={learnProgress.stage}
            lessonIndex={learnProgress.lessonIndex}
            checkIndex={learnProgress.checkIndex}
            feedback={learnProgress.feedback}
            answeredChecks={learnProgress.answeredChecks}
            totalChecks={session.meta.checkCount ?? 0}
            checking={checking}
            error={error}
            onStartCheck={handleStartCheck}
            onAnswer={handleCheckAnswer}
            onNext={handleNextCheck}
            onQuit={handleQuit}
            quitting={quitting}
            canQuit={canQuit}
          />
        ) : null}

        {phase === "quiz" && session?.mode === "test" && session.quiz ? (
          <LockerQuiz
            quiz={session.quiz}
            answers={answers}
            current={current}
            threshold={session.meta.threshold}
            error={error}
            onSelect={handleSelectAnswer}
            onJump={(index) => {
              setError(null);
              setCurrent(index);
            }}
            onPrev={() => {
              setError(null);
              setCurrent((value) => Math.max(0, value - 1));
            }}
            onNext={() => {
              setError(null);
              setCurrent((value) =>
                Math.min(session.quiz!.questions.length - 1, value + 1),
              );
            }}
            onSubmit={handleGrade}
            onQuit={handleQuit}
            quitting={quitting}
            canQuit={canQuit}
          />
        ) : null}

        {phase === "grading" ? <LockerBusy mode="grading" /> : null}

        {phase === "results" && grade?.mode === "test" ? (
          <LockerResults
            grade={grade}
            deviceStatus={deviceStatus}
            error={error}
            onRetryQuiz={handleRetrySession}
            onChangeMaterial={handleChangeMaterial}
            onNewSession={handleNewSession}
            onRetryUnlock={handleGrade}
            onQuit={handleQuit}
            quitting={quitting}
            canQuit={canQuit}
          />
        ) : null}

        {phase === "results" && grade?.mode === "learn" ? (
          <LockerLearnResults
            grade={grade}
            deviceStatus={deviceStatus}
            error={error}
            onRetryCourse={handleRetrySession}
            onChangeMaterial={handleChangeMaterial}
            onNewSession={handleNewSession}
            onRetryUnlock={handleCompleteLearn}
            onQuit={handleQuit}
            quitting={quitting}
            canQuit={canQuit}
          />
        ) : null}

        {phase === "quit" && quitNotice ? (
          <LockerQuit notice={quitNotice} onNewSession={handleNewSession} />
        ) : null}
      </main>

      <footer className="relative z-10 mx-auto mt-16 flex w-full max-w-6xl flex-col gap-2 border-t border-line px-5 py-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="font-semibold">Learning Locker — locker mode.</p>
        <p className="flex items-center gap-1.5">
          <KeyRound className="size-3" />
          Physical emergency release required.
        </p>
        <p>Files are processed in memory and never stored.</p>
      </footer>
    </div>
  );
}
