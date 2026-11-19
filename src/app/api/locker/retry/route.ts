import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { ApiError } from "@/lib/errors";
import { generateCourse } from "@/lib/generate-course";
import { generateQuiz } from "@/lib/generate-quiz";
import { getDeviceMode } from "@/lib/locker-device";
import {
  buildLockerMeta,
  createLockerSession,
  readLockerSession,
  toPublicCourse,
  toPublicQuiz,
} from "@/lib/locker-session";
import type { LockerSessionResponse } from "@/lib/types";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { token?: unknown }
      | null;

    if (!body || typeof body.token !== "string") {
      throw new ApiError("BAD_REQUEST", "Send a locker session token.", 400);
    }

    const session = await readLockerSession(body.token);
    const device = {
      mode: getDeviceMode(),
      locked: true,
      message: "Box stays locked.",
    };

    if (session.mode === "test") {
      const { quiz, model } = await generateQuiz({
        text: session.sourceText,
        title: session.sourceTitle,
        count: session.count,
        difficulty: session.difficulty,
      });

      const { token, session: nextSession } = await createLockerSession({
        mode: "test",
        quiz,
        sourceTitle: session.sourceTitle,
        sourceText: session.sourceText,
        characters: session.characters,
        truncated: session.truncated,
        model,
        count: session.count,
        difficulty: session.difficulty,
        name: session.name,
        email: session.email,
      });

      const response: LockerSessionResponse = {
        token,
        mode: "test",
        quiz: toPublicQuiz(quiz),
        meta: buildLockerMeta(nextSession, device),
      };

      return NextResponse.json(response, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const { course, model } = await generateCourse({
      text: session.sourceText,
      title: session.sourceTitle,
      difficulty: session.difficulty,
    });

    const { token, session: nextSession } = await createLockerSession({
      mode: "learn",
      course,
      sourceTitle: session.sourceTitle,
      sourceText: session.sourceText,
      characters: session.characters,
      truncated: session.truncated,
      model,
      count: session.count,
      difficulty: session.difficulty,
      name: session.name,
      email: session.email,
    });

    const response: LockerSessionResponse = {
      token,
      mode: "learn",
      course: toPublicCourse(course),
      meta: buildLockerMeta(nextSession, device),
    };

    return NextResponse.json(response, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      "We couldn't build a new session. Please try again.",
    );
  }
}
