import { isAction } from "./actions.ts";
import type { Action } from "./actions.ts";

export const PHONE_STATUSES = [
  "waiting",
  "connected",
  "denied",
  "wrong-code",
  "busy",
  "disconnected",
] as const;
export type PhoneStatus = (typeof PHONE_STATUSES)[number];

export const ALIVE_EVERY_MS = 2500;

export type PhoneMessage =
  | { type: "hello"; code: string; resumeKey?: string }
  | { type: "action"; action: Action };
export type PcMessage =
  | { type: "status"; status: PhoneStatus; resumeKey?: string }
  | { type: "alive" };

function parseObject(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function parsePhoneMessage(text: string): PhoneMessage | null {
  const message = parseObject(text);
  if (message?.type === "hello" && typeof message.code === "string") {
    const { code, resumeKey } = message;
    return typeof resumeKey === "string" ? { type: "hello", code, resumeKey } : { type: "hello", code };
  }
  if (message?.type === "action" && isAction(message.action)) {
    return { type: "action", action: message.action };
  }
  return null;
}

export function parsePcMessage(text: string): PcMessage | null {
  const message = parseObject(text);
  if (message?.type === "alive") return { type: "alive" };
  const status = PHONE_STATUSES.find((known) => known === message?.status);
  if (message?.type !== "status" || !status) return null;
  return typeof message.resumeKey === "string"
    ? { type: "status", status, resumeKey: message.resumeKey }
    : { type: "status", status };
}
