import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { one, run, directory, atomic } from './db.mjs'

export function addMaterials(uid) {
  const user = one("SELECT scope FROM users WHERE id=? AND scope LIKE 'qa-%' AND seed=0", uid)
  if (!user) throw Error('仅允许隔离测试账号')
  const sender = one("SELECT id FROM users WHERE scope=? AND seed=1 AND name='Mia'", user.scope)
  if (!sender) throw Error('缺少演示好友')
  const files = [
    ['image', 'images/mia-portrait.jpg', 'image/jpeg'],
    ['voice', 'audio/voice-original.mp3', 'audio/mpeg']
  ]
  atomic(() => {
    for (const [kind, file, mime] of files) {
      const media = readFileSync(new URL('../Web/public/' + file, import.meta.url)).toString('base64')
      const body = 'data:' + mime + ';base64,' + media
      run(
        'INSERT OR IGNORE INTO messages(id,src,dst,kind,body,at,seen) VALUES(?,?,?,?,?,?,1)',
        'qa-' + kind,
        sender.id,
        uid,
        kind,
        body,
        Date.now()
      )
    }
  })
}
if (process.argv[1]?.endsWith('/materials.mjs')) {
  const { user } = JSON.parse(readFileSync(join(directory, 'qa.json')))
  addMaterials(user)
  console.log('测试账号会话素材已核对')
}
