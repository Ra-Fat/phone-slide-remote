import os from "node:os";
import QRCode from "qrcode";
import type { PcState } from "../../shared/pc-state.ts";
import { listAddresses } from "./addresses.ts";

const CHECK_EVERY_MS = 3000;

export type NetworkWatcherOptions = {
  port: number;
  code: string;
  onChange: (connection: PcState["connection"]) => void;
};

export class NetworkWatcher {
  private readonly options: NetworkWatcherOptions;
  private chosenAddress: string | null = null;
  private shownNetwork = "";

  constructor(options: NetworkWatcherOptions) {
    this.options = options;
  }

  async start(): Promise<void> {
    await this.refresh();
    setInterval(() => void this.refresh(), CHECK_EVERY_MS);
  }

  chooseAddress(address: string): void {
    this.chosenAddress = address;
    void this.refresh();
  }

  private async refresh(): Promise<void> {
    const { port, code, onChange } = this.options;
    const addresses = listAddresses(os.networkInterfaces());
    const address = (addresses.find((a) => a.address === this.chosenAddress) ?? addresses[0])?.address;
    const network = JSON.stringify([address, addresses]);
    if (network === this.shownNetwork) return;
    this.shownNetwork = network;

    if (!address) return onChange({ status: "no-network" });
    const url = `http://${address}:${port}/remote/#${code}`;
    const qrImage = await QRCode.toDataURL(url, { margin: 2, width: 560 });
    if (network !== this.shownNetwork) return;
    onChange({ status: "ready", url, qrImage, address, addresses });
  }
}
