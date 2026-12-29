import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WebSocket } from "ws";
import { createTunedServer } from "../src/server.mjs";

async function fixture(t, options = {}) {
  const app = createTunedServer(options);
  app.server.listen(0, "127.0.0.1");
  await once(app.server, "listening");
  const port = app.server.address().port,
    root = `http://127.0.0.1:${port}`;
  t.after(() => app.close());
  async function api(path, method = "GET", body, token, headers = {}) {
    const r = await fetch(root + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: r.status, body: await r.json() };
  }
  const a = (
    await api(
      "/v1/identities",
      "POST",
      { name: "Mia", avatar: "mia" },
      null,
      options.enrollmentKey
        ? { "X-Enrollment-Key": options.enrollmentKey }
        : {},
    )
  ).body;
  const b = (
    await api(
      "/v1/identities",
      "POST",
      { name: "Alex", avatar: "alex" },
      null,
      options.enrollmentKey
        ? { "X-Enrollment-Key": options.enrollmentKey }
        : {},
    )
  ).body;
  const c = (await api("/v1/channels", "POST", { name: "Night Owls" }, a.token))
    .body;
  await api("/v1/channels/join", "POST", { code: c.code }, b.token);
  async function peer(identity, channel = c) {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/v1/voice/${channel.id}`, {
        headers: { Authorization: `Bearer ${identity.token}` },
      }),
      messages = [],
      waiters = [];
    ws.on("message", (data, binary) => {
      const message = binary ? Buffer.from(data) : JSON.parse(data.toString());
      messages.push(message);
      for (const check of [...waiters]) check();
    });
    function wait(predicate, timeout = 1500) {
      return new Promise((resolve, reject) => {
        let timer;
        const check = () => {
          const index = messages.findIndex(predicate);
          if (index >= 0) {
            clearTimeout(timer);
            waiters.splice(waiters.indexOf(check), 1);
            resolve(messages.splice(index, 1)[0]);
          }
        };
        waiters.push(check);
        timer = setTimeout(() => {
          waiters.splice(waiters.indexOf(check), 1);
          reject(new Error("Timed out waiting for websocket message"));
        }, timeout);
        check();
      });
    }
    await once(ws, "open");
    await wait((m) => m.type === "welcome");
    ws.send(JSON.stringify({ type: "listen", paused: false }));
    await wait(
      (m) =>
        m.type === "state" &&
        m.channel.members.some((p) => p.id === identity.user.id && p.listening),
    );
    return { ws, messages, wait, send: (m) => ws.send(JSON.stringify(m)) };
  }
  return { app, api, a, b, c, peer, port };
}
function pcm(lease, sequence, seed = 17) {
  const data = Buffer.alloc(648);
  data.writeUInt32BE(lease, 0);
  data.writeUInt32BE(sequence, 4);
  for (let i = 0; i < 320; i++)
    data.writeInt16LE(
      Math.round(Math.sin((i + seed) * 0.17) * 12000),
      8 + i * 2,
    );
  return data;
}

test("two authenticated friends receive identical live PCM; release prevents later packets", async (t) => {
  const f = await fixture(t),
    a = await f.peer(f.a),
    b = await f.peer(f.b);
  a.send({ type: "acquire", requestId: "a1" });
  const grant = await a.wait((m) => m.type === "granted");
  const frame = pcm(grant.lease, 0);
  a.ws.send(frame);
  assert.deepEqual(await b.wait(Buffer.isBuffer), frame);
  a.send({ type: "release", requestId: "a1" });
  await b.wait((m) => m.type === "state" && m.lease === null);
  a.ws.send(pcm(grant.lease, 1));
  a.send({ type: "listen", paused: false });
  await b.wait((m) => m.type === "state" && m.lease === null);
  assert.equal(b.messages.filter(Buffer.isBuffer).length, 0);
});
test("simultaneous presses have exactly one winner", async (t) => {
  const f = await fixture(t),
    a = await f.peer(f.a),
    b = await f.peer(f.b);
  a.send({ type: "acquire", requestId: "a" });
  b.send({ type: "acquire", requestId: "b" });
  const replies = await Promise.all([
    a.wait((m) => ["granted", "denied"].includes(m.type)),
    b.wait((m) => ["granted", "denied"].includes(m.type)),
  ]);
  assert.deepEqual(replies.map((m) => m.type).sort(), ["denied", "granted"]);
});
test("rapid release invalidates its grant before another friend acquires", async (t) => {
  const f = await fixture(t),
    a = await f.peer(f.a),
    b = await f.peer(f.b);
  a.send({ type: "acquire", requestId: "cancelled" });
  a.send({ type: "release", requestId: "cancelled" });
  await a.wait((m) => m.type === "ended");
  b.send({ type: "acquire", requestId: "b" });
  assert.equal((await b.wait((m) => m.type === "granted")).requestId, "b");
});
test("paused receiver gets no audio and last listener absence denies a press", async (t) => {
  const f = await fixture(t),
    a = await f.peer(f.a),
    b = await f.peer(f.b);
  b.send({ type: "listen", paused: true });
  await a.wait(
    (m) =>
      m.type === "state" &&
      m.channel.members.find((p) => p.id === f.b.user.id).listening === false,
  );
  a.send({ type: "acquire", requestId: "empty" });
  assert.equal((await a.wait((m) => m.type === "denied")).reason, "empty");
  b.send({ type: "listen", paused: false });
  await a.wait(
    (m) =>
      m.type === "state" &&
      m.channel.members.find((p) => p.id === f.b.user.id).listening === true,
  );
  a.send({ type: "acquire", requestId: "voice" });
  const grant = await a.wait((m) => m.type === "granted");
  b.send({ type: "listen", paused: true });
  await a.wait(
    (m) =>
      m.type === "state" &&
      m.channel.members.find((p) => p.id === f.b.user.id).listening === false,
  );
  a.ws.send(pcm(grant.lease, 0));
  a.send({ type: "listen", paused: false });
  await b.wait((m) => m.type === "state" && m.speakerId === f.a.user.id);
  assert.equal(b.messages.filter(Buffer.isBuffer).length, 0);
});
test("expired floor cannot relay and is made available again", async (t) => {
  const f = await fixture(t, { leaseMs: 80, silenceMs: 1000, tickMs: 10 }),
    a = await f.peer(f.a),
    b = await f.peer(f.b);
  a.send({ type: "acquire", requestId: "short" });
  const grant = await a.wait((m) => m.type === "granted");
  await a.wait((m) => m.type === "ended" && m.reason === "expired");
  a.ws.send(pcm(grant.lease, 0));
  b.send({ type: "acquire", requestId: "b" });
  await b.wait((m) => m.type === "granted");
  assert.equal(b.messages.filter(Buffer.isBuffer).length, 0);
});
test("disconnect releases ownership for the remaining friend when a listener returns", async (t) => {
  const f = await fixture(t),
    a = await f.peer(f.a),
    b = await f.peer(f.b);
  a.send({ type: "acquire", requestId: "a" });
  await a.wait((m) => m.type === "granted");
  a.ws.terminate();
  await b.wait(
    (m) =>
      m.type === "state" &&
      m.speakerId === null &&
      !m.channel.members.find((p) => p.id === f.a.user.id).listening,
  );
  await f.peer(f.a);
  b.send({ type: "acquire", requestId: "b" });
  await b.wait((m) => m.type === "granted");
});
test("bad lease, duplicate sequence and non-holder audio are dropped", async (t) => {
  const f = await fixture(t),
    a = await f.peer(f.a),
    b = await f.peer(f.b);
  a.send({ type: "acquire", requestId: "a" });
  const g = await a.wait((m) => m.type === "granted");
  a.ws.send(pcm((g.lease ^ 1) >>> 0, 0));
  b.ws.send(pcm(g.lease, 0));
  a.ws.send(pcm(g.lease, 5));
  a.ws.send(pcm(g.lease, 5));
  assert.deepEqual(await b.wait(Buffer.isBuffer), pcm(g.lease, 5));
  a.send({ type: "release", requestId: "a" });
  await a.wait((m) => m.type === "ended");
  assert.equal(a.messages.filter(Buffer.isBuffer).length, 0);
  assert.equal(b.messages.filter(Buffer.isBuffer).length, 0);
});
test("outsiders cannot read or connect; audio never crosses channel boundaries", async (t) => {
  const f = await fixture(t),
    other = (await f.api("/v1/identities", "POST", { name: "Other" })).body;
  assert.equal(
    (await f.api(`/v1/channels/${f.c.id}`, "GET", null, other.token)).status,
    404,
  );
  const unauthorized = new WebSocket(
    `ws://127.0.0.1:${f.port}/v1/voice/${f.c.id}`,
    { headers: { Authorization: `Bearer ${other.token}` } },
  );
  unauthorized.on("error", () => {});
  assert.equal(
    (await once(unauthorized, "unexpected-response"))[1].statusCode,
    404,
  );
  unauthorized.terminate();
  const second = (
      await f.api("/v1/channels", "POST", { name: "Elsewhere" }, other.token)
    ).body,
    third = await f.peer(other, second),
    a = await f.peer(f.a),
    b = await f.peer(f.b);
  a.send({ type: "acquire", requestId: "a" });
  const g = await a.wait((m) => m.type === "granted");
  a.ws.send(pcm(g.lease, 0));
  await b.wait(Buffer.isBuffer);
  assert.equal(third.messages.filter(Buffer.isBuffer).length, 0);
});
test("invite rotation invalidates old code; repeated join is idempotent; members cannot edit", async (t) => {
  const f = await fixture(t);
  assert.equal(
    (
      await f.api(
        `/v1/channels/${f.c.id}`,
        "PATCH",
        { name: "Hacked" },
        f.b.token,
      )
    ).status,
    403,
  );
  const next = await f.api(
    `/v1/channels/${f.c.id}/rotate`,
    "POST",
    {},
    f.a.token,
  );
  assert.notEqual(next.body.code, f.c.code);
  assert.equal(
    (await f.api("/v1/invites/preview", "POST", { code: f.c.code }, f.b.token))
      .status,
    404,
  );
  const again = await f.api(
    "/v1/channels/join",
    "POST",
    { code: next.body.code.toLowerCase() },
    f.b.token,
  );
  assert.equal(again.body.members.length, 2);
});
test("server enrollment and credentials are required; malformed inputs rejected", async (t) => {
  const f = await fixture(t, { enrollmentKey: "test-only-enrollment" });
  assert.equal(
    (await f.api("/v1/identities", "POST", { name: "Unknown" })).status,
    403,
  );
  assert.equal((await f.api("/v1/channels")).status, 401);
  assert.equal(
    (await f.api("/v1/channels", "POST", { name: "x" }, f.a.token)).status,
    400,
  );
});
test("identity and membership survive server storage reload without storing bearer token", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "tuned-store-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const f = await fixture(t, { dataFile: join(directory, "state.json") });
  const { Store } = await import("../src/store.mjs");
  const restored = new Store(join(directory, "state.json"));
  assert.equal(restored.authenticate(`Bearer ${f.a.token}`).name, "Mia");
  assert.equal(restored.channel(f.c.id, f.b.user).members.length, 2);
  assert.ok(!JSON.stringify(restored.data).includes(f.a.token));
});
test("deleting account removes owned channels and revokes its credential", async (t) => {
  const f = await fixture(t);
  assert.equal((await f.api("/v1/me", "DELETE", null, f.a.token)).status, 200);
  assert.equal((await f.api("/v1/me", "GET", null, f.a.token)).status, 401);
  assert.deepEqual(
    (await f.api("/v1/channels", "GET", null, f.b.token)).body,
    [],
  );
});
