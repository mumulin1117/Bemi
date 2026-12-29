import { addMaterials } from './materials.mjs'
import { randomUUID } from 'node:crypto'
import { writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { directory, run, one, atomic, publicRooms, random } from './db.mjs'
import { version } from './account.mjs'

export function seed() {
  const path = join(directory, 'qa.json')
  if (existsSync(path)) throw new Error('测试账号已存在，请使用原记录')
  const scope = 'qa-' + randomUUID()
  const user = randomUUID()
  const email = random().slice(0, 16) + '@example.invalid'
  const ids = [user]
  atomic(() => {
    publicRooms(scope)
    run(
      "INSERT INTO users(id,email,name,scope,avatar) VALUES(?,?,'Jamie',?,'/images/jamie-portrait.jpg')",
      user,
      email,
      scope
    )
    run('INSERT INTO consent VALUES(?,?,?)', user, version, Date.now())
    for (let i = 1; i <= 101; i++) {
      const name =
        ['', 'Mia', 'Alex', 'Leo', 'Noah', 'Zoe', 'Luna', 'Raka', 'Nina', 'Dian'][i] || 'Bemi ' + i
      const id = randomUUID()
      ids.push(id)
      const portrait = i <= 5 ? '/images/' + name.toLowerCase() + '-portrait.jpg' : ''
      run(
        'INSERT INTO users(id,email,name,bio,scope,avatar,seed) VALUES(?,?,?,?,?,?,1)',
        id,
        id + '@example.invalid',
        name,
        'Teman satu kanal',
        scope,
        portrait
      )
      if (i <= 5) run("INSERT INTO relations VALUES(?,?,'friend'),(?,?,'friend')", user, id, id, user)
      if (i === 6) run("INSERT INTO relations VALUES(?,?,'request')", id, user)
      if (i === 7) run("INSERT INTO relations VALUES(?,?,'request')", user, id)
      if (i === 8) run("INSERT INTO relations VALUES(?,?,'block')", user, id)
      if (i <= 100) run('INSERT INTO members VALUES(?,?)', scope + '-73', id)
      if (i <= 2) run('INSERT INTO members VALUES(?,?)', scope + '-71', id)
      if (i <= 5) run('INSERT INTO members VALUES(?,?)', scope + '-72', id)
    }
    run('UPDATE rooms SET offline=1 WHERE id=?', scope + '-74')
    for (const [num, name, count] of [
      [1, 'Night Owls', 9],
      [2, 'Weekend Crew', 2],
      [3, 'After Hours', 0]
    ]) {
      const id = randomUUID()
      run(
        'INSERT INTO rooms VALUES(?,?,?,?,?,?,?,0)',
        id,
        scope,
        num === 2 ? ids[1] : user,
        random().slice(0, 10).toUpperCase(),
        name,
        'Different plans. Same wavelength.',
        num
      )
      for (const uid of ids.slice(0, count + 1)) run('INSERT INTO members VALUES(?,?)', id, uid)
    }
    for (const [src, dst, text] of [
      [ids[1], user, 'Mau ngopi sore ini? ☀️'],
      [user, ids[1], 'Boleh! ☕️'],
      [ids[1], user, 'Sampai nanti 💜']
    ]) {
      run(
        "INSERT INTO messages(id,src,dst,kind,body,at) VALUES(?,?,?,'text',?,?)",
        randomUUID(),
        src,
        dst,
        text,
        Date.now()
      )
    }
    for (const [kind, amount] of [
      ['qa', 125],
      ['effect', -20],
      ['sticker', -5]
    ])
      run('INSERT INTO ledger VALUES(?,?,?,?,?)', randomUUID(), user, kind, amount, Date.now())
  })
  addMaterials(user)
  writeFileSync(path, JSON.stringify({ email, user, scope }), { flag: 'wx', mode: 0o600 })
  console.log('测试账号已隔离，余额', one('SELECT sum(amount) AS n FROM ledger WHERE uid=?', user).n)
  return { email, user, scope, ids }
}
if (process.argv[1]?.endsWith('/seed.mjs')) seed()
