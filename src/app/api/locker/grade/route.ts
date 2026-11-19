import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { ApiError } from "@/lib/errors";
import { getDeviceStatus, unlockDevice } from "@/lib/locker-device";
import {
  courseCheckCount,
  readLockerSession,
  toPublicCourse,
  toPublicQuiz,
} from "@/lib/locker-session";
import type {
  LockerGradeResult,
  LockerLearnCheckResult,
  LockerLearnGradeResponse,
  LockerTestGradeResponse,
} from "@/lib/types";

export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { token?: unknown; answers?: unknown }
      | null;

    if (!body || typeof body.token !== "string") {
      throw new ApiError("BAD_REQUEST", "Send a locker session token.", 400);
    }

    const session = await readLockerSession(body.token);

    if (session.mode === "test") {
      if (!Array.isArray(body.answers)) {
        throw new ApiError(
          "BAD_REQUEST",
          "Send an answer for every question.",
          400,
        );
      }

      const total = session.quiz.questions.length;

      if (body.answers.length !== total) {
        throw new ApiError(
          "BAD_ANSWERS",
          "Answer every question before submitting.",
          400,
        );
      }

      const answers = body.answers.map((answer) =>
        Number.isInteger(answer) && answer >= 0 && answer <= 3
          ? (answer as number)
          : null,
      );

      const score = session.quiz.questions.reduce((count, question, index) => {
        return answers[index] === question.correctIndex ? count + 1 : count;
      }, 0);
      const percent = Math.round((score / total) * 100);
      const passed = score >= session.threshold;

      const device = passed
        ? await unlockDevice(session.sessionId, score, total)
        : {
            ...(await getDeviceStatus()),
            locked: true,
            message: "Box stays locked.",
          };

      const results: LockerGradeResult[] = session.quiz.questions.map(
        (question, index) => {
          const selected = answers[index] ?? null;
          const correct = selected === question.correctIndex;

          return passed
            ? {
                selected,
                correct,
                correctIndex: question.correctIndex,
                explanation: question.explanation,
              }
            : { selected, correct };
        },
      );

      const response: LockerTestGradeResponse = {
        mode: "test",
        quiz: toPublicQuiz(session.quiz),
        results,
        score,
        total,
        percent,
        threshold: session.threshold,
        passed,
        device,
        model: session.model,
        source: session.sourceTitle,
      };

      return NextResponse.json(response, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const total = courseCheckCount(session.course);

    if (session.checkResults.length !== total) {
      throw new ApiError(
        "INCOMPLETE",
        "Finish every lesson check before unlocking the box.",
        400,
      );
    }

    const checks: LockerLearnCheckResult[] = session.checkResults.map((result) => {
      const question =
        session.course.lessons[result.lessonIndex]?.check.questions[
          result.questionIndex
        ];

      if (!question) {
        throw new ApiError(
          "INVALID_SESSION",
          "That lesson check is missing from this session.",
          400,
        );
      }

      return {
        ...result,
        correct: result.selected === question.correctIndex,
        correctIndex: question.correctIndex,
        explanation: question.explanation,
      };
    });

    const score = checks.reduce(
      (count, check) => (check.correct ? count + 1 : count),
      0,
    );
    const percent = Math.round((score / total) * 100);
    const passed = score >= session.threshold;

    const device = passed
      ? await unlockDevice(session.sessionId, score, total)
      : {
          ...(await getDeviceStatus()),
          locked: true,
          message: "Box stays locked.",
        };

    const response: LockerLearnGradeResponse = {
      mode: "learn",
      course: toPublicCourse(session.course),
      checks,
      score,
      total,
      percent,
      threshold: session.threshold,
      passed,
      device,
      model: session.model,
      source: session.sourceTitle,
    };

    return NextResponse.json(response, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      "We couldn't grade that session. Please try again.",
    );
  }
}
