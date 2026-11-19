import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { requireDeviceAuth } from "@/lib/device-auth";
import {
  DEVICE_ID,
  claimDeviceCommand,
  setStoredDeviceStatus,
} from "@/lib/device-store";
import { ApiError } from "@/lib/errors";

type PollBody = {
  deviceId?: unknown;
  locked?: unknown;
  phonePresent?: unknown;
};

export async function POST(request: Request) {
  await connection();

  try {
    requireDeviceAuth(request);

    const body = (await request.json().catch(() => null)) as PollBody | null;

    if (!body || typeof body.locked !== "boolean") {
      throw new ApiError(
        "BAD_REQUEST",
        "Send the device's current lock state.",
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

    await setStoredDeviceStatus({
      locked: body.locked,
      phonePresent:
        typeof body.phonePresent === "boolean" ? body.phonePresent : null,
    });

    const command = await claimDeviceCommand();

    return NextResponse.json(
      {
        ok: true,
        deviceId: DEVICE_ID,
        command,
        serverTime: Date.now(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiErrorResponse(error, "The device relay is unavailable.");
  }
}
