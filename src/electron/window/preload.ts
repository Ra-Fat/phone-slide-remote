import { contextBridge, ipcRenderer } from "electron";
import type { IpcRendererEvent } from "electron";
import type { PcApi, PcState } from "../../shared/pc-state.ts";

const api: PcApi = {
  getState: () => ipcRenderer.invoke("pc:get-state"),
  onState: (listener) => {
    const handler = (_event: IpcRendererEvent, state: PcState) => listener(state);
    ipcRenderer.on("pc:state", handler);
    return () => ipcRenderer.off("pc:state", handler);
  },
  allow: () => ipcRenderer.send("pc:allow"),
  deny: () => ipcRenderer.send("pc:deny"),
  disconnect: () => ipcRenderer.send("pc:disconnect"),
  chooseAddress: (address) => ipcRenderer.send("pc:choose-address", address),
};

contextBridge.exposeInMainWorld("pc", api);
