import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import type { TestContext } from "node:test";
import { WebSocket } from "ws";
import { PhoneServer } from "../../src/electron/phone/phone-server.ts";
import type { PhoneState } from "../../src/shared/pc-state.ts";

const CODE = "correct-code";

async function setUp(t: TestContext, options = {}) {
  const screensDir = fs.mkdtempSync(path.join(os.tmpdir(), "remote-test-"));
  fs.mkdirSync(path.join(screensDir, "remote"));
  fs.writeFileSync(path.join(screensDir, "remote", "index.html"), "phone page");
  fs.writeFileSync(path.join(screensDir, "index.html"), "pc page");
  const states: PhoneState["status"][] = [];
  const actions: string[] = [];
  const server = new PhoneServer({ screensDir, code: CODE, onPhoneChange: (p) => states.push(p.status), onAction: (a) => actions.push(a), ...options });
  const port = await server.start(0);
  t.after(() => {
    server.stop();
    fs.rmSync(screensDir, { recursive: true });
  });
  return { server, port, states, actions };
}

function connect(port: number, hello?: string, options = {}) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/ws`, options);
  let resumeKey = "";
  const received: string[] = [];
  const waiters: (() => void)[] = [];
  const wake = () => waiters.splice(0).forEach((w) => w());
  socket.on("message", (data) => {
    const message = JSON.parse(data.toString());
    if (message.type !== "status") return;
    resumeKey = message.resumeKey ?? resumeKey;
    received.push(message.status);
    wake();
  });
  socket.on("open", () => hello !== undefined && socket.send(hello));
  const closed = new Promise<void>((resolve) => socket.on("close", () => resolve()));
  const next = async () => {
    while (!received.length) await new Promise<void>((resolve) => waiters.push(resolve));
    return received.shift();
  };
  return { socket, next, closed, resumeKey: () => resumeKey };
}

const hello = (code: string, resumeKey?: string) => JSON.stringify({ type: "hello", code, resumeKey });

test("a phone with the right code connects only after Allow", async (t) => {
  const { server, port, states } = await setUp(t);
  const phone = connect(port, hello(CODE));
  assert.equal(await phone.next(), "waiting");
  assert.deepEqual(states, ["waiting"]);
  server.allow();
  assert.equal(await phone.next(), "connected");
  assert.deepEqual(states, ["waiting", "connected"]);
});

test("actions work only for the allowed phone, and only while it is allowed", async (t) => {
  const { server, port, actions } = await setUp(t);
  const next = JSON.stringify({ type: "action", action: "slide.next" });
  const flush = (socket: WebSocket) => new Promise((resolve) => { socket.once("pong", resolve); socket.ping(); });

  const stranger = connect(port, next);
  await new Promise((resolve) => stranger.socket.once("open", resolve));
  await flush(stranger.socket);

  const phone = connect(port, hello(CODE));
  await phone.next();
  phone.socket.send(next);
  await flush(phone.socket);
  assert.deepEqual(actions, []);

  server.allow();
  await phone.next();
  phone.socket.send(next);
  phone.socket.send('{"type":"action","action":"format.disk"}');
  stranger.socket.send(next);
  await Promise.all([flush(phone.socket), flush(stranger.socket)]);
  assert.deepEqual(actions, ["slide.next"]);

  server.disconnect();
  phone.socket.send(next);
  await phone.closed;
  assert.deepEqual(actions, ["slide.next"]);
});

async function allowedPhone(server: PhoneServer, port: number) {
  const phone = connect(port, hello(CODE));
  await phone.next();
  server.allow();
  await phone.next();
  return phone;
}

test("an allowed phone returns without asking, even before its old connection ends", async (t) => {
  const { server, port, states } = await setUp(t);
  const first = await allowedPhone(server, port);
  const second = connect(port, hello(CODE, first.resumeKey()));
  assert.equal(await second.next(), "connected");
  await first.closed;
  second.socket.close();
  while (states.at(-1) !== "away") await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(await connect(port, hello(CODE, first.resumeKey())).next(), "connected");
  assert.equal(states.filter((s) => s === "waiting").length, 1);
});

test("a resume key needs the right code and must be the right key", async (t) => {
  const { server, port } = await setUp(t);
  const phone = await allowedPhone(server, port);
  assert.equal(await connect(port, hello("wrong", phone.resumeKey())).next(), "wrong-code");
  assert.equal(await connect(port, hello(CODE, "wrong")).next(), "busy");
  phone.socket.close();
  await phone.closed;
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(await connect(port, hello(CODE, "wrong")).next(), "waiting");
});

test("Disconnect makes the phone ask again", async (t) => {
  const { server, port, states } = await setUp(t);
  const phone = await allowedPhone(server, port);
  server.disconnect();
  await phone.closed;
  assert.equal(states.at(-1), "none");
  assert.equal(await connect(port, hello(CODE, phone.resumeKey())).next(), "waiting");
});

test("a wrong code is rejected and never reaches the user", async (t) => {
  const { port, states } = await setUp(t);
  const phone = connect(port, hello("wrong"));
  assert.equal(await phone.next(), "wrong-code");
  await phone.closed;
  assert.deepEqual(states, []);
});

test("a second phone is refused while one is waiting or connected", async (t) => {
  const { server, port } = await setUp(t);
  const first = connect(port, hello(CODE));
  await first.next();
  assert.equal(await connect(port, hello(CODE)).next(), "busy");
  server.allow();
  await first.next();
  assert.equal(await connect(port, hello(CODE)).next(), "busy");
  assert.equal(first.socket.readyState, WebSocket.OPEN);
});

test("Deny and Disconnect end the connection and free the place", async (t) => {
  const { server, port } = await setUp(t);
  const denied = connect(port, hello(CODE));
  await denied.next();
  server.deny();
  assert.equal(await denied.next(), "denied");
  await denied.closed;

  const second = connect(port, hello(CODE));
  assert.equal(await second.next(), "waiting");
  server.allow();
  await second.next();
  server.disconnect();
  assert.equal(await second.next(), "disconnected");
  await second.closed;
});

test("a connection that never sends a code is closed", async (t) => {
  const { port, states } = await setUp(t, { helloTimeoutMs: 50 });
  await connect(port).closed;
  assert.deepEqual(states, []);
});

test("a phone that stops answering is dropped", async (t) => {
  const { port, states } = await setUp(t, { heartbeatMs: 50 });
  const phone = connect(port, hello(CODE), { autoPong: false });
  await phone.next();
  await phone.closed;
  while (states.at(-1) !== "none") await new Promise((resolve) => setTimeout(resolve, 5));
});

test("closing the app ends connections and refuses new ones", async (t) => {
  const { server, port } = await setUp(t);
  const phone = connect(port, hello(CODE));
  await phone.next();
  server.stop();
  await phone.closed;
  await assert.rejects(fetch(`http://127.0.0.1:${port}/remote/`));
});

test("phones can load the remote page but not the PC page", async (t) => {
  const { port } = await setUp(t);
  const get = (url: string) => fetch(`http://127.0.0.1:${port}${url}`);
  assert.equal(await (await get("/remote/")).text(), "phone page");
  for (const url of ["/", "/index.html", "/_next/../index.html", "/_next/%2e%2e/index.html", "/_next/..%2findex.html"]) {
    assert.equal((await get(url)).status, 404, url);
  }
});
