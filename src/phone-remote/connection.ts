import type { Action } from "../shared/actions.ts";
import { ALIVE_EVERY_MS, parsePcMessage } from "../shared/messages.ts";
import type { PhoneMessage, PhoneStatus } from "../shared/messages.ts";
import { loadResumeKey, saveResumeKey } from "./resume-key.ts";

export type ConnectionStatus = PhoneStatus | "connecting" | "unreachable" | "reconnecting";

const RETRY_MS = 1000;
const OPEN_TIMEOUT_MS = 4000;
const SILENCE_MS = ALIVE_EVERY_MS * 3;
const FAILURES_BEFORE_HELP = 3;

export class Connection {
  private readonly onStatus: (status: ConnectionStatus) => void;
  private readonly code = location.hash.slice(1);
  private resumeKey = loadResumeKey(this.code);
  private socket: WebSocket | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private lastHeard = 0;
  private failures = 0;
  private stopped = false;

  constructor(onStatus: (status: ConnectionStatus) => void) {
    this.onStatus = onStatus;
    document.addEventListener("visibilitychange", this.wake);
    window.addEventListener("online", this.wake);
    window.addEventListener("pageshow", this.wake);
    this.open();
  }

  send(action: Action): void {
    this.sendMessage({ type: "action", action });
  }

  stop(): void {
    this.stopped = true;
    clearTimeout(this.timer);
    document.removeEventListener("visibilitychange", this.wake);
    window.removeEventListener("online", this.wake);
    window.removeEventListener("pageshow", this.wake);
    this.dropSocket();
  }

  private readonly wake = () => {
    if (this.stopped || document.visibilityState !== "visible") return;
    const connecting = this.socket?.readyState === WebSocket.CONNECTING;
    const fresh = Date.now() - this.lastHeard < ALIVE_EVERY_MS * 1.5;
    if (!connecting && !(this.socket?.readyState === WebSocket.OPEN && fresh)) this.open();
  };

  private open(): void {
    this.dropSocket();
    const socket = new WebSocket(`ws://${location.host}/ws`);
    this.socket = socket;
    this.waitThen(OPEN_TIMEOUT_MS, () => this.lost());

    socket.onopen = () => {
      this.lastHeard = Date.now();
      this.sendMessage({ type: "hello", code: this.code, ...(this.resumeKey && { resumeKey: this.resumeKey }) });
      this.waitThen(SILENCE_MS, () => this.lost());
    };
    socket.onclose = () => this.lost();
    socket.onmessage = (event) => {
      const message = parsePcMessage(String(event.data));
      if (!message) return;
      this.lastHeard = Date.now();
      this.failures = 0;
      this.waitThen(SILENCE_MS, () => this.lost());
      if (message.type === "status") this.handleStatus(message.status, message.resumeKey);
    };
  }

  private handleStatus(status: PhoneStatus, resumeKey?: string): void {
    if (status === "connected" && resumeKey) {
      this.resumeKey = resumeKey;
      saveResumeKey(this.code, resumeKey);
    } else if (status !== "waiting" && status !== "connected") {
      if (status !== "busy") {
        this.resumeKey = null;
        saveResumeKey(this.code, null);
      }
      this.stop();
    }
    this.onStatus(status);
  }

  private lost(): void {
    this.dropSocket();
    this.failures += 1;
    if (this.resumeKey) this.onStatus("reconnecting");
    else this.onStatus(this.failures >= FAILURES_BEFORE_HELP ? "unreachable" : "connecting");
    this.waitThen(RETRY_MS, () => this.open());
  }

  private waitThen(ms: number, action: () => void): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(action, ms);
  }

  private dropSocket(): void {
    const socket = this.socket;
    this.socket = null;
    if (!socket) return;
    socket.onopen = socket.onclose = socket.onmessage = null;
    socket.close();
  }

  private sendMessage(message: PhoneMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }
}
