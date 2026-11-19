import { timingSafeEqual } from "node:crypto";
import { ApiError } from "./errors";

/**
 * Authenticate a request from the ESP32. The device sends its secret as a
 * bearer token on every poll and acknowledgement.
 */
export function requireDeviceAuth(request: Request): void {
  const secret = process.env.LOCKER_DEVICE_SECRET?.trim();

  if (!secret) {
    throw new ApiError(
      "DEVICE_NOT_CONFIGURED",
      "The device relay is missing LOCKER_DEVICE_SECRET.",
      503,
    );
  }

  const expected = Buffer.from(`Bearer ${secret}`);
  const provided = Buffer.from(request.headers.get("authorization")?.trim() ?? "");

  if (
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    throw new ApiError("UNAUTHORIZED", "Invalid device credentials.", 401);
  }
}
