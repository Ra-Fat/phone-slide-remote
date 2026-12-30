import type { ConnectionStatus } from "./connection.ts";

type MessageStatus = Exclude<ConnectionStatus, "connected" | "reconnecting">;

const TEXT: Record<MessageStatus, { title: string; help: string }> = {
  connecting: { title: "Connecting...", help: "" },
  unreachable: {
    title: "Cannot reach the PC",
    help: "Check that the app is open on the PC and that both devices use the same Wi-Fi. School Wi-Fi often blocks this. If so, turn on your phone's hotspot, connect the PC to it, and scan the new code.",
  },
  waiting: { title: "Almost there", help: "Click Allow on your PC." },
  denied: { title: "Not allowed", help: "The PC did not allow this phone. Scan the code to ask again." },
  "wrong-code": { title: "Code not accepted", help: "This code is old or wrong. Scan the code on your PC again." },
  busy: { title: "Another phone is in use", help: "Disconnect it on the PC, then scan the code again." },
  disconnected: { title: "Disconnected", help: "Scan the code on your PC to connect again." },
};

export function StatusMessage({ status }: { status: MessageStatus }) {
  return (
    <main className="screen" aria-live="polite">
      <h1>{TEXT[status].title}</h1>
      <p>{TEXT[status].help}</p>
    </main>
  );
}
