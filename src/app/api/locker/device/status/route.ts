import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { getDeviceStatus } from "@/lib/locker-device";

export async function GET() {
  await connection();

  try {
    const status = await getDeviceStatus();
    return NextResponse.json(status, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiErrorResponse(error, "The box status is unavailable.");
  }
}
