import { z } from "zod";

export const CourseSchema = z.object({
  title: z.string().min(1).max(200),
  lessons: z
    .array(
      z.object({
        title: z.string().min(1),
        teaching: z.string().min(1),
        keyPoints: z.array(z.string().min(1)).min(1).max(8),
        check: z.object({
          questions: z
            .array(
              z.object({
                question: z.string().min(1),
                options: z.array(z.string().min(1)).length(4),
                correctIndex: z.number().int().min(0).max(3),
                explanation: z.string().min(1),
              }),
            )
            .length(2),
        }),
      }),
    )
    .min(3)
    .max(5),
});

export type GeneratedCourse = z.infer<typeof CourseSchema>;
