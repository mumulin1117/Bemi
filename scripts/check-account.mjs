import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { one, all, directory } from '../Service/db.mjs'
import assert from 'node:assert/strict'
const { user, scope } = JSON.parse(readFileSync(join(directory, 'qa.json')))
assert.ok(scope.startsWith('qa-'))
const account = one('SELECT seed,scope FROM users WHERE id=?', user)
assert.equal(account.seed, 0)
assert.equal(account.scope, scope)
const friends = one("SELECT count(*) AS n FROM relations WHERE src=? AND kind='friend'", user).n
const channels = one('SELECT count(*) AS n FROM rooms WHERE scope=? AND owner IS NOT NULL', scope).n
const isolated = one('SELECT count(*) AS n FROM users WHERE seed=1 AND scope=?', scope).n
const media = all(
  'SELECT kind,count(*) AS n FROM messages WHERE dst=? OR src=? GROUP BY kind',
  user,
  user
)
const balance = one('SELECT count(*) AS n,sum(amount) AS coins FROM ledger WHERE uid=?', user)
assert.equal(one("SELECT count(*) AS n FROM users WHERE seed=1 AND scope='normal'").n, 0)
assert.equal(
  one(
    'SELECT count(*) AS n FROM members m JOIN users u ON u.id=m.uid JOIN rooms r ON r.id=m.room WHERE u.scope<>r.scope'
  ).n,
  0
)
assert.equal(
  one(
    'SELECT count(*) AS n FROM relations r JOIN users a ON a.id=r.src JOIN users b ON b.id=r.dst WHERE a.scope<>b.scope'
  ).n,
  0
)
assert.equal(one('SELECT count(*) AS n FROM sessions s JOIN users u ON u.id=s.uid WHERE u.seed=1').n, 0)
console.log('种子', isolated, '测试好友', friends, '私密频道', channels)
for (const item of media) console.log('消息', item.kind, item.n)
console.log('账本条数', balance.n, '明细合计', balance.coins)
console.log('普通域种子、跨域频道成员、跨域关系、种子会话均为 0')
const frequencies = all(
  'SELECT r.num,r.offline,count(m.uid) AS members FROM rooms r LEFT JOIN members m ON m.room=r.id WHERE r.scope=? AND r.owner IS NULL GROUP BY r.num ORDER BY r.num',
  scope
)
for (const item of frequencies)
  console.log('公开频道', item.num, '成员', item.members, '离线', item.offline)
const links = all(
  'SELECT kind,count(*) AS n FROM relations WHERE src=? OR dst=? GROUP BY kind',
  user,
  user
)
for (const row of links) console.log('双向关系记录', row.kind, row.n)
assert.equal(
  one(
    'SELECT count(*) AS n FROM messages m JOIN users a ON a.id=m.src JOIN users b ON b.id=m.dst WHERE a.scope<>b.scope'
  ).n,
  0
)
console.log('跨域消息 0')
