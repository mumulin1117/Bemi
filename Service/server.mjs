import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { requireThat } from './db.mjs'
import { login, authenticate, version, accountAction } from './account.mjs'
import { channelAction, myRooms } from './channels.mjs'
import { socialAction, socialState } from './social.mjs'
import { attach, changed, iceServers, listeners, reconcile, send, disconnect } from './realtime.mjs'
import { purchase, spend, wallet } from './wallet.mjs'

async function handle(action, p, token) {
  if (['nonce', 'apple', 'code', 'verify'].includes(action)) {
    const result = await login(action, p)
    if (action === 'verify' && p.mode === 'recover') reconcile()
    return result
  }
  const user = authenticate(token)
  const { id, name, bio, avatar, email, agreed, effect, until } = user
  if (action === 'state') {
    const state = {
      version,
      user: { id, name, bio, avatar, email, agreed, effect, until },
      prefs: JSON.parse(user.prefs)
    }
    if (!agreed || !name) return state
    const rooms = myRooms(user)
    for (const room of rooms) room.online = listeners(room.id, id)
    return { ...state, rooms, people: socialState(user), ice: iceServers(id), ...wallet(user) }
  }
  let result
  if (['agree', 'profile', 'logout', 'delete'].includes(action)) {
    result = accountAction(action, p, user, token)
  } else {
    requireThat(agreed && name, 'rules', 403)
    if (action === 'settings') result = accountAction(action, p, user, token)
    if (['create', 'lookup', 'join', 'rotate', 'editRoom', 'leave', 'removeRoom'].includes(action))
      result = channelAction(action, p, user)
    if (['search', 'relation', 'report', 'send', 'messages', 'read'].includes(action))
      result = socialAction(action, p, user)
    if (action === 'purchase') result = await purchase(p, user, token)
    if (action === 'spend') result = spend(p, user)
  }
  requireThat(result, 'missing', 404)
  if (['relation', 'leave', 'removeRoom', 'logout', 'delete'].includes(action)) reconcile()
  if (
    ['create', 'join', 'editRoom', 'leave', 'rotate', 'removeRoom', 'delete', 'profile'].includes(
      action
    )
  )
    changed(user.scope)
  if (['relation', 'send'].includes(action)) send(p.id, { type: 'sync' })
  return result
}

const root = fileURLToPath(new URL('../Web/dist/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2'
}
const attempts = new Map()
setInterval(() => attempts.clear(), 60000).unref()
export const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' ws://127.0.0.1:* ws://localhost:*; frame-ancestors 'none'"
  )
  try {
    if (!process.env.BIND)
      requireThat(/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host), 'forbidden', 403)
    if (req.method === 'GET') {
      const path = decodeURIComponent(req.url.split('?')[0])
      const file = resolve(root, path === '/' ? 'index.html' : path.slice(1))
      requireThat(file.startsWith(resolve(root) + sep) && types[extname(file)], 'missing', 404)
      const data = await readFile(file)
      res.setHeader('Content-Type', types[extname(file)])
      if (!file.endsWith('.html')) res.setHeader('Cache-Control', 'private, max-age=3600')
      res.end(data)
      return
    }
    requireThat(
      req.method === 'POST' &&
        req.url.startsWith('/api/') &&
        req.headers['content-type'] === 'application/json',
      'invalid',
      400
    )
    if (req.headers.origin)
      requireThat(new URL(req.headers.origin).host === req.headers.host, 'forbidden', 403)
    const action = req.url.slice(5)
    if (['nonce', 'apple', 'code', 'verify'].includes(action)) {
      const ip = req.socket.remoteAddress
      attempts.set(ip, (attempts.get(ip) || 0) + 1)
      requireThat(attempts.get(ip) <= 50, 'wait', 429)
    }
    let size = 0
    const chunks = []
    for await (const chunk of req) {
      size += chunk.length
      requireThat(size <= 2100000, 'size', 413)
      chunks.push(chunk)
    }
    const p = JSON.parse(Buffer.concat(chunks).toString())
    requireThat(p && typeof p === 'object')
    const result = await handle(action, p, req.headers.authorization?.replace(/^Bearer /, '') || '')
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(result))
  } catch (error) {
    res.statusCode =
      error.status || (error.code === 'ENOENT' ? 404 : error instanceof SyntaxError ? 400 : 500)
    if (res.statusCode === 500) console.error('服务请求异常', error.code || error.name)
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: error.status ? error.message : 'invalid' }))
  }
})
attach(server)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.once('SIGTERM', () => {
    disconnect()
    server.close()
  })
  server.listen(Number(process.env.PORT || 49317), process.env.BIND || '127.0.0.1', () =>
    console.log('Bemi', server.address().port)
  )
}
