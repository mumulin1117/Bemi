import { WebSocketServer, WebSocket } from 'ws'
import { randomUUID, createHmac } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { authenticate } from './account.mjs'
import { one, requireThat, field } from './db.mjs'
import { member, findRoom } from './channels.mjs'
import { blocked, friends, target } from './social.mjs'

const clients = new Map()
const speakers = new Map()
const calls = new Map()
export function iceServers(uid) {
  const path = process.env.TURN_KEY_FILE
  if (!path || !process.env.TURN_URL) return []
  const username = Math.floor(Date.now() / 1000 + 3600) + ':' + uid
  const credential = createHmac('sha1', readFileSync(path, 'utf8').trim())
    .update(username)
    .digest('base64')
  return [{ urls: process.env.TURN_URL.split(','), username, credential }]
}
export function send(id, data) {
  const ws = clients.get(id)
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data))
}
export function changed(scope) {
  for (const [id, ws] of clients) if (ws.scope === scope) send(id, { type: 'sync' })
}
export function listeners(room, uid) {
  return [...clients]
    .filter(([id, ws]) => ws.room === room && !ws.paused && !blocked(id, uid))
    .map(([id]) => id)
}
export function sticker(uid, room, name) {
  const ws = clients.get(uid)
  requireThat(room && ws?.room === room && !ws.paused && member(uid, room), 'offline', 409)
  return () => {
    for (const id of listeners(room, uid)) send(id, { type: 'sticker', name, from: uid, room })
  }
}
function release(ws) {
  const lease = speakers.get(ws.room)
  if (lease?.ws !== ws) return
  clearTimeout(lease.timeout)
  speakers.delete(ws.room)
  presence(ws.room)
}
function presence(room) {
  if (!room) return
  for (const [id, ws] of clients) {
    if (ws.room !== room) continue
    const ids = listeners(room, id)
    const speaker = speakers.get(room)?.ws.uid
    send(id, { type: 'presence', room, ids, speaker: ids.includes(speaker) ? speaker : null })
  }
}
function leave(ws) {
  const previous = ws.room
  if (!previous) return
  release(ws)
  ws.room = null
  presence(previous)
  changed(ws.scope)
}
function end(call, reason) {
  if (!call) return
  clearTimeout(call.timer)
  for (const id of [call.src, call.dst]) {
    calls.delete(id)
    send(id, { type: 'end', id: call.id, reason })
  }
}
export function reconcile() {
  for (const [id, ws] of clients) {
    try {
      const user = authenticate(ws.token)
      requireThat(user.agreed && user.name)
      if (ws.room && !member(id, ws.room)) {
        leave(ws)
        send(id, { type: 'closed' })
      }
      const call = calls.get(id)
      if (call && !friends(call.src, call.dst)) end(call, 'friends')
    } catch {
      ws.close(4001)
    }
  }
  for (const room of new Set([...clients.values()].map((ws) => ws.room))) presence(room)
}
function dispatch(ws, p, user) {
  const uid = user.id
  const room = ws.room
  const call = calls.get(uid)
  switch (p.type) {
    case 'enter': {
      const next = findRoom(user, p.room)
      requireThat(!next.offline && member(uid, next.id) && !call, 'forbidden', 403)
      leave(ws)
      ws.room = next.id
      ws.paused = !!p.paused
      presence(next.id)
      changed(user.scope)
      return
    }
    case 'leave':
      return leave(ws)
    case 'pause':
      ws.paused = !!p.paused
      if (ws.paused) release(ws)
      presence(room)
      return
    case 'take': {
      requireThat(room && room === p.room && member(uid, room) && !ws.paused && !call, 'offline')
      requireThat(!speakers.has(room), 'busy', 409)
      const key = field(p.key, 80)
      const timeout = setTimeout(() => release(ws), 30000)
      speakers.set(room, { ws, timeout, key })
      send(uid, { type: 'grant', key, room })
      presence(room)
      return
    }
    case 'release':
      if (speakers.get(room)?.key === p.key) release(ws)
      return
    case 'call': {
      const peer = target(user, p.to)
      requireThat(friends(uid, peer.id), 'friends', 403)
      requireThat(!call && !calls.has(peer.id), 'busy', 409)
      const pending = { id: randomUUID(), src: uid, dst: peer.id, active: false }
      pending.timer = setTimeout(() => end(pending, 'timeout'), 30000)
      calls.set(uid, pending)
      calls.set(peer.id, pending)
      leave(ws)
      send(uid, { type: 'ring', id: pending.id, to: peer.id })
      send(peer.id, { type: 'incoming', id: pending.id, from: uid })
      return
    }
    case 'answer':
      requireThat(
        call && !call.active && call.dst === uid && call.id === p.id && friends(call.src, uid),
        'friends'
      )
      leave(ws)
      clearTimeout(call.timer)
      call.active = true
      for (const id of [call.src, uid]) send(id, { type: 'connected', id: p.id, caller: call.src })
      return
    case 'hang':
      if (call && p.id === call.id)
        end(call, call.active ? 'ended' : uid === call.src ? 'cancelled' : 'declined')
      return
    case 'signal': {
      const peer = clients.get(p.to)
      requireThat(peer && peer !== ws && peer.scope === ws.scope && !blocked(uid, p.to), 'forbidden')
      if (p.call) {
        requireThat(
          call?.active && p.call === call.id && calls.get(p.to) === call && friends(uid, p.to),
          'friends'
        )
      } else {
        requireThat(
          room &&
            room === p.room &&
            peer.room === room &&
            !ws.paused &&
            !peer.paused &&
            member(uid, room) &&
            member(p.to, room),
          'forbidden'
        )
        const owner = speakers.get(room)?.ws
        requireThat(owner === ws || owner === peer, 'busy')
      }
      send(p.to, { type: 'signal', from: uid, room, call: p.call, data: p.data })
      return
    }
    default:
      requireThat(false)
  }
}
export function attach(server) {
  const hub = new WebSocketServer({ noServer: true, maxPayload: 96000 })
  server.on('upgrade', (req, socket, head) => {
    if (req.url !== '/ws') return socket.destroy()
    if (req.headers.origin) {
      if (!URL.canParse(req.headers.origin) || new URL(req.headers.origin).host !== req.headers.host)
        return socket.destroy()
    }
    hub.handleUpgrade(req, socket, head, (ws) => hub.emit('connection', ws))
  })
  hub.on('connection', (ws) => {
    const timer = setTimeout(() => {
      if (!ws.uid) ws.close(4001)
    }, 6000)
    ws.alive = true
    ws.on('pong', () => (ws.alive = true))
    ws.on('error', () => ws.terminate())
    ws.on('message', (raw) => {
      let p
      try {
        p = JSON.parse(raw)
        if (!ws.uid) {
          requireThat(p.type === 'auth', 'expired', 401)
          const user = authenticate(field(p.token, 128))
          requireThat(user.agreed && user.name, 'rules', 401)
          const other = clients.get(user.id)
          if (other) {
            leave(other)
            end(calls.get(user.id), 'lost')
            other.close(4002)
          }
          ws.token = p.token
          ws.uid = user.id
          ws.scope = user.scope
          clients.set(user.id, ws)
          send(ws.uid, { type: 'ready' })
          return
        }
        requireThat(clients.get(ws.uid) === ws, 'expired', 401)
        const user = authenticate(ws.token)
        if (p.type === 'ping') return send(ws.uid, { type: 'pong' })
        dispatch(ws, p, user)
      } catch (error) {
        if (!ws.uid || error.status === 401) return ws.close(4001)
        send(ws.uid, {
          type: 'error',
          action: p?.type,
          error: error.status ? error.message : 'invalid'
        })
      }
    })
    ws.on('close', () => {
      clearTimeout(timer)
      if (clients.get(ws.uid) !== ws) return
      clients.delete(ws.uid)
      leave(ws)
      end(calls.get(ws.uid), 'lost')
    })
  })
  const interval = setInterval(() => {
    for (const ws of hub.clients) {
      if (!ws.alive) {
        ws.terminate()
        continue
      }
      ws.alive = false
      ws.ping()
    }
    reconcile()
  }, 5000)
  interval.unref()
  server.on('close', () => clearInterval(interval))
}

// 服务关闭时立即断开连接，所有客户端按同一重连逻辑恢复。
export function disconnect() {
  for (const ws of clients.values()) ws.terminate()
}
