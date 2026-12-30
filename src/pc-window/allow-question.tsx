export function AllowQuestion({ name }: { name: string }) {
  return (
    <section role="alertdialog" aria-labelledby="question">
      <h2 id="question">Allow this phone to connect?</h2>
      <p>{name}</p>
      <p className="hint">It will be able to control this PC. Only allow your own phone.</p>
      <div className="row">
        <button className="secondary" onClick={() => window.pc?.deny()}>Deny</button>
        <button onClick={() => window.pc?.allow()}>Allow</button>
      </div>
    </section>
  );
}
