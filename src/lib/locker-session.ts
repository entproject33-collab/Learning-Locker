import { createHash, randomUUID } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import { z } from "zod";
import {
  LOCKER_PASS_PERCENT,
  type Difficulty,
  type QuestionCount,
} from "./constants";
import { CourseSchema } from "./course-schema";
import { ApiError } from "./errors";
import { QuizSchema } from "./quiz-schema";
import type {
  LockerCheckResult,
  LockerCourse,
  LockerDeviceState,
  LockerPublicCourse,
  LockerPublicQuiz,
  LockerSessionMeta,
  Quiz,
} from "./types";

const SESSION_TTL = "2h";
const DEV_SECRET = "learning-locker-local-dev-only";

const CheckResultSchema = z.object({
  lessonIndex: z.number().int().min(0),
  questionIndex: z.number().int().min(0),
  selected: z.number().int().min(0).max(3),
  correct: z.boolean(),
});

const BaseSessionSchema = z.object({
  sessionId: z.string(),
  sourceTitle: z.string(),
  sourceText: z.string(),
  characters: z.number(),
  truncated: z.boolean(),
  model: z.string(),
  count: z.union([z.literal(5), z.literal(10), z.literal(15)]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  threshold: z.number(),
  createdAt: z.number(),
  name: z.string().max(80).optional(),
  email: z.string().max(200).optional(),
  checkResults: z.array(CheckResultSchema).default([]),
});

const TestSessionSchema = BaseSessionSchema.extend({
  mode: z.literal("test"),
  quiz: QuizSchema,
});

const LearnSessionSchema = BaseSessionSchema.extend({
  mode: z.literal("learn"),
  course: CourseSchema,
});

const LockerSessionSchema = z.discriminatedUnion("mode", [
  TestSessionSchema,
  LearnSessionSchema,
]);

export type LockerTestSession = z.infer<typeof TestSessionSchema>;
export type LockerLearnSession = z.infer<typeof LearnSessionSchema>;
export type LockerSession = z.infer<typeof LockerSessionSchema>;

function getKey(): Uint8Array {
  const secret = process.env.LOCKER_SESSION_SECRET?.trim();

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new ApiError(
        "LOCKER_NOT_CONFIGURED",
        "Locker sessions aren't configured. Add LOCKER_SESSION_SECRET and redeploy.",
        503,
      );
    }
    return createHash("sha256").update(DEV_SECRET).digest();
  }

  return createHash("sha256").update(secret).digest();
}

export function lockerThreshold(questionCount: number): number {
  return Math.ceil(questionCount * (LOCKER_PASS_PERCENT / 100));
}

export function courseCheckCount(course: LockerCourse): number {
  return course.lessons.reduce(
    (total, lesson) => total + lesson.check.questions.length,
    0,
  );
}

export function sessionQuestionCount(session: LockerSession): number {
  return session.mode === "test"
    ? session.quiz.questions.length
    : courseCheckCount(session.course);
}

export async function encryptLockerSession(
  session: LockerSession,
): Promise<string> {
  return new EncryptJWT(session)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(SESSION_TTL)
    .setJti(session.sessionId)
    .encrypt(getKey());
}

type CreateLockerSessionBase = {
  sourceTitle: string;
  sourceText: string;
  characters: number;
  truncated: boolean;
  model: string;
  count: QuestionCount;
  difficulty: Difficulty;
  name?: string;
  email?: string;
};

type CreateLockerSessionInput =
  | (CreateLockerSessionBase & { mode: "test"; quiz: Quiz })
  | (CreateLockerSessionBase & { mode: "learn"; course: LockerCourse });

export async function createLockerSession(
  input: CreateLockerSessionInput,
): Promise<{ token: string; session: LockerSession }> {
  const base = {
    sessionId: randomUUID(),
    sourceTitle: input.sourceTitle,
    sourceText: input.sourceText,
    characters: input.characters,
    truncated: input.truncated,
    model: input.model,
    count: input.count,
    difficulty: input.difficulty,
    name: input.name?.trim().slice(0, 80) ?? "",
    email: input.email?.trim().slice(0, 200) ?? "",
    createdAt: Date.now(),
    checkResults: [] as LockerCheckResult[],
  };

  const session: LockerSession =
    input.mode === "test"
      ? {
          ...base,
          mode: "test",
          quiz: input.quiz,
          threshold: lockerThreshold(input.quiz.questions.length),
        }
      : {
          ...base,
          mode: "learn",
          course: input.course,
          threshold: lockerThreshold(courseCheckCount(input.course)),
        };

  const token = await encryptLockerSession(session);
  return { token, session };
}

export async function readLockerSession(token: string): Promise<LockerSession> {
  try {
    const { payload } = await jwtDecrypt(token, getKey());
    return LockerSessionSchema.parse(payload);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      "INVALID_SESSION",
      "That locker session is invalid or has expired. Start a new one.",
      400,
    );
  }
}

export function toPublicQuiz(quiz: Quiz): LockerPublicQuiz {
  return {
    title: quiz.title,
    questions: quiz.questions.map(({ question, options }) => ({ question, options })),
  };
}

export function toPublicCourse(course: LockerCourse): LockerPublicCourse {
  return {
    title: course.title,
    lessons: course.lessons.map((lesson) => ({
      title: lesson.title,
      teaching: lesson.teaching,
      keyPoints: lesson.keyPoints,
      check: {
        questions: lesson.check.questions.map(({ question, options }) => ({
          question,
          options,
        })),
      },
    })),
  };
}

export function buildLockerMeta(
  session: LockerSession,
  device: LockerDeviceState,
): LockerSessionMeta {
  const common = {
    mode: session.mode,
    source: session.sourceTitle,
    characters: session.characters,
    truncated: session.truncated,
    model: session.model,
    difficulty: session.difficulty,
    threshold: session.threshold,
    device,
    startedAt: new Date(session.createdAt).toISOString(),
  };

  if (session.mode === "test") {
    return {
      ...common,
      count: session.quiz.questions.length,
    };
  }

  const checkCount = courseCheckCount(session.course);

  return {
    ...common,
    count: checkCount,
    lessonCount: session.course.lessons.length,
    checkCount,
  };
}

export function isCheckAnswered(
  session: LockerLearnSession,
  lessonIndex: number,
  questionIndex: number,
): boolean {
  return session.checkResults.some(
    (result) =>
      result.lessonIndex === lessonIndex &&
      result.questionIndex === questionIndex,
  );
}

export function getCheckQuestion(
  session: LockerLearnSession,
  lessonIndex: number,
  questionIndex: number,
) {
  const lesson = session.course.lessons[lessonIndex];
  const question = lesson?.check.questions[questionIndex];

  if (!lesson || !question) {
    throw new ApiError("BAD_CHECK", "That lesson check doesn't exist.", 400);
  }

  return { lesson, question };
}
