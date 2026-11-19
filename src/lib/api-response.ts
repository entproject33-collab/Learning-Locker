import { NextResponse } from "next/server";
import { ApiError } from "./errors";

export function apiErrorResponse(error: unknown, fallback: string): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  console.error(
    fallback,
    error instanceof Error ? error.message : "Unknown error",
  );
  return NextResponse.json(
    { error: fallback, code: "INTERNAL" },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}
