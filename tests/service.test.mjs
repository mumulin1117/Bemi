import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import WebSocket from 'ws'
process.env.BEMI_HOME = mkdtempSync(join(tmpdir(), 'bemi-test-'))
process.env.LOCAL_MAIL = '1'
for (const key of ['SMTP_URL', 'BIND', 'APPLE_KEY_FILE']) delete process.env[key]
const { server } = await import('../Service/server.mjs')
const { run, one, digest, db } = await import('../Service/db.mjs')
const { version } = await import('../Service/account.mjs')
const { seed } = await import('../Service/seed.mjs')
const { credit, packs, balance, testProducts } = await import('../Service/wallet.mjs')
const demo = seed()
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const base = 'http://127.0.0.1:' + server.address().port
const sockets = []
after(async () => {
  for (const s of sockets) s.terminate()
  await new Promise((resolve) => server.close(resolve))
  db.close()
  rmSync(process.env.BEMI_HOME, { recursive: true })
})
async function api(name, p = {}, token = '', status = 200) {
  const response = await fetch(base + '/api/' + name, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(p)
  })
  const body = await response.json()
  assert.equal(response.status, status, name + ' ' + (body.error || ''))
  return body
}
async function login(name, email = randomUUID() + '@example.invalid', mode = 'signup') {
  const p = { email, mode, consent: true }
  await api('code', p)
  const code = readFileSync(join(process.env.BEMI_HOME, 'mail', digest(email) + '.eml'), 'utf8').slice(
    -6
  )
  await api('verify', { ...p, code: '000000' }, '', 400)
  const { token } = await api('verify', { ...p, code })
  await api('verify', { ...p, code }, '', mode === 'login' ? 400 : 409)
  if (mode === 'signup') {
    await api('profile', { name }, token, 403)
    await api('agree', { version: 'old' }, token, 409)
    await api('agree', { version }, token)
    await api('profile', { name }, token)
  }
  const state = await api('state', {}, token)
  return { id: state.user.id, token, state, email }
}
async function connect(user) {
  const ws = new WebSocket(base.replace('http', 'ws') + '/ws')
  sockets.push(ws)
  await once(ws, 'open')
  const events = []
  ws.on('message', (data) => events.push(JSON.parse(data)))
  ws.emitData = (type, p = {}) => ws.send(JSON.stringify({ type, ...p }))
  ws.next = async (type, match = () => true, timeout = 2500) => {
    const until = Date.now() + timeout
    while (Date.now() < until) {
      const index = events.findIndex((e) => e.type === type && match(e))
      if (index >= 0) return events.splice(index, 1)[0]
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    throw Error('未收到 ' + type)
  }
  ws.emitData('auth', { token: user.token })
  await ws.next('ready')
  return ws
}
let a, b, c, room, alice, bob, qa
test('Apple 白名单内可注册和再次登录，拒绝名单外受众和重复使用的挑战', async (t) => {
  // 只在本测试进程的内存中提供临时公钥，实际请求仍走服务端验签和会话流程。
  const { publicKey, privateKey } = await generateKeyPair('RS256')
  const key = await exportJWK(publicKey)
  const request = globalThis.fetch
  t.mock.method(globalThis, 'fetch', (url, options) => {
    if (String(url) === 'https://appleid.apple.com/auth/keys') {
      return Promise.resolve(Response.json({ keys: [key] }))
    }
    return request(url, options)
  })
  const subject = randomUUID()
  const consent = true
  async function identity(nonce, audience) {
    return new SignJWT({ nonce })
      .setProtectedHeader({ alg: 'RS256' })
      .setIssuer('https://appleid.apple.com')
      .setSubject(subject)
      .setAudience(audience)
      .setIssuedAt()
      .setExpirationTime('2m')
      .sign(privateKey)
  }
  const { nonce } = await api('nonce', { consent })
  const outside = await identity(nonce, 'com.zww.app.cn.com.other')
  const denied = await api('apple', { consent, nonce, identity: outside }, '', 403)
  assert.equal(denied.error, 'apple')
  assert.equal(one('SELECT count(*) AS n FROM users WHERE apple=?', subject).n, 0)

  const audience = 'com.zww.app.cn.com'
  const signup = { consent, nonce, identity: await identity(nonce, audience) }
  const first = await api('apple', signup)
  const state = await api('state', {}, first.token)
  assert.equal(state.user.agreed, false)
  assert.equal(one('SELECT scope FROM users WHERE id=?', state.user.id).scope, 'normal')
  await api('apple', signup, '', 403)

  const next = await api('nonce', { consent })
  const second = await api('apple', {
    consent,
    nonce: next.nonce,
    identity: await identity(next.nonce, audience)
  })
  const signedIn = await api('state', {}, second.token)
  assert.equal(signedIn.user.id, state.user.id)
})
test('无验单私钥时可核对测试包的 zww_1 映射，正式七档独立', () => {
  assert.equal(process.env.APPLE_KEY_FILE, undefined)
  assert.deepEqual(testProducts['com.zww.app.cn.com'], { productId: 'zww_1', priceUSD: 0.99 })
  assert.equal(testProducts['com.zww.app.cn.com.other'], undefined)
  assert.equal(packs.length, 7)
  assert.equal(
    packs.some(([id]) => id === 'zww_1'),
    false
  )
  assert.deepEqual(packs[0], ['kabnsdbubxdv', 100, 0.99])
})
test('邮箱验证码、防重放、同意版本、资料门禁和普通账号空状态', async () => {
  a = await login('Rani')
  assert.deepEqual(a.state.people, [])
  assert.equal(a.state.rooms.filter((r) => r.joined).length, 0)
  assert.equal(a.state.balance, 0)
  assert.ok(one('SELECT at FROM consent WHERE uid=?', a.id).at)
  b = await login('Dani')
  c = await login('Lina')
})
test('跨域隔离：种子不能登录、搜索、加好友、加入或读取', async () => {
  qa = await login('', demo.email, 'login')
  const seed = one('SELECT * FROM users WHERE id=?', demo.ids[1])
  await api('code', { mode: 'login', consent: true, email: seed.email }, '', 404)
  assert.deepEqual(await api('search', { q: 'Mia' }, a.token), [])
  await api('relation', { id: seed.id, kind: 'request' }, a.token, 404)
  const first = qa.state.rooms.find((r) => r.owner)
  await api('join', { id: first.id, code: first.code }, a.token, 404)
  await api('lookup', { code: first.code }, a.token, 404)
  assert.equal(qa.state.people.filter((p) => p.status === 'friend').length, 5)
  assert.equal(qa.state.balance, 100)
  await api('join', { id: demo.scope + '-73' }, qa.token, 409)
  await api('join', { id: demo.scope + '-74' }, qa.token, 409)
})
test('私人频道旧码失效、重复加入幂等和所有者权限', async () => {
  room = (await api('create', { name: 'Bemi QA' }, a.token)).id
  const code = async () => (await api('state', {}, a.token)).rooms.find((r) => r.id === room).code
  const old = await code()
  await api('rotate', { id: room }, a.token)
  await api('lookup', { code: old }, b.token, 404)
  await api('join', { id: room, code: old }, b.token, 403)
  await api('join', { id: room, code: await code() }, b.token)
  await api('join', { id: room }, b.token)
  await api('removeRoom', { id: room }, b.token, 403)
  await api('leave', { id: room }, a.token, 403)
  await api('editRoom', { id: room, name: 'Edited' }, a.token)
})
test('真实双 WebSocket 争用、松手、掉线释放及重连', async () => {
  alice = await connect(a)
  bob = await connect(b)
  for (const ws of [alice, bob]) {
    ws.emitData('enter', { room })
    await ws.next('presence')
  }
  alice.emitData('take', { room, key: 'a' })
  await alice.next('grant')
  bob.emitData('take', { room, key: 'b' })
  assert.equal((await bob.next('error')).error, 'busy')
  alice.emitData('release', { key: 'a' })
  await bob.next('presence', (e) => e.speaker === a.id)
  await bob.next('presence', (e) => !e.speaker)
  bob.emitData('take', { room, key: 'b' })
  await bob.next('grant')
  bob.terminate()
  await alice.next('presence', (e) => !e.ids.includes(b.id) && e.ids.includes(a.id))
  alice.emitData('take', { room, key: 'c' })
  await alice.next('grant')
  alice.emitData('release', { key: 'c' })
  bob = await connect(b)
})
test('非好友不可私聊和视频，不能自己接受发出的请求', async () => {
  await api('messages', { id: b.id }, a.token, 403)
  alice.emitData('call', { to: b.id })
  assert.equal((await alice.next('error')).error, 'friends')
  await api('relation', { id: b.id, kind: 'request' }, a.token)
  await api('relation', { id: b.id, kind: 'accept' }, a.token, 403)
  await api('relation', { id: a.id, kind: 'accept' }, b.token)
})
test('离线补拉和未读、消息唯一、举报持久化', async () => {
  bob.terminate()
  const msg = { id: b.id, key: randomUUID(), kind: 'text', body: 'Halo' }
  await api('send', msg, a.token)
  await api('send', msg, a.token)
  bob = await connect(b)
  const messages = await api('messages', { id: a.id }, b.token)
  assert.equal(messages.length, 1)
  assert.equal((await api('state', {}, b.token)).people.find((p) => p.id === a.id).unread, 1)
  await api('read', { id: a.id, seq: messages[0].seq }, b.token)
  assert.equal((await api('state', {}, b.token)).people.find((p) => p.id === a.id).unread, 0)
  const report = await api('report', { id: b.id, reason: 'spam' }, a.token)
  assert.equal(one('SELECT target FROM reports WHERE id=?', report.id).target, b.id)
})
test('好友视频接听、第三人注入拒绝、屏蔽断开、解除不恢复好友', async () => {
  alice.emitData('call', { to: b.id })
  const { id } = await bob.next('incoming')
  bob.emitData('answer', { id })
  await alice.next('connected')
  const other = await connect(c)
  other.emitData('signal', { call: id, to: b.id, data: {} })
  await other.next('error')
  await api('relation', { id: b.id, kind: 'block' }, a.token)
  assert.equal((await bob.next('end')).reason, 'friends')
  await api('relation', { id: b.id, kind: 'unblock' }, a.token)
  await api('messages', { id: b.id }, a.token, 403)
})
test('验单缺配置拒绝，消费幂等，明细对账，过期再扣', async () => {
  await api('purchase', { transaction: '111', product: packs[0][0] }, a.token, 503)
  const payload = { kind: 'effect', name: 'robot', key: randomUUID() }
  await api('spend', payload, a.token, 409)
  await api('spend', payload, qa.token)
  await api('spend', payload, qa.token)
  await api('spend', { ...payload, key: randomUUID() }, qa.token)
  run('UPDATE passes SET until=1 WHERE uid=?', qa.id)
  await api('spend', { ...payload, key: randomUUID() }, qa.token)
  const state = await api('state', {}, qa.token)
  assert.equal(state.balance, 60)
  assert.equal(
    state.ledger.reduce((sum, x) => sum + x.amount, 0),
    60
  )
})
test('单元测试：已解签交易字段校验、重复补单与跨账号拒绝', () => {
  const p = { product: packs[0][0], transaction: '123' }
  const tx = {
    transactionId: p.transaction,
    productId: p.product,
    appAccountToken: c.id,
    bundleId: 'com.zww.app.cn.com',
    environment: 'Sandbox',
    quantity: 1,
    type: 'Consumable',
    inAppOwnershipType: 'PURCHASED'
  }
  for (let i = 0; i < 2; i++) credit(c, p, tx, 'Sandbox')
  assert.equal(balance(c.id), 100)
  assert.throws(() => credit(b, p, tx, 'Sandbox'))
  assert.throws(() => credit(c, p, { ...tx, revocationDate: 1 }, 'Sandbox'))
  assert.throws(() => credit(c, p, tx, 'Production'))
})
test('真实 30 秒发言权到期，暂停阻止发言，有声表情只扣一次', async () => {
  alice.emitData('enter', { room })
  await alice.next('presence', (e) => e.ids.includes(a.id) && !e.speaker)
  alice.emitData('take', { room, key: 'limit' })
  await alice.next('grant', (e) => e.key === 'limit')
  const started = Date.now()
  const qaSocket = await connect(qa)
  const qaRoom = qa.state.rooms.find((r) => r.owner).id
  qaSocket.emitData('enter', { room: qaRoom })
  await qaSocket.next('presence')
  const order = { kind: 'sticker', name: 'clap', key: randomUUID(), room: qaRoom }
  const before = balance(qa.id)
  await api('spend', order, qa.token)
  await qaSocket.next('sticker')
  await api('spend', order, qa.token)
  assert.equal(balance(qa.id), before - 5)
  qaSocket.emitData('pause', { paused: true })
  await qaSocket.next('presence', (e) => e.ids.length === 0)
  await api('spend', { ...order, key: randomUUID() }, qa.token, 409)
  qaSocket.emitData('take', { room: qaRoom, key: 'pause' })
  await qaSocket.next('error', (e) => e.action === 'take')
  await new Promise((resolve) => setTimeout(resolve, 30200))
  alice.emitData('take', { room, key: 'again' })
  await alice.next('grant', (e) => e.key === 'again')
  assert.ok(Date.now() - started >= 30000)
  alice.emitData('release', { key: 'again' })
})
test('好友呼叫取消、拒绝、超时和对端中断', async () => {
  await api('relation', { id: b.id, kind: 'request' }, a.token)
  await api('relation', { id: a.id, kind: 'accept' }, b.token)
  for (const reason of ['cancelled', 'declined', 'timeout', 'lost']) {
    alice.emitData('call', { to: b.id })
    const { id } = await bob.next('incoming')
    if (reason === 'cancelled') alice.emitData('hang', { id })
    if (reason === 'declined') bob.emitData('hang', { id })
    if (reason === 'lost') {
      bob.emitData('answer', { id })
      await alice.next('connected', (e) => e.id === id)
      bob.terminate()
    }
    const ended = await alice.next('end', (e) => e.id === id, 33000)
    assert.equal(ended.reason, reason)
  }
})
test('退群、删频道、注销和会话过期', async () => {
  await api('leave', { id: room }, b.token)
  await api('removeRoom', { id: room }, a.token)
  await api('delete', { confirm: 'NO' }, a.token, 400)
  await api('delete', { confirm: 'DELETE' }, a.token)
  await api('state', {}, a.token, 401)
  assert.equal(one('SELECT 1 FROM users WHERE id=?', a.id), undefined)
  run('UPDATE sessions SET expires=0 WHERE uid=?', b.id)
  await api('state', {}, b.token, 401)
})
