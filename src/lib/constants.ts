export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_TEXT_CHARS = 48_000;
export const MIN_TEXT_CHARS = 200;

export const LOCKER_PASS_PERCENT = 80;
export const LOCKER_UNLOCK_SECONDS = 8;

export const QUESTION_COUNTS = [5, 10, 15] as const;
export type QuestionCount = (typeof QUESTION_COUNTS)[number];

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const ACCEPTED_EXTENSIONS = ["pdf", "docx", "txt", "md", "markdown"] as const;
export const ACCEPT_STRING = ACCEPTED_EXTENSIONS.map((extension) => `.${extension}`).join(",");

export const DIFFICULTY_COPY: Record<Difficulty, string> = {
  easy: "Warm-up recall. Definitions, key facts, and the big picture.",
  medium: "Connect the ideas. Apply concepts and spot relationships.",
  hard: "Think like an examiner. Nuance, synthesis, and close reading.",
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
