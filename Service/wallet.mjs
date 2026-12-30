import { readFileSync } from 'node:fs'
import {
  SignedDataVerifier,
  Environment,
  AppStoreServerAPIClient
} from '@apple/app-store-server-library'
import { bundle, authenticate } from './account.mjs'
import { all, one, run, requireThat, field, atomic } from './db.mjs'
import { sticker } from './realtime.mjs'

// 测试包只核对商品映射，不加入客户端七档，也不作为入账依据。
export const testProducts = {
  [bundle]: { productId: 'zww_1', priceUSD: 0.99 }
}

export const packs = [
  ['kabnsdbubxdv', 100, 0.99],
  ['aupccpgpxmjn', 220, 1.99],
  ['oyripjaukoof', 660, 4.99],
  ['aqqmadmkmdpl', 1380, 9.99],
  ['dderiqahxzat', 3000, 19.99],
  ['ybupecbtmhjw', 8000, 49.99],
  ['dojciphwaiab', 18000, 99.99]
]
export const effects = [
  'original',
  'robot',
  'retro',
  'space',
  'chipmunk',
  'giant',
  'ghost',
  'underwater'
]
export const stickers = [
  'laugh',
  'clap',
  'heart',
  'wow',
  'party',
  'hello',
  'cool',
  'fire',
  'cry',
  'sleep',
  'kiss',
  'oops'
]
export function balance(uid) {
  return one('SELECT coalesce(sum(amount),0) AS n FROM ledger WHERE uid=?', uid).n
}
export function wallet(user) {
  const uid = user.id
  return {
    balance: balance(uid),
    packs,
    effects,
    stickers,
    passes: all('SELECT effect,until FROM passes WHERE uid=? AND until>?', uid, Date.now()),
    ledger: all('SELECT kind,amount,at FROM ledger WHERE uid=? ORDER BY at DESC,rowid DESC', uid)
  }
}
export function credit(user, p, transaction, environment) {
  const pack = packs.find((item) => item[0] === p.product)
  requireThat(
    pack &&
      transaction.productId === p.product &&
      transaction.transactionId === p.transaction &&
      transaction.appAccountToken?.toLowerCase() === user.id &&
      transaction.bundleId === bundle &&
      transaction.environment === environment &&
      transaction.type === 'Consumable' &&
      transaction.quantity === 1 &&
      transaction.revocationDate == null &&
      transaction.inAppOwnershipType === 'PURCHASED',
    'receipt',
    403
  )
  return atomic(() => {
    const ref = environment + ':' + p.transaction
    run('INSERT OR IGNORE INTO ledger VALUES(?,?,?,?,?)', ref, user.id, 'topup', pack[1], Date.now())
    requireThat(one('SELECT uid FROM ledger WHERE ref=?', ref).uid === user.id, 'receipt', 403)
    return { verified: true, transaction: p.transaction, balance: balance(user.id) }
  })
}
export async function purchase(p, user, token) {
  const e = process.env
  const environment = e.APPLE_ENV === 'Production' ? Environment.PRODUCTION : Environment.SANDBOX
  try {
    requireThat(e.APPLE_KEY_FILE && e.APPLE_ROOTS && e.APPLE_KEY_ID && e.APPLE_ISSUER, 'store', 503)
    requireThat(/^\d+$/.test(field(p.transaction, 40)), 'receipt')
    const client = new AppStoreServerAPIClient(
      readFileSync(e.APPLE_KEY_FILE, 'utf8'),
      e.APPLE_KEY_ID,
      e.APPLE_ISSUER,
      bundle,
      environment
    )
    const verifier = new SignedDataVerifier(
      e.APPLE_ROOTS.split(',').map((path) => readFileSync(path)),
      true,
      environment,
      bundle,
      Number(e.APPLE_APP_ID) || undefined
    )
    const info = await client.getTransactionInfo(p.transaction)
    const transaction = await verifier.verifyAndDecodeTransaction(info.signedTransactionInfo)
    requireThat(authenticate(token).id === user.id, 'expired', 401)
    return credit(user, p, transaction, environment)
  } catch (error) {
    console.error('Apple 验单失败', environment, error.httpStatusCode || error.status || 'unverified')
    if (error.status) throw error
    requireThat(false, 'receipt', 502)
  }
}
export function spend(p, user) {
  const uid = user.id
  const effect = p.kind === 'effect'
  requireThat(effect || p.kind === 'sticker')
  requireThat((effect ? effects : stickers).includes(p.name))
  const ref = uid + ':' + field(p.key, 80)
  const publish = effect ? null : sticker(uid, p.room, p.name)
  const result = atomic(() => {
    if (one('SELECT 1 FROM ledger WHERE ref=?', ref)) return { duplicate: true }
    const now = Date.now()
    let until = 0
    let price = 5
    if (effect) {
      until = one('SELECT until FROM passes WHERE uid=? AND effect=?', uid, p.name)?.until || 0
      price = p.name === 'original' || until > now ? 0 : 20
    }
    requireThat(balance(uid) >= price, 'coins', 409)
    if (price) run('INSERT INTO ledger VALUES(?,?,?,?,?)', ref, uid, p.kind, -price, now)
    if (effect) {
      if (price) {
        until = now + 30 * 60000
        run('INSERT OR REPLACE INTO passes VALUES(?,?,?)', uid, p.name, until)
      }
      run('UPDATE users SET effect=?,until=? WHERE id=?', p.name, until, uid)
    }
    return { balance: balance(uid), until }
  })
  if (!result.duplicate) publish?.()
  return result
}
