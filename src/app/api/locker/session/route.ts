import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { generateCourse } from "@/lib/generate-course";
import { generateQuiz } from "@/lib/generate-quiz";
import { lockDevice } from "@/lib/locker-device";
import {
  buildLockerMeta,
  createLockerSession,
  toPublicCourse,
  toPublicQuiz,
} from "@/lib/locker-session";
import { parseLockerMode, readQuizForm } from "@/lib/quiz-request";
import type { LockerSessionResponse } from "@/lib/types";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const { form, count, difficulty, source } = await readQuizForm(request);
    const mode = parseLockerMode(form.get("mode"));
    const name = String(form.get("name") ?? "").trim().slice(0, 80);
    const email = String(form.get("email") ?? "").trim().slice(0, 200);

    if (mode === "test") {
      const { quiz, model } = await generateQuiz({
        text: source.text,
        title: source.title,
        count,
        difficulty,
      });

      const { token, session } = await createLockerSession({
        mode: "test",
        quiz,
        sourceTitle: source.title,
        sourceText: source.text,
        characters: source.characters,
        truncated: source.truncated,
        model,
        count,
        difficulty,
        name,
        email,
      });

      const device = await lockDevice(session.sessionId);
      const response: LockerSessionResponse = {
        token,
        mode: "test",
        quiz: toPublicQuiz(quiz),
        meta: buildLockerMeta(session, device),
      };

      return NextResponse.json(response, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const { course, model } = await generateCourse({
      text: source.text,
      title: source.title,
      difficulty,
    });

    const { token, session } = await createLockerSession({
      mode: "learn",
      course,
      sourceTitle: source.title,
      sourceText: source.text,
      characters: source.characters,
      truncated: source.truncated,
      model,
      count,
      difficulty,
      name,
      email,
    });

    const device = await lockDevice(session.sessionId);
    const response: LockerSessionResponse = {
      token,
      mode: "learn",
      course: toPublicCourse(course),
      meta: buildLockerMeta(session, device),
    };

    return NextResponse.json(response, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      "Something went wrong while locking the box. Please try again.",
    );
  }
}
