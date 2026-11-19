import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { ApiError } from "@/lib/errors";
import { unlockDevice } from "@/lib/locker-device";
import { readLockerSession } from "@/lib/locker-session";
import { sendQuitEmail } from "@/lib/quit-email";
import type { LockerQuitResponse } from "@/lib/types";

export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { token?: unknown }
      | null;

    if (!body || typeof body.token !== "string") {
      throw new ApiError("BAD_REQUEST", "Send a locker session token.", 400);
    }

    const session = await readLockerSession(body.token);

    // Unlock first; the email should never prevent the phone from coming out.
    const device = await unlockDevice(session.sessionId, 0, 0);

    const name = session.name?.trim() || "The user";
    const email = session.email?.trim() || "";
    const courseTitle =
      session.mode === "test" ? session.quiz.title : session.course.title;

    const emailResult = await sendQuitEmail({
      to: email,
      name,
      mode: session.mode,
      courseTitle,
      sourceTitle: session.sourceTitle,
    });

    const response: LockerQuitResponse = {
      device,
      emailSent: emailResult.sent,
      emailMessage: emailResult.message,
      name,
      email,
      mode: session.mode,
      courseTitle,
      sourceTitle: session.sourceTitle,
    };

    return NextResponse.json(response, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      "We couldn't open the box. Use the physical emergency release.",
    );
  }
}
