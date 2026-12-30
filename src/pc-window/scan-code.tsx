import type { PcState } from "../shared/pc-state.ts";
import { Help } from "./help.tsx";

export function ScanCode({ connection }: { connection: PcState["connection"] }) {
  switch (connection.status) {
    case "starting":
      return <p>Starting...</p>;
    case "no-network":
      return <p>This PC is not on a network. Connect to Wi-Fi or to your phone&apos;s hotspot. The code will appear here.</p>;
    case "error":
      return <p>The app could not start: {connection.message}</p>;
    case "ready":
      return (
        <section>
          <p>Scan this code with your phone camera. Your phone must be on the same Wi-Fi.</p>
          <img className="qr" src={connection.qrImage} alt="QR code that opens the remote" />
          <p className="status">Waiting for a phone</p>
          {connection.addresses.length > 1 && (
            <label>
              Network{" "}
              <select value={connection.address} onChange={(e) => window.pc?.chooseAddress(e.target.value)}>
                {connection.addresses.map(({ name, address }) => (
                  <option key={address} value={address}>{name} ({address})</option>
                ))}
              </select>
            </label>
          )}
          <Help port={new URL(connection.url).port} />
        </section>
      );
  }
}
