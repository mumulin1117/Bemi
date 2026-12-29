import { randomBytes, randomUUID } from 'node:crypto'
import { all, one, run, requireThat, field, atomic } from './db.mjs'
const newCode = () => randomBytes(5).toString('hex').toUpperCase()
export function findRoom(user, id) {
  const room = one('SELECT * FROM rooms WHERE id=? AND scope=?', field(id, 80), user.scope)
  requireThat(room, 'room', 404)
  return room
}
export function member(uid, room) {
  return !!one('SELECT 1 FROM members WHERE room=? AND uid=?', room, uid)
}
export function channelAction(action, p, user) {
  const uid = user.id
  if (action === 'create') {
    return atomic(() => {
      const id = randomUUID()
      const num =
        one(
          'SELECT coalesce(max(num),0) AS n FROM rooms WHERE owner IS NOT NULL AND scope=?',
          user.scope
        ).n + 1
      run(
        'INSERT INTO rooms VALUES(?,?,?,?,?,?,?,0)',
        id,
        user.scope,
        uid,
        newCode(),
        field(p.name, 26, 2),
        field(p.about || '', 90, 0),
        num
      )
      run('INSERT INTO members VALUES(?,?)', id, uid)
      return { id }
    })
  }
  if (action === 'lookup') {
    const result = one(
      'SELECT id,name,about,num FROM rooms WHERE scope=? AND code=?',
      user.scope,
      field(p.code, 12).toUpperCase()
    )
    requireThat(result, 'invite', 404)
    return result
  }
  const room = findRoom(user, p.id)
  const joined = member(uid, room.id)
  if (action === 'join') {
    requireThat(!room.offline, 'offline', 409)
    requireThat(!room.owner || joined || p.code === room.code, 'invite', 403)
    if (!joined) {
      requireThat(
        room.owner || one('SELECT count(*) AS n FROM members WHERE room=?', room.id).n < 100,
        'full',
        409
      )
      run('INSERT INTO members VALUES(?,?)', room.id, uid)
    }
    return { id: room.id }
  }
  if (action === 'leave') {
    requireThat(joined && room.owner !== uid, 'forbidden', 403)
    run('DELETE FROM members WHERE uid=? AND room=?', uid, room.id)
    return {}
  }
  requireThat(room.owner === uid, 'forbidden', 403)
  if (action === 'editRoom')
    run(
      'UPDATE rooms SET name=?,about=? WHERE id=?',
      field(p.name, 26, 2),
      field(p.about || '', 90, 0),
      room.id
    )
  if (action === 'rotate') run('UPDATE rooms SET code=? WHERE id=?', newCode(), room.id)
  if (action === 'removeRoom') run('DELETE FROM rooms WHERE id=?', room.id)
  return {}
}
export function myRooms(user) {
  const rooms = all(
    'SELECT r.*,m.uid IS NOT NULL AS joined FROM rooms r LEFT JOIN members m ON m.room=r.id AND m.uid=? WHERE r.scope=? AND (m.uid IS NOT NULL OR r.owner IS NULL) ORDER BY r.rowid',
    user.id,
    user.scope
  )
  for (const r of rooms) {
    r.members = all(
      'SELECT u.id,u.name,u.avatar,u.bio FROM users u JOIN members m ON m.uid=u.id WHERE m.room=? AND u.scope=?',
      r.id,
      user.scope
    )
  }
  return rooms
}
