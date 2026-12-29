import { randomBytes, randomUUID, createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { dirname } from "node:path";
export const digest = (value) =>
  createHash("sha256").update(value).digest("hex");
export class APIError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export function text(value, min, max, label) {
  if (
    typeof value !== "string" ||
    value.trim().length < min ||
    value.trim().length > max
  )
    throw new APIError(400, `${label} must contain ${min}–${max} characters.`);
  return value.trim();
}
export const avatar = (value) =>
  ["mia", "alex", "jamie", "initials"].includes(value) ? value : "initials";
export class Store {
  constructor(path) {
    this.path = path;
    this.data = { version: 1, users: [], channels: [], nextNumber: 1 };
    if (path) {
      try {
        this.data = JSON.parse(readFileSync(path, "utf8"));
        if (this.data.version !== 1)
          throw new Error("Unsupported database version");
      } catch (e) {
        if (e.code !== "ENOENT") throw e;
      }
    }
  }
  save() {
    if (!this.path) return;
    mkdirSync(dirname(this.path), { recursive: true, mode: 0o700 });
    writeFileSync(this.path + ".tmp", JSON.stringify(this.data), {
      mode: 0o600,
    });
    renameSync(this.path + ".tmp", this.path);
  }
  publicUser(u) {
    return { id: u.id, name: u.name, avatar: u.avatar };
  }
  register(body) {
    if (this.data.users.length >= 10000)
      throw new APIError(503, "Registration is currently unavailable.");
    const token = randomBytes(32).toString("base64url");
    const u = {
      id: randomUUID(),
      name: text(body.name, 2, 26, "Name"),
      avatar: avatar(body.avatar),
      tokenHash: digest(token),
    };
    this.data.users.push(u);
    this.save();
    return { user: this.publicUser(u), token };
  }
  authenticate(header) {
    const t = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(header ?? "")?.[1];
    const u = t && this.data.users.find((u) => u.tokenHash === digest(t));
    if (!u) throw new APIError(401, "Please connect your profile again.");
    return u;
  }
  channel(id, user) {
    const c = this.data.channels.find(
      (c) => c.id === id && c.members.includes(user.id),
    );
    if (!c) throw new APIError(404, "Channel not found.");
    return c;
  }
  owned(id, user) {
    const c = this.channel(id, user);
    if (c.ownerId !== user.id)
      throw new APIError(403, "Only the channel owner can do that.");
    return c;
  }
  invite() {
    let c;
    do {
      c = randomBytes(6).toString("hex").toUpperCase();
    } while (this.data.channels.some((x) => x.code === c));
    return c;
  }
  lookup(raw) {
    const code = text(raw, 1, 24, "Invite code")
      .toUpperCase()
      .replace(/[\s-]/g, "");
    const c = this.data.channels.find((c) => c.code === code);
    if (!c) throw new APIError(404, "That invite code is not valid.");
    return c;
  }
  create(user, body) {
    if (
      this.data.channels.filter((c) => c.members.includes(user.id)).length >= 30
    )
      throw new APIError(409, "You can join up to 30 channels.");
    const c = {
      id: randomUUID(),
      name: text(body.name, 2, 26, "Channel name"),
      description: text(body.description ?? "", 0, 90, "Description"),
      code: this.invite(),
      ownerId: user.id,
      members: [user.id],
      number: this.data.nextNumber++,
    };
    this.data.channels.push(c);
    this.save();
    return c;
  }
  join(user, raw) {
    const c = this.lookup(raw);
    if (!c.members.includes(user.id)) {
      if (c.members.length >= 8)
        throw new APIError(409, "This channel is full.");
      if (
        this.data.channels.filter((c) => c.members.includes(user.id)).length >=
        30
      )
        throw new APIError(409, "You can join up to 30 channels.");
      c.members.push(user.id);
      this.save();
    }
    return c;
  }
}
