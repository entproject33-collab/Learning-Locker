import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { requireDeviceAuth } from "@/lib/device-auth";
import {
  DEVICE_ID,
  setDeviceAck,
  setStoredDeviceStatus,
} from "@/lib/device-store";
import { ApiError } from "@/lib/errors";

type AckBody = {
  deviceId?: unknown;
  commandId?: unknown;
  ok?: unknown;
  locked?: unknown;
  phonePresent?: unknown;
  message?: unknown;
};

export async function POST(request: Request) {
  await connection();

  try {
    requireDeviceAuth(request);

    const body = (await request.json().catch(() => null)) as AckBody | null;

    if (
      !body ||
      typeof body.commandId !== "string" ||
      typeof body.ok !== "boolean" ||
      typeof body.locked !== "boolean"
    ) {
      throw new ApiError(
        "BAD_REQUEST",
        "Send the command result and current lock state.",
        400,
      );
    }

    if (typeof body.deviceId === "string" && body.deviceId !== DEVICE_ID) {
      throw new ApiError(
        "UNKNOWN_DEVICE",
        "This device is not registered with the relay.",
        403,
      );
    }

    const phonePresent =
      typeof body.phonePresent === "boolean" ? body.phonePresent : null;

    await Promise.all([
      setStoredDeviceStatus({ locked: body.locked, phonePresent }),
      setDeviceAck({
        commandId: body.commandId,
        ok: body.ok,
        locked: body.locked,
        phonePresent,
        message: typeof body.message === "string" ? body.message : undefined,
      }),
    ]);

    return NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiErrorResponse(error, "The device relay is unavailable.");
  }
}
