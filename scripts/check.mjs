import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { packs, stickers, effects } from '../Service/wallet.mjs'
const read = (path) => readFileSync(path, 'utf8')
const boards = JSON.parse(read('handover/01-设计/design.json')).boards
const map = read('docs/page-map.md')
assert.equal(boards.length, 164)
assert.equal((map.match(/\?atlas=/g) || []).length, 163)
for (const board of boards) {
  const id = String(board.num).padStart(3, '0')
  const png = readFileSync('handover/01-设计/屏幕/' + id + '.png')
  assert.equal(png.readUInt32BE(16), board.w)
  assert.equal(png.readUInt32BE(20), board.h + 48)
  assert.ok(map.includes('|[' + id + ']('))
}
console.log(
  '画板',
  boards.length,
  '图层',
  boards.reduce((n, b) => n + b.layers.length, 0),
  '原型路由 163'
)
const expected = Array.from(
  read('AGENTS.md').matchAll(/\| \$(\d+\.\d\d) \| (\d+) \| ([a-z]{12}) \|/g),
  (match) => [match[3], Number(match[2]), Number(match[1])]
)
assert.equal(expected.length, 7)
assert.deepEqual(packs, expected)
for (const name of effects) {
  assert.ok(existsSync('Web/dist/images/voice-effects/' + name + '.svg'))
  assert.ok(existsSync('Web/dist/audio/voice-' + name + '.mp3'))
}
for (const name of stickers) assert.ok(existsSync('Web/dist/audio/sticker-' + name + '.wav'))
console.log('七档与冻结表一致，音效 8，声音表情 12')
let count = 0
for (const file of readdirSync('Web/src').filter((f) => f.endsWith('.jsx') || f.endsWith('.js'))) {
  const source = read('Web/src/' + file)
  for (const match of source.matchAll(/\bt\(\s*'([^']*)',\s*'([^']*)',?\s*\)/g)) {
    assert.ok(match[1].trim() && match[2].trim(), file)
    count++
  }
  assert.ok(!/\batlasCase\b|initialStore\(|previewTopUp\(/.test(source))
}
assert.ok(count > 100)
console.log('双语文案调用配对', count, '不含变量、系统文本和草案，不替代逐页语言检查')
const h = read('handover/05-说明/SHA256SUMS.txt').trim().split('\n')
for (const line of h) {
  const hash = line.slice(0, 64)
  const path = line.slice(66).trim()
  assert.equal(
    createHash('sha256')
      .update(readFileSync('handover/' + path))
      .digest('hex'),
    hash,
    path
  )
}
console.log('交接校验清单一致', h.length)
