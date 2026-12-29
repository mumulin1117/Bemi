import http from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import { Store, APIError, text, avatar } from "./store.mjs";

// Audio is relayed in memory only. No PCM is written to disk or logs.
export function createTunedServer({
  dataFile = null,
  leaseMs = 30000,
  silenceMs = 3000,
  enrollmentKey = "",
  tickMs = 250,
} = {}) {
  const store = new Store(dataFile),
    rooms = new Map(),
    limits = new Map();
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 4096,
    perMessageDeflate: false,
  });
  const roomFor = (id) => {
    if (!rooms.has(id)) rooms.set(id, { peers: new Set(), floor: null });
    return rooms.get(id);
  };
  const send = (ws, obj) => {
    if (ws.readyState === WebSocket.OPEN) {
      if (ws.bufferedAmount > 65536) {
        ws.terminate();
        return;
      }
      ws.send(JSON.stringify(obj));
    }
  };
  const dto = (c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    number: c.number,
    ownerId: c.ownerId,
    code: c.code,
    members: c.members
      .map((id) => store.data.users.find((u) => u.id === id))
      .filter(Boolean)
      .map((u) => ({
        ...store.publicUser(u),
        listening: [...(rooms.get(c.id)?.peers ?? [])].some(
          (p) =>
            p.user.id === u.id && !p.paused && p.readyState === WebSocket.OPEN,
        ),
      })),
  });
  const broadcast = (id) => {
    const room = rooms.get(id),
      c = store.data.channels.find((c) => c.id === id);
    if (room && c)
      for (const ws of room.peers)
        send(ws, {
          type: "state",
          channel: dto(c),
          speakerId: room.floor?.userId ?? null,
          lease: room.floor?.lease ?? null,
        });
  };
  const release = (id, reason = "released") => {
    const r = rooms.get(id);
    if (!r?.floor) return;
    const previous = r.floor;
    r.floor = null;
    send(previous.socket, {
      type: "ended",
      requestId: previous.requestId,
      reason,
    });
    broadcast(id);
  };
  const closeRoom = (id) => {
    const r = rooms.get(id);
    if (!r) return;
    release(id, "channel_closed");
    for (const p of r.peers) {
      send(p, {
        type: "closed",
        message: "This channel is no longer available.",
      });
      p.close(1008, "Channel closed");
    }
    rooms.delete(id);
  };
  function rate(key, max, windowMs = 60000) {
    const now = Date.now();
    let v = limits.get(key);
    if (!v || v.until <= now) {
      v = { count: 0, until: now + windowMs };
      limits.set(key, v);
    }
    if (++v.count > max)
      throw new APIError(429, "Too many requests. Try again shortly.");
  }
  const json = (res, status, value) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(JSON.stringify(value));
  };
  async function body(req) {
    let bytes = 0,
      parts = [];
    for await (const part of req) {
      bytes += part.length;
      if (bytes > 8192) throw new APIError(413, "Request is too large.");
      parts.push(part);
    }
    try {
      const b = JSON.parse(Buffer.concat(parts).toString() || "{}");
      if (!b || typeof b !== "object" || Array.isArray(b)) throw 0;
      return b;
    } catch {
      throw new APIError(400, "Invalid request body.");
    }
  }
  const server = http.createServer(async (req, res) => {
    try {
      const path = new URL(req.url, "http://localhost").pathname,
        method = req.method,
        ip = req.socket.remoteAddress;
      rate(`http:${ip}`, 240);
      if (method === "GET" && path === "/health")
        return json(res, 200, {
          ok: true,
          protocol: 1,
          codec: "pcm_s16le",
          sampleRate: 16000,
          channels: 1,
          frameMs: 20,
        });
      if (method === "POST" && path === "/v1/identities") {
        rate(`register:${ip}`, 10);
        if (enrollmentKey) {
          const k = Buffer.from(req.headers["x-enrollment-key"] ?? ""),
            expected = Buffer.from(enrollmentKey);
          if (k.length !== expected.length || !timingSafeEqual(k, expected))
            throw new APIError(403, "The server access key is not valid.");
        }
        return json(res, 201, store.register(await body(req)));
      }
      const user = store.authenticate(req.headers.authorization);
      if (path === "/v1/me") {
        if (method === "GET") return json(res, 200, store.publicUser(user));
        if (method === "PATCH") {
          const b = await body(req);
          user.name = text(b.name, 2, 26, "Name");
          user.avatar = avatar(b.avatar);
          store.save();
          for (const c of store.data.channels.filter((c) =>
            c.members.includes(user.id),
          ))
            broadcast(c.id);
          return json(res, 200, store.publicUser(user));
        }
        if (method === "DELETE") {
          for (const c of [...store.data.channels]) {
            if (c.ownerId === user.id) {
              closeRoom(c.id);
              store.data.channels = store.data.channels.filter(
                (x) => x.id !== c.id,
              );
            } else if (c.members.includes(user.id)) {
              c.members = c.members.filter((id) => id !== user.id);
              for (const p of rooms.get(c.id)?.peers ?? [])
                if (p.user.id === user.id) p.close(1008, "Account deleted");
              broadcast(c.id);
            }
          }
          store.data.users = store.data.users.filter((u) => u.id !== user.id);
          store.save();
          return json(res, 200, { ok: true });
        }
      }
      if (path === "/v1/channels" && method === "GET")
        return json(
          res,
          200,
          store.data.channels
            .filter((c) => c.members.includes(user.id))
            .map(dto),
        );
      if (path === "/v1/channels" && method === "POST")
        return json(res, 201, dto(store.create(user, await body(req))));
      if (path === "/v1/invites/preview" && method === "POST") {
        rate(`invite:${user.id}`, 20);
        const c = store.lookup((await body(req)).code);
        return json(res, 200, dto(c));
      }
      if (path === "/v1/channels/join" && method === "POST") {
        rate(`invite:${user.id}`, 20);
        const c = store.join(user, (await body(req)).code);
        broadcast(c.id);
        return json(res, 200, dto(c));
      }
      const match = /^\/v1\/channels\/([a-f0-9-]+)(\/rotate)?$/.exec(path);
      if (match) {
        const c = store.channel(match[1], user);
        if (method === "GET") return json(res, 200, dto(c));
        if (method === "PATCH") {
          store.owned(c.id, user);
          const b = await body(req);
          c.name = text(b.name, 2, 26, "Channel name");
          c.description = text(b.description ?? "", 0, 90, "Description");
          store.save();
          broadcast(c.id);
          return json(res, 200, dto(c));
        }
        if (method === "POST" && match[2]) {
          store.owned(c.id, user);
          c.code = store.invite();
          store.save();
          broadcast(c.id);
          return json(res, 200, dto(c));
        }
        if (method === "DELETE") {
          if (c.ownerId === user.id) {
            closeRoom(c.id);
            store.data.channels = store.data.channels.filter(
              (x) => x.id !== c.id,
            );
          } else {
            c.members = c.members.filter((id) => id !== user.id);
            const r = rooms.get(c.id);
            if (r?.floor?.userId === user.id) release(c.id);
            for (const p of r?.peers ?? [])
              if (p.user.id === user.id) p.close(1008, "Membership ended");
            broadcast(c.id);
          }
          store.save();
          return json(res, 200, { ok: true });
        }
      }
      throw new APIError(404, "Endpoint not found.");
    } catch (e) {
      if (!res.headersSent)
        json(res, e.status ?? 500, {
          error: e.status
            ? e.message
            : "The server could not complete this request.",
        });
      else res.end();
    }
  });
  server.headersTimeout = 10000;
  server.requestTimeout = 15000;
  server.on("upgrade", (req, socket, head) => {
    try {
      rate(`ws:${req.socket.remoteAddress}`, 60);
      if (req.headers.origin) throw new APIError(403, "Native clients only.");
      const m = /^\/v1\/voice\/([a-f0-9-]+)$/.exec(
        new URL(req.url, "http://localhost").pathname,
      );
      if (!m) throw new APIError(404, "Not found");
      const user = store.authenticate(req.headers.authorization);
      const c = store.channel(m[1], user);
      wss.handleUpgrade(req, socket, head, (ws) => {
        const room = roomFor(c.id);
        ws.user = user;
        ws.channelId = c.id;
        ws.paused = true;
        ws.alive = true;
        ws.controlBudget = { until: Date.now() + 1000, n: 0 };
        for (const r of rooms.values())
          for (const old of r.peers)
            if (old.user.id === user.id) {
              if (r.floor?.socket === old) release(old.channelId, "replaced");
              old.paused = true;
              old.close(1008, "Opened on another connection");
            }
        room.peers.add(ws);
        send(ws, { type: "welcome", protocol: 1, channel: dto(c) });
        broadcast(c.id);
        ws.on("pong", () => (ws.alive = true));
        ws.on("message", (data, binary) => {
          if (
            ws.readyState !== WebSocket.OPEN ||
            !store.data.channels
              .find((x) => x.id === c.id)
              ?.members.includes(user.id)
          )
            return;
          if (binary) {
            const f = room.floor;
            if (!f || f.socket !== ws || ws.paused) return;
            const now = Date.now();
            if (now >= f.expiresAt || now - f.lastAudio >= silenceMs) {
              release(c.id, "expired");
              return;
            }
            if (data.length !== 648 || data.readUInt32BE(0) !== f.lease) return;
            const sequence = data.readUInt32BE(4);
            if (sequence <= f.sequence) return;
            f.tokens = Math.min(20, f.tokens + (now - f.rateTime) * 0.06);
            f.rateTime = now;
            if (f.tokens < 1) {
              release(c.id, "rate_limited");
              return;
            }
            f.tokens--;
            f.sequence = sequence;
            f.lastAudio = now;
            for (const peer of room.peers)
              if (
                peer !== ws &&
                !peer.paused &&
                peer.readyState === WebSocket.OPEN &&
                peer.bufferedAmount < 16000
              )
                peer.send(data, { binary: true });
            return;
          }
          try {
            let budget = ws.controlBudget;
            if (Date.now() > budget.until)
              ws.controlBudget = budget = { until: Date.now() + 1000, n: 0 };
            if (++budget.n > 30) {
              ws.close(1008, "Too many messages");
              return;
            }
            const m = JSON.parse(data.toString());
            if (m.type === "listen") {
              if (typeof m.paused !== "boolean") return;
              ws.paused = m.paused;
              if (ws.paused && room.floor?.socket === ws)
                release(c.id, "paused");
              broadcast(c.id);
            } else if (m.type === "acquire") {
              const requestId = text(m.requestId, 1, 64, "Request ID");
              if (ws.paused) {
                send(ws, { type: "denied", requestId, reason: "paused" });
                return;
              }
              if (room.floor && Date.now() >= room.floor.expiresAt)
                release(c.id, "expired");
              if (room.floor) {
                send(ws, { type: "denied", requestId, reason: "occupied" });
                return;
              }
              if (
                ![...room.peers].some(
                  (p) =>
                    p !== ws && !p.paused && p.readyState === WebSocket.OPEN,
                )
              ) {
                send(ws, { type: "denied", requestId, reason: "empty" });
                return;
              }
              const lease = randomBytes(4).readUInt32BE(0) || 1;
              room.floor = {
                lease,
                socket: ws,
                userId: user.id,
                requestId,
                expiresAt: Date.now() + leaseMs,
                lastAudio: Date.now(),
                sequence: -1,
                tokens: 20,
                rateTime: Date.now(),
              };
              broadcast(c.id);
              send(ws, {
                type: "granted",
                requestId,
                lease,
                expiresAt: room.floor.expiresAt,
              });
            } else if (
              m.type === "release" &&
              room.floor?.socket === ws &&
              room.floor.requestId === m.requestId
            )
              release(c.id);
          } catch {
            send(ws, { type: "error", message: "Invalid control message." });
          }
        });
        ws.on("close", () => {
          if (room.floor?.socket === ws) release(c.id, "disconnected");
          room.peers.delete(ws);
          broadcast(c.id);
          if (room.peers.size === 0) rooms.delete(c.id);
        });
        ws.on("error", () => {});
      });
    } catch (e) {
      socket.write(
        `HTTP/1.1 ${e.status ?? 400} Rejected\r\nConnection: close\r\n\r\n`,
      );
      socket.destroy();
    }
  });
  const leaseTimer = setInterval(() => {
    const now = Date.now();
    for (const [id, r] of rooms)
      if (
        r.floor &&
        (now >= r.floor.expiresAt || now - r.floor.lastAudio >= silenceMs)
      )
        release(id, "expired");
    for (const [k, v] of limits) if (v.until < now) limits.delete(k);
  }, tickMs);
  leaseTimer.unref();
  const heartbeat = setInterval(() => {
    for (const r of rooms.values())
      for (const ws of r.peers) {
        if (!ws.alive) {
          ws.terminate();
          continue;
        }
        ws.alive = false;
        ws.ping();
      }
  }, 15000);
  heartbeat.unref();
  return {
    server,
    store,
    rooms,
    async close() {
      clearInterval(leaseTimer);
      clearInterval(heartbeat);
      for (const r of rooms.values()) for (const p of r.peers) p.terminate();
      await new Promise((resolve) => wss.close(resolve));
      await new Promise((resolve) => server.close(resolve));
    },
  };
}
