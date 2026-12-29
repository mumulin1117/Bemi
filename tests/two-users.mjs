import WebSocket from 'ws'
import { chromium } from 'playwright'
import { mkdtempSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import assert from 'node:assert/strict'

process.env.BEMI_HOME = mkdtempSync(join(tmpdir(), 'bemi-pair-'))
process.env.LOCAL_MAIL = '1'
delete process.env.BIND
delete process.env.SMTP_URL
const { server } = await import('../Service/server.mjs')
const { db, digest } = await import('../Service/db.mjs')
const { version } = await import('../Service/account.mjs')
const sockets = new Set()
server.on('upgrade', (_req, socket) => {
  sockets.add(socket)
  socket.on('close', () => sockets.delete(socket))
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const url = 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({ channel: 'chrome' })
const out = '.artifacts/evidence/screens'
mkdirSync(out, { recursive: true })
const inventory = {}
const errors = []
async function api(action, p = {}, token = '') {
  const res = await fetch(url + '/api/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(p)
  })
  const data = await res.json()
  assert.ok(res.ok, action + ' ' + data.error)
  return data
}
async function signup(name) {
  const email = randomUUID() + '@example.invalid'
  const p = { email, mode: 'signup', consent: true }
  await api('code', p)
  const code = readFileSync(join(process.env.BEMI_HOME, 'mail', digest(email) + '.eml'), 'utf8').slice(
    -6
  )
  const { token } = await api('verify', { ...p, code })
  await api('agree', { version }, token)
  await api('profile', { name }, token)
  const { user } = await api('state', {}, token)
  return { id: user.id, token }
}
async function open(token) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'en-US' })
  page.setDefaultTimeout(4500)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await page.evaluate((value) => sessionStorage.setItem('bemi.session', value), token)
  await page.reload()
  await page.locator('[data-page=home]').waitFor()
  return page
}
const click = (page, name) => page.getByRole('button', { name, exact: true }).first().click()
async function snap(page, n, note = '') {
  await page.evaluate(() => document.fonts.ready)
  const id = String(n).padStart(3, '0')
  const app = page.locator('.app')
  const screen = await app.getAttribute('data-page')
  const stats = await app.evaluate((node) => ({
    width: node.scrollWidth,
    buttons: [...node.querySelectorAll('button')].filter((b) => b.offsetWidth && b.offsetHeight).length,
    small: [...node.querySelectorAll('button')].filter(
      (b) => b.offsetWidth && b.offsetHeight && (b.offsetWidth < 44 || b.offsetHeight < 44)
    ).length
  }))
  await page.screenshot({ path: out + '/' + id + '.png' })
  inventory[id] = { screen, note, ...stats }
  console.log(id, screen)
}
try {
  const a = await signup('Lani')
  const b = await signup('Rani')
  await api('relation', { id: b.id, kind: 'request' }, a.token)
  await api('relation', { id: a.id, kind: 'accept' }, b.token)
  const first = await open(a.token)
  const second = await open(b.token)
  await click(first, 'Friends')
  await first.locator('.list .row').filter({ hasText: 'Rani' }).click()
  await click(first, 'More')
  await click(first, 'Invite to channel')
  await snap(first, 188)
  await click(first, 'Back')
  await click(first, 'Video')
  await api('relation', { id: a.id, kind: 'remove' }, b.token)
  await first.getByText('Friends only', { exact: true }).waitFor()
  await snap(first, 147)
  await api('relation', { id: b.id, kind: 'request' }, a.token)
  await api('relation', { id: a.id, kind: 'accept' }, b.token)
  await click(first, 'Not now')
  await click(first, 'Chat')
  await first.locator('.composer').waitFor()
  await api('relation', { id: a.id, kind: 'remove' }, b.token)
  await first.getByText('Chat unavailable.').waitFor()
  await snap(first, 124)
  await api('relation', { id: b.id, kind: 'request' }, a.token)
  await api('relation', { id: a.id, kind: 'accept' }, b.token)
  const room = await api('create', { name: 'Rumah' }, a.token)
  const code = (await api('state', {}, a.token)).rooms.find((x) => x.id === room.id).code
  await api('join', { id: room.id, code }, b.token)
  await first.reload()
  await click(second, 'Join')
  await second.locator('.mic:enabled').waitFor()
  await click(first, 'Live')
  await first.locator('.panel').waitFor()
  await snap(first, 40, '真实好友进入共同频道，按冻结口径仅显示好友动态')
  await click(first, 'My channels')
  await first.getByText('1 listening', { exact: true }).click()
  await snap(first, 33, '复用全部成员列表')
  await click(first, 'Back')
  // 对实际信令连接短暂缓冲写入，确认收到在场事件前按钮不可用。
  for (const socket of sockets) socket.cork()
  try {
    await click(first, 'Join')
    await first.getByText('Connecting…', { exact: true }).waitFor()
    assert.ok(await first.locator('.mic').isDisabled())
    await snap(first, 60, '延迟真实 WebSocket 在场事件，未连接禁止发言')
  } finally {
    for (const socket of sockets) socket.uncork()
  }
  await first.getByText('Ready to talk', { exact: true }).waitFor()
  await snap(first, 59)
  // 另一台客户端通过真实信令发布交接包音频，不占用电脑麦克风。
  const peer = await browser.newPage({ locale: 'en-US' })
  await peer.goto(url)
  const sender = await signup('Mika')
  await api('relation', { id: a.id, kind: 'request' }, sender.token)
  await api('relation', { id: sender.id, kind: 'accept' }, a.token)
  await api('join', { id: room.id, code }, sender.token)
  const receiver = a.id
  await peer.evaluate(
    async ({ token, room, receiver }) => {
      const audio = new AudioContext()
      await audio.resume()
      const source = audio.createBufferSource()
      source.buffer = await audio.decodeAudioData(
        await (await fetch('/audio/voice-original.mp3')).arrayBuffer()
      )
      const dest = audio.createMediaStreamDestination()
      source.loop = true
      source.connect(dest)
      source.start()
      const ws = new WebSocket(location.origin.replace('http', 'ws') + '/ws')
      const send = (type, data = {}) => ws.send(JSON.stringify({ type, ...data }))
      const pc = new RTCPeerConnection()
      pc.addTrack(dest.stream.getAudioTracks()[0], dest.stream)
      window.connection = pc
      window.release = () => {
        send('release', { key: 'audio' })
        source.stop()
        pc.close()
        ws.close()
      }
      const signal = (data) => send('signal', { data, room, to: receiver })
      pc.onicecandidate = (e) => {
        if (e.candidate) signal({ candidate: e.candidate })
      }
      ws.onopen = () => send('auth', { token })
      let joined = false
      ws.onmessage = async (e) => {
        const p = JSON.parse(e.data)
        if (p.type === 'ready') send('enter', { room })
        if (p.type === 'presence' && !joined) {
          joined = true
          send('take', { room, key: 'audio' })
        }
        if (p.type === 'grant') {
          await pc.setLocalDescription()
          signal({ description: pc.localDescription })
        }
        if (p.type === 'signal' && p.data.description) await pc.setRemoteDescription(p.data.description)
        if (p.type === 'signal' && p.data.candidate) await pc.addIceCandidate(p.data.candidate)
      }
    },
    { token: sender.token, room: room.id, receiver }
  )
  await first.getByText('Mika talking').waitFor()
  await peer.waitForFunction(() => window.connection.connectionState === 'connected')
  await first.locator('audio').waitFor({ state: 'attached' })
  await first.waitForFunction(
    () => document.querySelector('audio')?.srcObject?.getAudioTracks()[0]?.readyState === 'live'
  )
  await snap(first, 64, '真实好友经 WebRTC 发送交接音频，未采集麦克风')
  await peer.evaluate(() => window.release())
  await peer.close()
  await first.getByText('Ready to talk', { exact: true }).waitFor()
  await click(first, 'Voice effects')
  await first.context().setOffline(true)
  await click(first, 'Listen')
  await first.getByText('Playback failed.').waitFor()
  await snap(first, 85, '浏览器断网后试听真实音频失败')
  await first.context().setOffline(false)
  await click(first, 'Back')
  await click(first, 'Stickers')
  await first.context().setOffline(true)
  await click(first, 'Listen')
  await first.getByText('Playback failed.').waitFor()
  await snap(first, 101, '浏览器断网后试听真实表情音频失败')
  await first.context().setOffline(false)
  await click(first, 'Back')
  await click(first, 'View all')
  await first.locator('.list .row').filter({ hasText: 'Rani' }).click()
  await click(first, 'Block')
  await click(first, 'Confirm')
  await first.locator('.loader').waitFor({ state: 'hidden' })
  await snap(first, 185, '屏蔽后成员移出可见列表')
  await api('relation', { id: b.id, kind: 'unblock' }, a.token)
  await click(first, 'Back')
  await click(first, 'Leave channel')
  await api('removeRoom', { id: room.id }, a.token)
  await second.getByText('Channel closed.', { exact: true }).first().waitFor()
  await snap(second, 69)
  await second.reload()
  for (const page of [first, second]) {
    await click(page, 'Public')
    await click(page, 'Join')
    await page.locator('.mic:enabled').waitFor()
  }
  await second.getByText('Ready to talk', { exact: true }).waitFor()
  await snap(second, 73)
  await click(first, 'Leave channel')
  await click(first, 'Create')
  await first.locator('input').fill('Empty')
  await click(first, 'Create a channel')
  await click(first, 'Join')
  await first.locator('.emptyRoom').waitFor()
  server.closeAllConnections()
  // 结束测试服务的实际连接，观察两个页面各自的离线处理。
  const { disconnect } = await import('../Service/realtime.mjs')
  disconnect()
  await second.getByText('Disconnected', { exact: true }).waitFor()
  await snap(second, 61)
  await snap(first, 187)
  await second.getByText('● Connected', { exact: true }).waitFor()
  await click(first, 'Leave channel')
  // 呼叫端使用协议客户端，接收端走完整 UI，在接听前覆盖四种实际终止原因。
  for (const [n, reason] of [
    [143, 'Call cancelled'],
    [144, 'No answer'],
    [145, 'Call declined'],
    [146, 'Connection lost']
  ]) {
    const ws = new WebSocket(url.replace('http', 'ws') + '/ws')
    await once(ws, 'open')
    const emit = (type, data = {}) => ws.send(JSON.stringify({ type, ...data }))
    const ring = new Promise((resolve) =>
      ws.on('message', (data) => {
        const event = JSON.parse(data)
        if (event.type === 'ready') emit('call', { to: a.id })
        if (event.type === 'ring') resolve(event.id)
      })
    )
    emit('auth', { token: sender.token })
    const id = await ring
    await first.getByText('Incoming call', { exact: true }).waitFor()
    if (n === 143) emit('hang', { id })
    if (n === 145) await click(first, 'Hang up')
    if (n === 146) ws.terminate()
    await first.getByText(reason, { exact: true }).waitFor({ timeout: n === 144 ? 34000 : 5500 })
    await snap(first, n, '真实呼叫信令，接收端在接听前结束，未采集摄像头')
    await click(first, 'Done')
    ws.close()
  }
  assert.deepEqual(errors, [])
  console.log('PASS', Object.keys(inventory).length, 'reconnected')
} catch (error) {
  console.error(error.message.slice(0, 360), errors)
  for (const page of browser.contexts().flatMap((c) => c.pages()))
    console.error((await page.locator('body').innerText()).slice(0, 130))
  process.exitCode = 1
} finally {
  writeFileSync('.artifacts/pair.json', JSON.stringify(inventory, null, 2))
  await browser.close()
  server.close()
  db.close()
  rmSync(process.env.BEMI_HOME, { recursive: true })
}
