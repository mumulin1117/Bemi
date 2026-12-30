import { randomInt, randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { writeFileSync, mkdirSync } from 'node:fs'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import nodemailer from 'nodemailer'
import { directory, run, one, atomic, random, digest, requireThat, field } from './db.mjs'

export const version = process.env.RULES_VERSION || '2026-12-29'
export const bundle = 'com.zww.app.cn.com'
// 仅信任明确列出的客户端。登录验签使用 Apple 公钥，与内购验单的私钥配置无关。
const appleAudienceAllowlist = Object.freeze([bundle])
const keys = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'))
const mailDir = join(directory, 'mail')
function issue(uid) {
  const token = random()
  run('DELETE FROM sessions WHERE expires<=?', Date.now())
  run('INSERT INTO sessions VALUES(?,?,?)', digest(token), uid, Date.now() + 30 * 86400000)
  return { token }
}
export function authenticate(token) {
  const user = one(
    'SELECT u.* FROM sessions s JOIN users u ON s.uid=u.id WHERE hash=? AND expires>? AND seed=0 AND disabled=0',
    digest(token),
    Date.now()
  )
  requireThat(user, 'expired', 401)
  user.agreed = !!one('SELECT 1 FROM consent WHERE uid=? AND version=?', user.id, version)
  return user
}
export async function login(action, p) {
  requireThat(p.consent === true, 'consent')
  run('DELETE FROM challenges WHERE deadline<=?', Date.now())
  if (action === 'nonce') {
    const nonce = random()
    run("INSERT INTO challenges VALUES(?,'apple','',?,0)", nonce, Date.now() + 300000)
    return { nonce }
  }
  if (action === 'apple') {
    const nonce = field(p.nonce, 64)
    let payload
    try {
      const result = await jwtVerify(field(p.identity, 8192), keys, {
        issuer: 'https://appleid.apple.com',
        audience: appleAudienceAllowlist,
        algorithms: ['RS256'],
        requiredClaims: ['exp', 'sub', 'iat']
      })
      payload = result.payload
    } catch {
      requireThat(false, 'apple', 403)
    }
    requireThat(
      payload.nonce === nonce &&
        run("DELETE FROM challenges WHERE email=? AND mode='apple' AND deadline>?", nonce, Date.now())
          .changes === 1,
      'apple',
      403
    )
    let account = one('SELECT * FROM users WHERE apple=?', payload.sub)
    if (!account) {
      const address =
        payload.email && String(payload.email_verified) === 'true' ? payload.email.toLowerCase() : null
      requireThat(!address || !one('SELECT id FROM users WHERE email=?', address), 'exists', 409)
      const id = randomUUID()
      run('INSERT INTO users(id,email,apple) VALUES(?,?,?)', id, address, payload.sub)
      return issue(id)
    }
    requireThat(!account.seed && !account.disabled, 'missing', 403)
    return issue(account.id)
  }
  const email = field(p.email, 160).toLowerCase()
  requireThat(/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email), 'email')
  requireThat(['login', 'signup', 'recover'].includes(p.mode), 'invalid')
  const account = one('SELECT * FROM users WHERE email=?', email)
  requireThat(!account?.seed && !account?.disabled, 'missing', 404)
  if (p.mode === 'signup') requireThat(!account, 'exists', 409)
  else requireThat(account, 'missing', 404)
  const challenge = one('SELECT * FROM challenges WHERE email=?', email)
  if (action === 'code') {
    requireThat(!challenge || challenge.deadline - Date.now() <= 270000, 'wait', 429)
    const code = String(randomInt(100000, 1000000))
    const hash = digest(email + code)
    run('INSERT OR REPLACE INTO challenges VALUES(?,?,?,?,0)', email, p.mode, hash, Date.now() + 300000)
    try {
      const text = 'Bemi · Kode verifikasi / Verification code: ' + code
      if (process.env.SMTP_URL) {
        await nodemailer
          .createTransport(process.env.SMTP_URL)
          .sendMail({ from: process.env.MAIL_FROM, to: email, subject: 'Bemi', text })
      } else {
        // 仅限本机验收，验证码不通过 API、客户端或日志返回。
        requireThat(process.env.LOCAL_MAIL === '1' && !process.env.BIND, 'mail', 503)
        mkdirSync(mailDir, { recursive: true, mode: 0o700 })
        writeFileSync(join(mailDir, digest(email) + '.eml'), text, { mode: 0o600 })
      }
    } catch {
      run('DELETE FROM challenges WHERE email=? AND hash=?', email, hash)
      requireThat(false, 'mail', 503)
    }
    return { sent: true }
  }
  requireThat(
    challenge && challenge.deadline > Date.now() && challenge.mode === p.mode && challenge.tries < 5,
    'code'
  )
  run('UPDATE challenges SET tries=tries+1 WHERE email=?', email)
  requireThat(digest(email + field(p.code, 6, 6)) === challenge.hash, 'code')
  return atomic(() => {
    run('DELETE FROM challenges WHERE email=?', email)
    const id = account?.id || randomUUID()
    if (!account) run('INSERT INTO users(id,email) VALUES(?,?)', id, email)
    if (p.mode === 'recover') run('DELETE FROM sessions WHERE uid=?', id)
    return issue(id)
  })
}

export function accountAction(action, p, user, token) {
  const uid = user.id
  if (action === 'logout') {
    run('DELETE FROM sessions WHERE hash=?', digest(token))
    return {}
  }
  if (action === 'delete') {
    requireThat(p.confirm === 'DELETE', 'confirm')
    atomic(() => {
      run('DELETE FROM challenges WHERE email=?', user.email)
      // 保留交易唯一标识以防重放，去掉和账户的关联。
      run('UPDATE ledger SET uid=NULL WHERE uid=?', uid)
      run('UPDATE reports SET src=NULL WHERE src=?', uid)
      run('DELETE FROM users WHERE id=?', uid)
    })
    return {}
  }
  if (action === 'agree') {
    requireThat(p.version === version, 'rules', 409)
    run('INSERT OR IGNORE INTO consent VALUES(?,?,?)', uid, version, Date.now())
    return {}
  }
  if (action === 'profile') {
    requireThat(user.agreed, 'rules', 403)
    const avatar = field(p.avatar || '', 300000, 0)
    requireThat(
      !avatar ||
        avatar === user.avatar ||
        /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(avatar)
    )
    run(
      'UPDATE users SET name=?,bio=?,avatar=? WHERE id=?',
      field(p.name, 26, 2),
      field(p.bio || '', 120, 0),
      avatar,
      uid
    )
    return {}
  }
  if (action === 'settings') {
    const prefs = JSON.parse(user.prefs)
    for (const k of ['quiet', 'tones', 'haptics', 'reminders']) {
      if (typeof p[k] === 'boolean') prefs[k] = p[k]
    }
    if (['lavender', 'peach', 'mint', 'sky', 'rose'].includes(p.theme)) prefs.theme = p.theme
    run('UPDATE users SET prefs=? WHERE id=?', JSON.stringify(prefs), uid)
    return {}
  }
}
