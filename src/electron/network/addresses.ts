import type { NetworkInterfaceInfo } from "node:os";
import type { NetworkAddress } from "../../shared/pc-state.ts";

type Interfaces = NodeJS.Dict<NetworkInterfaceInfo[]>;

const VIRTUAL = /virtual|vmware|vbox|vethernet|hyper-v|wsl|docker|^br-|^veth|virbr|vpn|tailscale|zerotier|^tun|^tap|^wg/i;
const PRIVATE = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/;

export function listAddresses(interfaces: Interfaces): NetworkAddress[] {
  const score = ({ name, address }: NetworkAddress) =>
    (VIRTUAL.test(name) ? 0 : 2) + (PRIVATE.test(address) ? 1 : 0);

  return Object.entries(interfaces)
    .flatMap(([name, list]) => (list ?? []).map((info) => ({ name, ...info })))
    .filter((a) => a.family === "IPv4" && !a.internal && !a.address.startsWith("169.254."))
    .map(({ name, address }) => ({ name, address }))
    .sort((a, b) => score(b) - score(a));
}
