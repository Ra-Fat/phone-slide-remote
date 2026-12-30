"use client";

import { useEffect, useState } from "react";
import type { Action } from "../shared/actions.ts";
import { elapsedMs, formatTime, newTimer, toggleTimer } from "./timer.ts";
import type { Timer } from "./timer.ts";

type Props = {
  connected: boolean;
  timer: Timer;
  onTimer: (timer: Timer) => void;
  onAction: (action: Action) => void;
};

export function SlideRemote({ connected, timer, onTimer, onAction }: Props) {
  const running = timer.startedAt !== null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setNow(Date.now());
    if (!running) return;
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tick);
  }, [running]);

  return (
    <main className="remote">
      <header>
        <span className={`status ${connected ? "good" : "bad"}`} role="status">
          {connected ? "Connected" : "Disconnected. Reconnecting..."}
        </span>
        <span className="time" role="timer">{formatTime(elapsedMs(timer, now))}</span>
      </header>
      <div className="row">
        <button className="secondary" onClick={() => onTimer(toggleTimer(timer, Date.now()))}>
          {running ? "Pause timer" : "Start timer"}
        </button>
        <button className="secondary" onClick={() => onTimer(newTimer)}>Reset</button>
      </div>
      <button className="next" disabled={!connected} onClick={() => onAction("slide.next")}>Next</button>
      <div className="pair">
        <button className="secondary" disabled={!connected} onClick={() => onAction("slide.back")}>Back</button>
        <button className="secondary" disabled={!connected} onClick={() => onAction("slide.black")}>Black</button>
      </div>
    </main>
  );
}
