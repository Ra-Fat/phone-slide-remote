"use client";

import { useEffect, useRef, useState } from "react";
import { Connection } from "./connection.ts";
import type { ConnectionStatus } from "./connection.ts";
import { SlideRemote } from "./slide-remote.tsx";
import { StatusMessage } from "./status-message.tsx";
import { loadTimer, newTimer, saveTimer } from "./timer.ts";
import type { Timer } from "./timer.ts";

export function PhoneRemote() {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [timer, setTimer] = useState(newTimer);
  const connection = useRef<Connection | null>(null);

  useEffect(() => {
    setTimer(loadTimer());
    connection.current = new Connection(setStatus);
    const reload = () => location.reload();
    window.addEventListener("hashchange", reload);
    return () => {
      window.removeEventListener("hashchange", reload);
      connection.current?.stop();
    };
  }, []);

  function changeTimer(next: Timer) {
    setTimer(next);
    saveTimer(next);
  }

  if (status === "connected" || status === "reconnecting") {
    return (
      <SlideRemote
        connected={status === "connected"}
        timer={timer}
        onTimer={changeTimer}
        onAction={(action) => connection.current?.send(action)}
      />
    );
  }
  return <StatusMessage status={status} />;
}
