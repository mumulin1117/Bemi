import { randomUUID } from 'node:crypto'
import { one, run, all, atomic, requireThat, field } from './db.mjs'
import { member } from './channels.mjs'
export function target(user, id) {
  const person = one(
    "SELECT id,name,avatar,bio FROM users WHERE id=? AND scope=? AND id<>? AND disabled=0 AND name<>''",
    field(id, 80),
    user.scope,
    user.id
  )
  requireThat(person, 'missing', 404)
  return person
}
export function blocked(a, b) {
  return !!one(
    "SELECT 1 FROM relations WHERE kind='block' AND ((src=? AND dst=?) OR (src=? AND dst=?))",
    a,
    b,
    b,
    a
  )
}
export function friends(a, b) {
  return (
    !blocked(a, b) && !!one("SELECT 1 FROM relations WHERE kind='friend' AND src=? AND dst=?", a, b)
  )
}
function relation(src, dst, kind) {
  return one('SELECT 1 FROM relations WHERE src=? AND dst=? AND kind=?', src, dst, kind)
}
export function socialState(user) {
  const uid = user.id
  const people = all(
    `SELECT id,name,bio,avatar FROM users WHERE scope=? AND id<>? AND disabled=0 AND id IN
 (SELECT dst FROM relations WHERE src=? UNION SELECT src FROM relations WHERE dst=? AND kind='request'
 UNION SELECT uid FROM members WHERE room IN (SELECT room FROM members WHERE uid=?)) ORDER BY rowid`,
    user.scope,
    uid,
    uid,
    uid,
    uid
  )
  for (const person of people) {
    const id = person.id
    person.muted = !!relation(uid, id, 'mute')
    if (relation(uid, id, 'block')) person.status = 'block'
    else if (blocked(uid, id)) person.status = 'hidden'
    else if (friends(uid, id)) person.status = 'friend'
    else if (relation(uid, id, 'request')) person.status = 'out'
    else if (relation(id, uid, 'request')) person.status = 'in'
    else person.status = 'none'
    person.unread = one(
      'SELECT count(*) AS n FROM messages WHERE src=? AND dst=? AND seen=0',
      id,
      uid
    ).n
  }
  return people.filter((p) => p.status !== 'hidden')
}
export function socialAction(action, p, user) {
  const uid = user.id
  if (action === 'search') {
    const q = field(p.q, 50)
    return all(
      'SELECT id,name,bio,avatar FROM users WHERE scope=? AND id<>? AND disabled=0 AND instr(lower(name),lower(?))>0 LIMIT 50',
      user.scope,
      uid,
      q
    ).filter((x) => !blocked(uid, x.id))
  }
  if (action === 'report') {
    const id = randomUUID()
    if (p.room) requireThat(member(uid, field(p.room, 80)), 'forbidden', 403)
    else if (p.id) target(user, p.id)
    else requireThat(p.reason === 'help' && field(p.body, 1000))
    run(
      'INSERT INTO reports VALUES(?,?,?,?,?,?)',
      id,
      uid,
      p.room || p.id || 'help',
      field(p.reason, 80),
      field(p.body || '', 1000, 0),
      Date.now()
    )
    return { id }
  }
  const id = target(user, p.id).id
  if (action === 'relation') {
    const kind = field(p.kind, 12)
    return atomic(() => {
      if (kind === 'unblock' || kind === 'unmute') {
        run('DELETE FROM relations WHERE src=? AND dst=? AND kind=?', uid, id, kind.slice(2))
        return {}
      }
      if (kind === 'block') {
        run(
          "DELETE FROM relations WHERE ((src=? AND dst=?) OR (src=? AND dst=?)) AND kind<>'block'",
          uid,
          id,
          id,
          uid
        )
        run("INSERT OR IGNORE INTO relations VALUES(?,?,'block')", uid, id)
        return {}
      }
      requireThat(!blocked(uid, id), 'forbidden', 403)
      switch (kind) {
        case 'request':
          requireThat(!friends(uid, id) && !relation(id, uid, 'request'), 'conflict', 409)
          run("INSERT OR IGNORE INTO relations VALUES(?,?,'request')", uid, id)
          break
        case 'accept':
          requireThat(relation(id, uid, 'request'), 'forbidden', 403)
          run("DELETE FROM relations WHERE src=? AND dst=? AND kind='request'", id, uid)
          run("INSERT INTO relations VALUES(?,?,'friend'),(?,?,'friend')", uid, id, id, uid)
          break
        case 'remove':
          run(
            "DELETE FROM relations WHERE ((src=? AND dst=?) OR (src=? AND dst=?)) AND kind='friend'",
            uid,
            id,
            id,
            uid
          )
          break
        case 'reject':
          run("DELETE FROM relations WHERE src=? AND dst=? AND kind='request'", id, uid)
          break
        case 'cancel':
          run("DELETE FROM relations WHERE src=? AND dst=? AND kind='request'", uid, id)
          break
        case 'mute':
          run("INSERT OR IGNORE INTO relations VALUES(?,?,'mute')", uid, id)
          break
        default:
          requireThat(false)
      }
      return {}
    })
  }
  requireThat(friends(uid, id), 'friends', 403)
  if (action === 'send') {
    const key = field(p.key, 80)
    const kind = field(p.kind, 10)
    requireThat(['text', 'image', 'voice'].includes(kind))
    const body = field(p.body, kind === 'text' ? 2000 : 2000000)
    if (kind === 'image') requireThat(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(body))
    if (kind === 'voice')
      requireThat(
        /^data:audio\/(mp4|webm|ogg)(;codecs=[a-z0-9.-]+)?;base64,[A-Za-z0-9+/=]+$/i.test(body)
      )
    run(
      'INSERT OR IGNORE INTO messages(id,src,dst,kind,body,at) VALUES(?,?,?,?,?,?)',
      key,
      uid,
      id,
      kind,
      body,
      Date.now()
    )
    const saved = one('SELECT seq,dst FROM messages WHERE id=? AND src=?', key, uid)
    requireThat(saved.dst === id, 'conflict', 409)
    return { seq: saved.seq }
  }
  if (action === 'read') {
    requireThat(Number.isSafeInteger(p.seq))
    run('UPDATE messages SET seen=1 WHERE src=? AND dst=? AND seq<=?', id, uid, p.seq)
    return {}
  }
  const after = Number(p.after || 0)
  requireThat(Number.isSafeInteger(after))
  return all(
    'SELECT * FROM messages WHERE ((src=? AND dst=?) OR (src=? AND dst=?)) AND seq>? ORDER BY seq LIMIT 40',
    uid,
    id,
    id,
    uid,
    after
  )
}
