import {
  ApiError as GeminiApiError,
  GoogleGenAI,
  ThinkingLevel,
} from "@google/genai";
import { ApiError } from "./errors";

const MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite";
const SUPPORTS_THINKING_LEVEL = /^gemini-(3|4)/i.test(MODEL);

export function getGeminiModel(): string {
  return MODEL;
}

export async function generateGeminiJson(input: {
  systemPrompt: string;
  userPrompt: string;
  responseJsonSchema: unknown;
  maxOutputTokens?: number;
}): Promise<unknown> {
  const apiKey =
    process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();

  if (!apiKey) {
    throw new ApiError(
      "MISSING_API_KEY",
      "The quiz engine isn't configured yet. Add a GEMINI_API_KEY environment variable and try again.",
      503,
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 50_000,
      retryOptions: {
        attempts: 2,
        initialDelay: 0.5,
        maxDelay: 2,
        httpStatusCodes: [503],
      },
    },
  });

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: input.userPrompt,
      config: {
        systemInstruction: input.systemPrompt,
        responseMimeType: "application/json",
        responseJsonSchema: input.responseJsonSchema,
        maxOutputTokens: input.maxOutputTokens ?? 16_384,
        ...(SUPPORTS_THINKING_LEVEL
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
      },
    });

    const text = response.text?.trim();
    if (!text) {
      throw new ApiError(
        "EMPTY_RESPONSE",
        "The quiz engine returned an empty response. Please try again.",
        502,
      );
    }

    try {
      return JSON.parse(
        text
          .replace(/^```(?:json)?\s*/i, "")
          .replace(/\s*```$/i, ""),
      );
    } catch {
      throw new ApiError(
        "INVALID_RESPONSE",
        "The quiz engine returned an unexpected response. Please try again.",
        502,
      );
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;

    if (error instanceof GeminiApiError) {
      const message = error.message.toLowerCase();
      console.error("Gemini request failed:", error.status, error.message);

      if (
        error.status === 401 ||
        error.status === 403 ||
        (error.status === 400 && message.includes("api key"))
      ) {
        throw new ApiError(
          "INVALID_API_KEY",
          "The Gemini API key was rejected. Check GEMINI_API_KEY and try again.",
          502,
        );
      }
      if (error.status === 429) {
        const quotaExceeded =
          message.includes("quota") ||
          message.includes("free_tier") ||
          message.includes("resource_exhausted");

        if (quotaExceeded) {
          throw new ApiError(
            "QUOTA_EXCEEDED",
            "The Gemini API quota is exhausted for this key. Check your plan and billing details, or try again after the quota resets.",
            429,
          );
        }

        throw new ApiError(
          "RATE_LIMITED",
          "The quiz engine is busy right now. Wait a moment and try again.",
          429,
        );
      }
      if (error.status === 503 || error.status === 500) {
        throw new ApiError(
          "UNAVAILABLE",
          "The quiz engine is busy right now. Please try again in a moment.",
          503,
        );
      }
      if (error.status === 504) {
        throw new ApiError(
          "TIMEOUT",
          "That took longer than expected. Try again, or choose fewer questions.",
          504,
        );
      }
      if (error.status === 400 || error.status === 404) {
        throw new ApiError(
          "MODEL_ERROR",
          `The configured Gemini model (${MODEL}) couldn't handle this request. Check GEMINI_MODEL and try again.`,
          502,
        );
      }
    }

    console.error(
      "Gemini request failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    throw new ApiError(
      "GENERATION_FAILED",
      "The quiz engine couldn't finish this one. Please try again.",
      502,
    );
  }
}
