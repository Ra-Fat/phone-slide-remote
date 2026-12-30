import { BrowserWindow, net, protocol } from "electron";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { resolveScreenFile } from "../screens/screen-files.ts";

const APP_URL = "app://screens/";

export function registerAppAddress(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } },
  ]);
}

export function serveScreens(screensDir: string): void {
  protocol.handle("app", (request) => {
    const file = resolveScreenFile(screensDir, new URL(request.url).pathname);
    if (!file) return new Response("Not found", { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
}

export function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 480,
    height: 680,
    title: "Phone as Remote",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith(APP_URL)) event.preventDefault();
  });

  void window.loadURL(APP_URL);
  return window;
}
