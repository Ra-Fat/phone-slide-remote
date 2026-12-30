import http from "node:http";
import type { AddressInfo } from "node:net";
import { WebSocketServer } from "ws";
import type { WebSocket } from "ws";
import type { Action } from "../../shared/actions.ts";
import { ALIVE_EVERY_MS, parsePhoneMessage } from "../../shared/messages.ts";
import type { PhoneStatus } from "../../shared/messages.ts";
import type { PhoneState } from "../../shared/pc-state.ts";
import { describePhone } from "./describe-phone.ts";
import { servePhonePage } from "./page-server.ts";
import { createPairingCode, isCorrectCode } from "./pairing.ts";
import { reject, sendStatus, startHeartbeat } from "./phone-socket.ts";

export type PhoneServerOptions = {
  screensDir: string;
  code: string;
  onPhoneChange: (phone: PhoneState) => void;
  onAction: (action: Action) => void;
  helloTimeoutMs?: number;
  heartbeatMs?: number;
};

type Phone = { socket: WebSocket; name: string; allowed: boolean };

export class PhoneServer {
  private readonly options: PhoneServerOptions;
  private readonly http: http.Server;
  private readonly sockets: WebSocketServer;
  private phone: Phone | null = null;
  private remembered: { name: string; resumeKey: string } | null = null;

  constructor(options: PhoneServerOptions) {
    this.options = options;
    this.http = http.createServer((request, response) => servePhonePage(options.screensDir, request, response));
    this.sockets = new WebSocketServer({ server: this.http, path: "/ws", maxPayload: 1024 });
    this.sockets.on("connection", (socket, request) =>
      this.handleSocket(socket, describePhone(request.headers["user-agent"])),
    );
    this.sockets.on("error", () => {});
  }

  start(port: number): Promise<number> {
    return new Promise((resolve, reject) => {
      this.http.once("error", reject);
      this.http.listen(port, "0.0.0.0", () => {
        this.http.off("error", reject);
        resolve((this.http.address() as AddressInfo).port);
      });
    });
  }

  stop(): void {
    for (const socket of this.sockets.clients) socket.terminate();
    this.sockets.close();
    this.http.close();
    this.http.closeAllConnections();
  }

  allow(): void {
    if (!this.phone || this.phone.allowed) return;
    this.remembered = { name: this.phone.name, resumeKey: createPairingCode() };
    this.connectPhone(this.phone.socket);
  }

  deny(): void {
    if (this.phone && !this.phone.allowed) this.dropPhone("denied");
  }

  disconnect(): void {
    this.remembered = null;
    if (this.phone?.allowed) this.dropPhone("disconnected");
    else this.reportPhone();
  }

  private connectPhone(socket: WebSocket): void {
    if (!this.remembered) return;
    const { name, resumeKey } = this.remembered;
    this.phone = { socket, name, allowed: true };
    sendStatus(socket, "connected", resumeKey);
    this.reportPhone();
  }

  private handleSocket(socket: WebSocket, name: string): void {
    const helloTimer = setTimeout(() => socket.terminate(), this.options.helloTimeoutMs ?? 5000);

    const stopHeartbeat = startHeartbeat(socket, this.options.heartbeatMs ?? ALIVE_EVERY_MS);

    socket.on("error", () => socket.terminate());
    socket.on("close", () => {
      clearTimeout(helloTimer);
      stopHeartbeat();
      if (this.phone?.socket === socket) {
        this.phone = null;
        this.reportPhone();
      }
    });

    let greeted = false;
    socket.on("message", (data, isBinary) => {
      const message = isBinary ? null : parsePhoneMessage(data.toString());
      if (!message) return;

      if (message.type === "action") {
        if (this.phone?.socket === socket && this.phone.allowed) this.options.onAction(message.action);
        return;
      }

      if (greeted) return;
      greeted = true;
      clearTimeout(helloTimer);

      if (!isCorrectCode(this.options.code, message.code)) return reject(socket, "wrong-code");

      const { remembered } = this;
      if (remembered && message.resumeKey && isCorrectCode(remembered.resumeKey, message.resumeKey)) {
        const old = this.phone;
        this.connectPhone(socket);
        if (old?.allowed) old.socket.terminate();
        else if (old) reject(old.socket, "busy");
        return;
      }
      if (this.phone) return reject(socket, "busy");
      this.phone = { socket, name, allowed: false };
      sendStatus(socket, "waiting");
      this.reportPhone();
    });
  }

  private dropPhone(status: PhoneStatus): void {
    if (!this.phone) return;
    const { socket } = this.phone;
    this.phone = null;
    reject(socket, status);
    this.reportPhone();
  }

  private reportPhone(): void {
    const { phone, remembered } = this;
    if (phone) {
      this.options.onPhoneChange({ status: phone.allowed ? "connected" : "waiting", name: phone.name });
    } else {
      this.options.onPhoneChange(remembered ? { status: "away", name: remembered.name } : { status: "none" });
    }
  }
}
