import type { Difficulty, QuestionCount } from "./constants";

export type QuizQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type Quiz = {
  title: string;
  questions: QuizQuestion[];
};

export type QuizMeta = {
  source: string;
  characters: number;
  truncated: boolean;
  model: string;
};

export type QuizApiResponse = {
  quiz: Quiz;
  meta: QuizMeta;
};

export type QuizApiError = {
  error: string;
  code: string;
};

export type UploadState = {
  mode: "file" | "paste";
  file: File | null;
  pastedText: string;
  count: QuestionCount;
  difficulty: Difficulty;
};

export type LockerMode = "learn" | "test";

export type LockerQuestion = {
  question: string;
  options: string[];
};

export type LockerCheckQuestion = {
  question: string;
  options: string[];
};

export type LockerPublicLesson = {
  title: string;
  teaching: string;
  keyPoints: string[];
  check: {
    questions: LockerCheckQuestion[];
  };
};

export type LockerPublicCourse = {
  title: string;
  lessons: LockerPublicLesson[];
};

export type LockerCourseQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type LockerCourseLesson = {
  title: string;
  teaching: string;
  keyPoints: string[];
  check: {
    questions: LockerCourseQuestion[];
  };
};

export type LockerCourse = {
  title: string;
  lessons: LockerCourseLesson[];
};

export type LockerCheckResult = {
  lessonIndex: number;
  questionIndex: number;
  selected: number;
  correct: boolean;
};

export type LockerPublicQuiz = {
  title: string;
  questions: LockerQuestion[];
};

export type LockerDeviceState = {
  mode: "simulated" | "live";
  locked: boolean;
  phonePresent?: boolean;
  unlockSeconds?: number;
  lastUnlockAt?: string | null;
  message?: string;
};

export type LockerAccountability = {
  name: string;
  email: string;
};

export type LockerQuitResponse = {
  device: LockerDeviceState;
  emailSent: boolean;
  emailMessage: string;
  name: string;
  email: string;
  mode: LockerMode;
  courseTitle: string;
  sourceTitle: string;
};

export type LockerSessionMeta = {
  mode: LockerMode;
  source: string;
  characters: number;
  truncated: boolean;
  model: string;
  count: number;
  difficulty: Difficulty;
  threshold: number;
  lessonCount?: number;
  checkCount?: number;
  device: LockerDeviceState;
  startedAt: string;
};

export type LockerSessionResponse = {
  token: string;
  mode: LockerMode;
  quiz?: LockerPublicQuiz;
  course?: LockerPublicCourse;
  meta: LockerSessionMeta;
};

export type LockerGradeResult = {
  selected: number | null;
  correct: boolean;
  correctIndex?: number;
  explanation?: string;
};

export type LockerTestGradeResponse = {
  mode: "test";
  quiz: LockerPublicQuiz;
  results: LockerGradeResult[];
  score: number;
  total: number;
  percent: number;
  threshold: number;
  passed: boolean;
  device: LockerDeviceState;
  model: string;
  source: string;
};

export type LockerLearnCheckResult = LockerCheckResult & {
  correctIndex: number;
  explanation: string;
};

export type LockerLearnGradeResponse = {
  mode: "learn";
  course: LockerPublicCourse;
  checks: LockerLearnCheckResult[];
  score: number;
  total: number;
  percent: number;
  threshold: number;
  passed: boolean;
  device: LockerDeviceState;
  model: string;
  source: string;
};

export type LockerGradeResponse = LockerTestGradeResponse | LockerLearnGradeResponse;

export type LockerLearnFeedback = {
  selected: number;
  correct: boolean;
  correctIndex: number;
  explanation: string;
};

export type LockerCheckResponse = {
  correct: boolean;
  correctIndex: number;
  explanation: string;
  selected: number;
  token: string;
  answered: number;
  total: number;
};
