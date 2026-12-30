"use client";

import { useEffect, useState } from "react";
import type { PcApi, PcState } from "../shared/pc-state.ts";
import { AllowQuestion } from "./allow-question.tsx";
import { PhoneAway, PhoneConnected } from "./phone-status.tsx";
import { ScanCode } from "./scan-code.tsx";

declare global {
  interface Window {
    pc?: PcApi;
  }
}

export function PcWindow() {
  const [state, setState] = useState<PcState | null>(null);

  useEffect(() => {
    const pc = window.pc;
    if (!pc) return;
    const stop = pc.onState(setState);
    void pc.getState().then(setState);
    return stop;
  }, []);

  return (
    <main className="screen">
      <h1>Phone as Remote</h1>
      {state && <Content state={state} />}
    </main>
  );
}

function Content({ state: { connection, phone } }: { state: PcState }) {
  switch (phone.status) {
    case "waiting":
      return <AllowQuestion name={phone.name} />;
    case "connected":
      return <PhoneConnected name={phone.name} />;
    case "away":
      return <PhoneAway name={phone.name} />;
    case "none":
      return <ScanCode connection={connection} />;
  }
}
