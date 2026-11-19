import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { generateQuiz } from "@/lib/generate-quiz";
import { readQuizForm } from "@/lib/quiz-request";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const { count, difficulty, source } = await readQuizForm(request);

    const { quiz, model } = await generateQuiz({
      text: source.text,
      title: source.title,
      count,
      difficulty,
    });

    return NextResponse.json(
      {
        quiz,
        meta: {
          source: source.title,
          characters: source.characters,
          truncated: source.truncated,
          model,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiErrorResponse(
      error,
      "Something went wrong while building your quiz. Please try again.",
    );
  }
}
