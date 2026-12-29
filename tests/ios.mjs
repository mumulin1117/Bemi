import { execFileSync, spawn } from 'node:child_process'
import {
  mkdtempSync,
  rmSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  renameSync,
  existsSync
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const model = process.argv[2]
assert.ok(['15', 'SE'].includes(model))
const id = readFileSync('.artifacts/sim' + model, 'utf8').trim()
const devices = execFileSync('xcrun', ['simctl', 'list', 'devices'], { encoding: 'utf8' })
assert.ok(devices.includes('Bemi ' + model + ' QA (' + id + ') (Booted)'))
const home = (process.env.BEMI_HOME = mkdtempSync(join(tmpdir(), 'bemi-ios-')))
process.env.LOCAL_MAIL = '1'
delete process.env.SMTP_URL
delete process.env.BIND
const { server } = await import('../Service/server.mjs')
const { db, one } = await import('../Service/db.mjs')
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const address = 'http://127.0.0.1:' + server.address().port
let upgrades = 0
server.on('upgrade', () => upgrades++)
const requests = []
server.on('request', (req, res) =>
  res.once('finish', () => {
    requests.push(req.url + ' ' + res.statusCode)
  })
)
let file
// 只转交本轮临时库投递的验证码，测试结束时清除。
const mail = join(home, 'mail')
const timer = setInterval(() => {
  if (file || !existsSync(mail)) return
  const message = readdirSync(mail).find((name) => name.endsWith('.eml'))
  if (!message) return
  const code = readFileSync(join(mail, message), 'utf8').slice(-6)
  const container = execFileSync(
    'xcrun',
    ['simctl', 'get_app_container', id, 'com.zww.app.cn.com', 'data'],
    { encoding: 'utf8' }
  ).trim()
  file = join(container, 'tmp', 'bemi-otp')
  writeFileSync(file + '.new', code, { mode: 0o600, flag: 'wx' })
  renameSync(file + '.new', file)
}, 120)
try {
  const child = spawn(
    'xcodebuild',
    [
      'test',
      '-project',
      'iOS/Bemi.xcodeproj',
      '-scheme',
      'Bemi',
      '-derivedDataPath',
      '.artifacts/iOSTests',
      '-destination',
      'platform=iOS Simulator,id=' + id,
      'BEMI_SERVICE=' + address,
      '-parallel-testing-enabled',
      'NO',
      '-only-testing:BemiTests/SessionTests'
    ],
    { stdio: 'inherit' }
  )
  const [result] = await once(child, 'close')
  console.log('API', requests.join(', '), 'WS', upgrades)
  assert.equal(result, 0)
  assert.ok(requests.includes('/api/delete 200') && upgrades > 0)
  assert.equal(one('SELECT count(*) AS n FROM users').n, 0)
  assert.equal(one('SELECT count(*) AS n FROM sessions').n, 0)
  console.log(
    'PASS iOS',
    model,
    '内置页面、邮箱注册、规则、资料、钥匙串、WebSocket、删除账号，剩余用户与会话 0'
  )
} finally {
  clearInterval(timer)
  if (file) rmSync(file, { force: true })
  server.close()
  db.close()
  rmSync(home, { recursive: true })
}
