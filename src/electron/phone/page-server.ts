import fs from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import { resolveScreenFile } from "../screens/screen-files.ts";

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

export function servePhonePage(
  screensDir: string,
  request: IncomingMessage,
  response: ServerResponse,
): void {
  const urlPath = (request.url ?? "/").split("?")[0];
  const found = request.method === "GET" ? resolveScreenFile(screensDir, urlPath) : null;
  const folder = found && path.relative(screensDir, found).split(path.sep)[0];
  const file = folder === "remote" || folder === "_next" ? found : null;
  if (!file) {
    response.writeHead(404).end("Not found");
    return;
  }
  response.writeHead(200, {
    "content-type": CONTENT_TYPES[path.extname(file)] ?? "application/octet-stream",
    "cache-control": "no-cache",
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "no-referrer",
  });
  fs.createReadStream(file)
    .on("error", () => response.destroy())
    .pipe(response);
}
