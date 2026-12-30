import { app, ipcMain } from "electron";
import type { BrowserWindow } from "electron";
import path from "node:path";
import type { PcState } from "../shared/pc-state.ts";
import { pressKeyFor } from "./keys/keys.ts";
import { NetworkWatcher } from "./network/network-watcher.ts";
import { createPairingCode } from "./phone/pairing.ts";
import { PhoneServer } from "./phone/phone-server.ts";
import { createWindow, registerAppAddress, serveScreens } from "./window/create-window.ts";

const SCREENS_DIR = path.join(__dirname, "..", "..", "out");
const PREFERRED_PORT = 4321;

let window: BrowserWindow | null = null;
let network: NetworkWatcher | null = null;
let state: PcState = { connection: { status: "starting" }, phone: { status: "none" } };

const code = createPairingCode();
const server = new PhoneServer({
  screensDir: SCREENS_DIR,
  code,
  onPhoneChange: (phone) => updateState({ phone }),
  onAction: pressKeyFor,
});

registerAppAddress();

function updateState(change: Partial<PcState>): void {
  state = { ...state, ...change };
  if (window && !window.isDestroyed()) window.webContents.send("pc:state", state);
}

async function startServer(): Promise<void> {
  try {
    const port = await server.start(PREFERRED_PORT).catch((error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") return server.start(0);
      throw error;
    });
    network = new NetworkWatcher({ port, code, onChange: (connection) => updateState({ connection }) });
    await network.start();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    updateState({ connection: { status: "error", message } });
  }
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  app.on("window-all-closed", () => app.quit());
  app.on("will-quit", () => server.stop());

  void app.whenReady().then(() => {
    serveScreens(SCREENS_DIR);
    ipcMain.handle("pc:get-state", () => state);
    ipcMain.on("pc:allow", () => server.allow());
    ipcMain.on("pc:deny", () => server.deny());
    ipcMain.on("pc:disconnect", () => server.disconnect());
    ipcMain.on("pc:choose-address", (_event, address: unknown) => network?.chooseAddress(String(address)));
    window = createWindow();
    void startServer();
  });
}
