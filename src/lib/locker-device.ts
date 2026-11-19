import { LOCKER_UNLOCK_SECONDS } from "./constants";
import {
  getStoredDeviceStatus,
  isDevicePullEnabled,
  queueDeviceCommand,
  waitForDeviceAck,
} from "./device-store";
import { ApiError } from "./errors";
import type { LockerDeviceState } from "./types";

const DEVICE_URL = process.env.LOCKER_DEVICE_URL?.trim().replace(/\/+$/, "");
const DEVICE_SECRET = process.env.LOCKER_DEVICE_SECRET?.trim();
const DEVICE_TIMEOUT_MS = 5_000;
const DEVICE_ACK_TIMEOUT_MS = 10_000;

export function getDeviceMode(): "simulated" | "live" {
  return DEVICE_URL || isDevicePullEnabled() ? "live" : "simulated";
}

function requireDeviceSecret(): string {
  if (!DEVICE_SECRET) {
    throw new ApiError(
      "DEVICE_NOT_CONFIGURED",
      "The lock device is missing LOCKER_DEVICE_SECRET.",
      503,
    );
  }
  return DEVICE_SECRET;
}

async function deviceFetch(path: string, init: RequestInit): Promise<Response> {
  if (!DEVICE_URL) {
    throw new ApiError("DEVICE_NOT_CONFIGURED", "No lock device is configured.", 503);
  }

  return fetch(`${DEVICE_URL}${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(DEVICE_TIMEOUT_MS),
  });
}

async function readDeviceJson(response: Response): Promise<Record<string, unknown>> {
  return response.json().catch(() => ({}));
}

async function lockDirect(sessionId: string): Promise<LockerDeviceState> {
  const secret = requireDeviceSecret();

  try {
    const response = await deviceFetch("/lock", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sessionId }),
    });

    if (!response.ok) {
      if (response.status === 409) {
        throw new ApiError(
          "PHONE_MISSING",
          "The box doesn't detect a phone inside. Place the phone in the box and try again.",
          400,
        );
      }
      throw new Error(`Device returned ${response.status}`);
    }

    const data = await readDeviceJson(response);
    return {
      mode: "live",
      locked: true,
      phonePresent:
        typeof data.phonePresent === "boolean" ? data.phonePresent : undefined,
      message:
        typeof data.message === "string" ? data.message : "Box locked.",
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error(
      "Lock device failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    throw new ApiError(
      "DEVICE_ERROR",
      "The box didn't lock. Check the device connection and try again.",
      502,
    );
  }
}

async function lockViaRelay(sessionId: string): Promise<LockerDeviceState> {
  requireDeviceSecret();

  const command = await queueDeviceCommand({ action: "lock", sessionId });
  const ack = await waitForDeviceAck(command.id, DEVICE_ACK_TIMEOUT_MS);

  if (!ack) {
    throw new ApiError(
      "DEVICE_ERROR",
      "The box didn't respond. Check that it's powered and online, then try again.",
      502,
    );
  }

  if (!ack.ok) {
    if (ack.phonePresent === false) {
      throw new ApiError(
        "PHONE_MISSING",
        "The box doesn't detect a phone inside. Place the phone in the box and try again.",
        400,
      );
    }

    throw new ApiError(
      "DEVICE_ERROR",
      ack.message || "The box didn't lock. Check the device and try again.",
      502,
    );
  }

  return {
    mode: "live",
    locked: ack.locked,
    phonePresent: ack.phonePresent ?? undefined,
    message: ack.message || "Box locked.",
  };
}

export async function lockDevice(sessionId: string): Promise<LockerDeviceState> {
  if (DEVICE_URL) return lockDirect(sessionId);

  if (isDevicePullEnabled()) return lockViaRelay(sessionId);

  return {
    mode: "simulated",
    locked: true,
    message: "Simulated box locked.",
  };
}

async function unlockDirect(
  sessionId: string,
  score: number,
  total: number,
): Promise<LockerDeviceState> {
  if (!DEVICE_SECRET) {
    return {
      mode: "live",
      locked: true,
      message: "The box is missing LOCKER_DEVICE_SECRET, so it stayed locked.",
    };
  }

  try {
    const response = await deviceFetch("/unlock", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${DEVICE_SECRET}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sessionId,
        score,
        total,
        unlockSeconds: LOCKER_UNLOCK_SECONDS,
      }),
    });

    if (!response.ok) {
      throw new Error(`Device returned ${response.status}`);
    }

    const data = await readDeviceJson(response);
    return {
      mode: "live",
      locked: data.locked === true,
      unlockSeconds:
        typeof data.unlockSeconds === "number"
          ? data.unlockSeconds
          : LOCKER_UNLOCK_SECONDS,
      message:
        typeof data.message === "string"
          ? data.message
          : "Box unlocked. Open the lid.",
    };
  } catch (error) {
    console.error(
      "Unlock device failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return {
      mode: "live",
      locked: true,
      message:
        "The quiz passed, but the box didn't respond. Use the physical release or retry.",
    };
  }
}

async function unlockViaRelay(
  sessionId: string,
  score: number,
  total: number,
): Promise<LockerDeviceState> {
  if (!DEVICE_SECRET) {
    return {
      mode: "live",
      locked: true,
      message: "The box is missing LOCKER_DEVICE_SECRET, so it stayed locked.",
    };
  }

  try {
    const command = await queueDeviceCommand({
      action: "unlock",
      sessionId,
      score,
      total,
      unlockSeconds: LOCKER_UNLOCK_SECONDS,
    });
    const ack = await waitForDeviceAck(command.id, DEVICE_ACK_TIMEOUT_MS);

    if (!ack || !ack.ok) {
      return {
        mode: "live",
        locked: true,
        message:
          ack?.message ||
          "The quiz passed, but the box didn't respond. Use the physical release or retry.",
      };
    }

    return {
      mode: "live",
      locked: ack.locked,
      unlockSeconds: LOCKER_UNLOCK_SECONDS,
      phonePresent: ack.phonePresent ?? undefined,
      message: ack.message || "Box unlocked. Open the lid.",
    };
  } catch (error) {
    console.error(
      "Unlock relay failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return {
      mode: "live",
      locked: true,
      message:
        "The quiz passed, but the box didn't respond. Use the physical release or retry.",
    };
  }
}

export async function unlockDevice(
  sessionId: string,
  score: number,
  total: number,
): Promise<LockerDeviceState> {
  if (DEVICE_URL) return unlockDirect(sessionId, score, total);

  if (isDevicePullEnabled()) return unlockViaRelay(sessionId, score, total);

  return {
    mode: "simulated",
    locked: false,
    unlockSeconds: LOCKER_UNLOCK_SECONDS,
    message: "Simulated box unlocked.",
  };
}

async function statusDirect(): Promise<LockerDeviceState> {
  if (!DEVICE_SECRET) {
    return {
      mode: "live",
      locked: true,
      message: "The box is missing LOCKER_DEVICE_SECRET.",
    };
  }

  try {
    const response = await deviceFetch("/status", {
      method: "GET",
      headers: { Authorization: `Bearer ${DEVICE_SECRET}` },
    });

    if (!response.ok) {
      throw new Error(`Device returned ${response.status}`);
    }

    const data = await readDeviceJson(response);
    return {
      mode: "live",
      locked: data.locked !== false,
      phonePresent:
        typeof data.phonePresent === "boolean" ? data.phonePresent : undefined,
      lastUnlockAt:
        typeof data.lastUnlockAt === "string" ? data.lastUnlockAt : null,
      message:
        typeof data.message === "string" ? data.message : "Box status.",
    };
  } catch (error) {
    console.error(
      "Device status failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return {
      mode: "live",
      locked: true,
      message: "The box is unreachable.",
    };
  }
}

async function statusViaRelay(): Promise<LockerDeviceState> {
  if (!DEVICE_SECRET) {
    return {
      mode: "live",
      locked: true,
      message: "The box is missing LOCKER_DEVICE_SECRET.",
    };
  }

  try {
    const status = await getStoredDeviceStatus();

    if (!status) {
      return {
        mode: "live",
        locked: true,
        message: "The box hasn't checked in yet.",
      };
    }

    const ageSeconds = Math.max(
      0,
      Math.round((Date.now() - status.updatedAt) / 1000),
    );
    const stale = ageSeconds > 30;

    return {
      mode: "live",
      locked: status.locked,
      phonePresent: status.phonePresent ?? undefined,
      message: stale
        ? `Last check-in ${ageSeconds}s ago.`
        : status.locked
          ? "Locked"
          : "Unlocked",
    };
  } catch (error) {
    console.error(
      "Device relay status failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return {
      mode: "live",
      locked: true,
      message: "The box relay is unavailable.",
    };
  }
}

export async function getDeviceStatus(): Promise<LockerDeviceState> {
  if (DEVICE_URL) return statusDirect();

  if (isDevicePullEnabled()) return statusViaRelay();

  return {
    mode: "simulated",
    locked: false,
    message: "Simulated box.",
  };
}
