import assert from "node:assert/strict";
import type { NetworkInterfaceInfo } from "node:os";
import test from "node:test";
import { listAddresses } from "../../src/electron/network/addresses.ts";

const ip = (address: string, internal = false) =>
  [{ address, internal, family: "IPv4" } as NetworkInterfaceInfo];

test("prefers real Wi-Fi over virtual adapters", () => {
  assert.deepEqual(
    listAddresses({ lo: ip("127.0.0.1", true), "vEthernet (WSL)": ip("172.20.0.1"), docker0: ip("172.17.0.1"), "Wi-Fi": ip("192.168.1.5") })[0],
    { name: "Wi-Fi", address: "192.168.1.5" },
  );
});

test("finds nothing without a usable network", () => {
  assert.deepEqual(listAddresses({ lo: ip("127.0.0.1", true), eth0: ip("169.254.3.4") }), []);
});
