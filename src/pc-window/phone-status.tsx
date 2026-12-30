export function PhoneConnected({ name }: { name: string }) {
  return (
    <section>
      <p className="status good">Connected</p>
      <p>{name}</p>
      <p className="hint">Now open your slides in full screen and click on them once.</p>
      <button className="secondary" onClick={() => window.pc?.disconnect()}>Disconnect</button>
    </section>
  );
}

export function PhoneAway({ name }: { name: string }) {
  return (
    <section>
      <p className="status bad">Disconnected</p>
      <p>{name} lost its connection. It will reconnect by itself when it is back.</p>
      <button className="secondary" onClick={() => window.pc?.disconnect()}>Connect again with a code</button>
    </section>
  );
}
