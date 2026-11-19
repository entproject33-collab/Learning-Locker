import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { ApiError } from "@/lib/errors";
import {
  courseCheckCount,
  encryptLockerSession,
  getCheckQuestion,
  isCheckAnswered,
  readLockerSession,
} from "@/lib/locker-session";
import type { LockerCheckResponse } from "@/lib/types";

export const maxDuration = 10;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | {
          token?: unknown;
          lessonIndex?: unknown;
          questionIndex?: unknown;
          answer?: unknown;
        }
      | null;

    if (!body || typeof body.token !== "string") {
      throw new ApiError("BAD_REQUEST", "Send a locker session token.", 400);
    }

    const lessonIndex = body.lessonIndex;
    const questionIndex = body.questionIndex;
    const answer = body.answer;

    if (
      !Number.isInteger(lessonIndex) ||
      !Number.isInteger(questionIndex) ||
      !Number.isInteger(answer) ||
      (answer as number) < 0 ||
      (answer as number) > 3
    ) {
      throw new ApiError(
        "BAD_REQUEST",
        "Send a valid lesson, question, and answer.",
        400,
      );
    }

    const session = await readLockerSession(body.token);

    if (session.mode !== "learn") {
      throw new ApiError(
        "WRONG_MODE",
        "Lesson checks are only available in Learn mode.",
        400,
      );
    }

    const { question } = getCheckQuestion(
      session,
      lessonIndex as number,
      questionIndex as number,
    );

    if (isCheckAnswered(session, lessonIndex as number, questionIndex as number)) {
      throw new ApiError(
        "ALREADY_ANSWERED",
        "You've already answered this check.",
        409,
      );
    }

    const selected = answer as number;
    const correct = selected === question.correctIndex;
    const nextSession = {
      ...session,
      checkResults: [
        ...session.checkResults,
        {
          lessonIndex: lessonIndex as number,
          questionIndex: questionIndex as number,
          selected,
          correct,
        },
      ],
    };

    const token = await encryptLockerSession(nextSession);
    const total = courseCheckCount(session.course);

    const response: LockerCheckResponse = {
      correct,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      selected,
      token,
      answered: nextSession.checkResults.length,
      total,
    };

    return NextResponse.json(response, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      "We couldn't check that answer. Please try again.",
    );
  }
}
