export type PhoneState =
  | { status: "none" }
  | { status: "waiting" | "connected" | "away"; name: string };

export type NetworkAddress = { name: string; address: string };

export type PcState = {
  connection:
    | { status: "starting" }
    | { status: "no-network" }
    | { status: "error"; message: string }
    | { status: "ready"; url: string; qrImage: string; address: string; addresses: NetworkAddress[] };
  phone: PhoneState;
};

export type PcApi = {
  getState(): Promise<PcState>;
  onState(listener: (state: PcState) => void): () => void;
  allow(): void;
  deny(): void;
  disconnect(): void;
  chooseAddress(address: string): void;
};
