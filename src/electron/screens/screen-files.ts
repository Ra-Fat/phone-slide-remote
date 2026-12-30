import fs from "node:fs";
import path from "node:path";

export function resolveScreenFile(rootDir: string, urlPath: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes("\0")) return null;

  const root = path.resolve(rootDir);
  let file = path.resolve(root, "." + path.posix.normalize("/" + decoded.replaceAll("\\", "/")));
  if (file !== root && !file.startsWith(root + path.sep)) return null;

  if (fs.statSync(file, { throwIfNoEntry: false })?.isDirectory()) {
    file = path.join(file, "index.html");
  }
  return fs.statSync(file, { throwIfNoEntry: false })?.isFile() ? file : null;
}
