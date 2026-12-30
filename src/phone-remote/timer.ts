import { readTabStorage, writeTabStorage } from "./tab-storage.ts";

const STORAGE_KEY = "timer";

export type Timer = { savedMs: number; startedAt: number | null };

export const newTimer: Timer = { savedMs: 0, startedAt: null };

export function elapsedMs(timer: Timer, now: number): number {
  return timer.savedMs + (timer.startedAt === null ? 0 : Math.max(0, now - timer.startedAt));
}

export function toggleTimer(timer: Timer, now: number): Timer {
  return timer.startedAt === null
    ? { ...timer, startedAt: now }
    : { savedMs: elapsedMs(timer, now), startedAt: null };
}

export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const two = (n: number) => String(n).padStart(2, "0");
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  return `${hours ? `${hours}:` : ""}${two(minutes)}:${two(total % 60)}`;
}

export function saveTimer(timer: Timer): void {
  writeTabStorage(STORAGE_KEY, timer);
}

export function loadTimer(): Timer {
  const saved = readTabStorage(STORAGE_KEY);
  const valid = Number.isFinite(saved?.savedMs) && (saved.startedAt === null || Number.isFinite(saved.startedAt));
  return valid ? { savedMs: saved.savedMs, startedAt: saved.startedAt } : newTimer;
}
