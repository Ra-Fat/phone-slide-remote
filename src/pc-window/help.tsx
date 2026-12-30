export function Help({ port }: { port: string }) {
  const windows = navigator.userAgent.includes("Windows");
  const linux = navigator.userAgent.includes("Linux");
  return (
    <details>
      <summary>Phone cannot connect?</summary>
      <ul>
        <li>Check that the phone uses the same Wi-Fi as this PC, not mobile data.</li>
        {windows && (
          <li>
            If Windows Firewall asks about this app, tick both private and public networks, then click Allow
            access. If you clicked Cancel before, search Windows for &quot;Allow an app through Windows
            Firewall&quot; and tick Phone as Remote.
          </li>
        )}
        {linux && <li>If this PC has a firewall, allow TCP port {port}.</li>}
        <li>
          School and office Wi-Fi often stops devices from reaching each other. Turn on your phone&apos;s
          hotspot, connect this PC to it, then scan the new code.
        </li>
        <li>If a Network list is shown above, try another choice in it.</li>
      </ul>
    </details>
  );
}
