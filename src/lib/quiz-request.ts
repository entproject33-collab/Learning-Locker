import {
  DIFFICULTIES,
  QUESTION_COUNTS,
  type Difficulty,
  type QuestionCount,
} from "./constants";
import { ApiError } from "./errors";
import {
  extractFromFile,
  extractFromPastedText,
  type ExtractedSource,
} from "./extract-text";
import type { LockerMode } from "./types";

export type QuizForm = {
  form: FormData;
  count: QuestionCount;
  difficulty: Difficulty;
  source: ExtractedSource;
};

export function parseQuestionCount(value: FormDataEntryValue | null): QuestionCount {
  const count = Number(value);
  return (QUESTION_COUNTS as readonly number[]).includes(count)
    ? (count as QuestionCount)
    : 10;
}

export function parseDifficulty(value: FormDataEntryValue | null): Difficulty {
  return (DIFFICULTIES as readonly string[]).includes(String(value))
    ? (String(value) as Difficulty)
    : "medium";
}

export function parseLockerMode(value: FormDataEntryValue | null): LockerMode {
  return value === "learn" ? "learn" : "test";
}

export async function readQuizForm(request: Request): Promise<QuizForm> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("multipart/form-data")) {
      throw new ApiError("NO_CONTENT", "Add a file or paste some notes first.", 400);
    }
    throw new ApiError(
      "BAD_REQUEST",
      "We couldn't read that upload. Keep the file under 4 MB and try again.",
      400,
    );
  }

  const count = parseQuestionCount(form.get("count"));
  const difficulty = parseDifficulty(form.get("difficulty"));
  const file = form.get("file");
  const pastedText = form.get("text");

  let source: ExtractedSource;
  if (file instanceof File && file.size > 0) {
    source = await extractFromFile(file);
  } else if (typeof pastedText === "string" && pastedText.trim().length > 0) {
    const requestedTitle = form.get("title");
    const title =
      typeof requestedTitle === "string" && requestedTitle.trim().length > 0
        ? requestedTitle.trim()
        : "Pasted notes";
    source = extractFromPastedText(pastedText, title);
  } else {
    throw new ApiError("NO_CONTENT", "Add a file or paste some notes first.", 400);
  }

  return { form, count, difficulty, source };
}
