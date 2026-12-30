import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function createPairingCode(): string {
  return randomBytes(16).toString("base64url");
}

export function isCorrectCode(expected: string, received: string): boolean {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(expected), hash(received));
}
