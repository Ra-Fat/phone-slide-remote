import { readTabStorage, writeTabStorage } from "./tab-storage.ts";

const STORAGE_KEY = "resume";

export function loadResumeKey(code: string): string | null {
  const saved = readTabStorage(STORAGE_KEY);
  return saved?.code === code && typeof saved.key === "string" ? saved.key : null;
}

export function saveResumeKey(code: string, key: string | null): void {
  writeTabStorage(STORAGE_KEY, key === null ? null : { code, key });
}
