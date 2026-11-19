import { z } from "zod";

export const QuizSchema = z.object({
  title: z.string().min(1).max(200),
  questions: z
    .array(
      z.object({
        question: z.string().min(1),
        options: z.array(z.string().min(1)).length(4),
        correctIndex: z.number().int().min(0).max(3),
        explanation: z.string().min(1),
      }),
    )
    .min(1)
    .max(20),
});

export type GeneratedQuiz = z.infer<typeof QuizSchema>;
