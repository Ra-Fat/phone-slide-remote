import { WebSocket } from "ws";
import type { PcMessage, PhoneStatus } from "../../shared/messages.ts";

export function sendStatus(socket: WebSocket, status: PhoneStatus, resumeKey?: string): void {
  sendMessage(socket, { type: "status", status, resumeKey });
}

function sendMessage(socket: WebSocket, message: PcMessage): void {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

export function reject(socket: WebSocket, status: PhoneStatus): void {
  sendStatus(socket, status);
  socket.close();
}

export function startHeartbeat(socket: WebSocket, everyMs: number): () => void {
  let answered = true;
  socket.on("pong", () => (answered = true));
  const timer = setInterval(() => {
    if (!answered) return socket.terminate();
    answered = false;
    socket.ping();
    sendMessage(socket, { type: "alive" });
  }, everyMs);
  return () => clearInterval(timer);
}
