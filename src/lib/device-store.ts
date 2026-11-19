import { randomUUID } from "node:crypto";
import { ApiError } from "./errors";

const KV_URL = (
  process.env.KV_REST_API_URL ??
  process.env.UPSTASH_REDIS_REST_URL ??
  ""
)
  .trim()
  .replace(/\/+$/, "");
const KV_TOKEN = (
  process.env.KV_REST_API_TOKEN ??
  process.env.UPSTASH_REDIS_REST_TOKEN ??
  ""
).trim();

export const DEVICE_ID = process.env.LOCKER_DEVICE_ID?.trim() || "locker-1";

// Commands are short-lived so a board that comes back online never executes a
// stale unlock after the app has already reported a failure. The board polls
// every few seconds; 8 seconds is enough for an online board to claim it.
const COMMAND_TTL_SECONDS = 8;
const STATUS_TTL_SECONDS = 120;
const ACK_TTL_SECONDS = 120;

export type DeviceCommandAction = "lock" | "unlock";

export type DeviceCommand = {
  id: string;
  action: DeviceCommandAction;
  sessionId?: string;
  score?: number;
  total?: number;
  unlockSeconds?: number;
  issuedAt: number;
};

export type StoredDeviceStatus = {
  locked: boolean;
  phonePresent: boolean | null;
  updatedAt: number;
};

export type DeviceAck = {
  commandId: string;
  ok: boolean;
  locked: boolean;
  phonePresent: boolean | null;
  message?: string;
  updatedAt: number;
};

export function isDevicePullEnabled(): boolean {
  return Boolean(KV_URL && KV_TOKEN);
}

function commandKey(deviceId = DEVICE_ID): string {
  return `learning-locker:${deviceId}:command`;
}

function statusKey(deviceId = DEVICE_ID): string {
  return `learning-locker:${deviceId}:status`;
}

function ackKey(deviceId = DEVICE_ID): string {
  return `learning-locker:${deviceId}:ack`;
}

async function kvRequest(path: string, init?: RequestInit): Promise<unknown> {
  if (!KV_URL || !KV_TOKEN) {
    throw new ApiError(
      "KV_NOT_CONFIGURED",
      "The device relay isn't configured. Add Upstash Redis to the project.",
      503,
    );
  }

  const response = await fetch(`${KV_URL}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new ApiError(
      "KV_ERROR",
      "The device relay is unavailable. Please try again.",
      502,
    );
  }

  const data = (await response.json().catch(() => null)) as
    | { result?: unknown }
    | null;
  return data?.result ?? null;
}

async function kvGet(key: string): Promise<string | null> {
  const result = await kvRequest(`/get/${encodeURIComponent(key)}`);
  return typeof result === "string" ? result : null;
}

async function kvSet(
  key: string,
  value: string,
  ttlSeconds: number,
): Promise<void> {
  await kvRequest(`/set/${encodeURIComponent(key)}?EX=${ttlSeconds}`, {
    method: "POST",
    body: value,
    headers: { "Content-Type": "text/plain" },
  });
}

async function kvDel(key: string): Promise<void> {
  await kvRequest(`/del/${encodeURIComponent(key)}`);
}

export async function queueDeviceCommand(
  input: Omit<DeviceCommand, "id" | "issuedAt">,
): Promise<DeviceCommand> {
  const command: DeviceCommand = {
    id: randomUUID(),
    issuedAt: Date.now(),
    ...input,
  };

  await kvSet(
    commandKey(),
    JSON.stringify(command),
    COMMAND_TTL_SECONDS,
  );
  return command;
}

export async function getDeviceCommand(
  deviceId = DEVICE_ID,
): Promise<DeviceCommand | null> {
  const raw = await kvGet(commandKey(deviceId));
  if (!raw) return null;

  try {
    return JSON.parse(raw) as DeviceCommand;
  } catch {
    return null;
  }
}

/**
 * Claim the pending command so only one poll executes it.
 */
export async function claimDeviceCommand(
  deviceId = DEVICE_ID,
): Promise<DeviceCommand | null> {
  const command = await getDeviceCommand(deviceId);
  if (!command) return null;

  await kvDel(commandKey(deviceId));
  return command;
}

export async function setStoredDeviceStatus(
  status: Omit<StoredDeviceStatus, "updatedAt">,
  deviceId = DEVICE_ID,
): Promise<StoredDeviceStatus> {
  const stored: StoredDeviceStatus = {
    ...status,
    updatedAt: Date.now(),
  };
  await kvSet(statusKey(deviceId), JSON.stringify(stored), STATUS_TTL_SECONDS);
  return stored;
}

export async function getStoredDeviceStatus(
  deviceId = DEVICE_ID,
): Promise<StoredDeviceStatus | null> {
  const raw = await kvGet(statusKey(deviceId));
  if (!raw) return null;

  try {
    return JSON.parse(raw) as StoredDeviceStatus;
  } catch {
    return null;
  }
}

export async function setDeviceAck(
  ack: Omit<DeviceAck, "updatedAt">,
  deviceId = DEVICE_ID,
): Promise<DeviceAck> {
  const stored: DeviceAck = {
    ...ack,
    updatedAt: Date.now(),
  };
  await kvSet(ackKey(deviceId), JSON.stringify(stored), ACK_TTL_SECONDS);
  return stored;
}

export async function getDeviceAck(
  deviceId = DEVICE_ID,
): Promise<DeviceAck | null> {
  const raw = await kvGet(ackKey(deviceId));
  if (!raw) return null;

  try {
    return JSON.parse(raw) as DeviceAck;
  } catch {
    return null;
  }
}

export async function waitForDeviceAck(
  commandId: string,
  timeoutMs = 9_000,
): Promise<DeviceAck | null> {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const ack = await getDeviceAck();
    if (ack?.commandId === commandId) {
      return ack;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  return null;
}
