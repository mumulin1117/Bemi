import { chromium } from 'playwright'
import { mkdtempSync, rmSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import assert from 'node:assert/strict'
process.env.BEMI_HOME = mkdtempSync(join(tmpdir(), 'bemi-id-'))
process.env.LOCAL_MAIL = '1'
delete process.env.BIND
delete process.env.SMTP_URL
const { server } = await import('../Service/server.mjs')
const { db, digest } = await import('../Service/db.mjs')
const { seed } = await import('../Service/seed.mjs')
const qa = seed()
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const url = 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({ channel: 'chrome' })
const folder = '.artifacts/evidence/id'
mkdirSync(folder, { recursive: true })
const errors = []
try {
  const page = await browser.newPage({ locale: 'id-ID' })
  page.setDefaultTimeout(4500)
  page.on('pageerror', (e) => errors.push(e.message))
  const tap = (label) => page.getByRole('button', { name: label, exact: true }).first().click()
  const row = (label) => page.locator('.row').filter({ hasText: label }).first().click()
  async function record(route) {
    const node = page.locator('[data-page="' + route + '"]').first()
    await node.waitFor()
    await page.locator('.loader').waitFor({ state: 'hidden' })
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((img) => img.decode()))
    })
    for (const [width, height] of [
      [375, 667],
      [393, 852]
    ]) {
      await page.setViewportSize({ width, height })
      const data = await node.evaluate((el) => ({ width: el.scrollWidth, text: el.innerText }))
      assert.ok(data.width <= width, route + ' overflow at ' + width)
      assert.doesNotMatch(data.text, /undefined|\{\{.+\}\}|\bnull\b/)
      await page.screenshot({ path: folder + '/' + route + '-' + width + '.png' })
    }
    console.log('id-ID', route, '375×667 + 393×852')
  }
  await page.goto(url)
  await record('welcome')
  await page.getByRole('checkbox').check()
  await tap('Masuk dengan email')
  await record('login')
  await page.locator('input[type=email]').fill(qa.email)
  await tap('Lanjutkan')
  await record('verify')
  await page
    .locator('input')
    .fill(
      readFileSync(join(process.env.BEMI_HOME, 'mail', digest(qa.email) + '.eml'), 'utf8').slice(-6)
    )
  await tap('Verifikasi')
  await record('home')
  await tap('Buat')
  await record('create')
  await tap('Kembali')
  await tap('Gabung dengan kode')
  await record('join')
  await tap('Kembali')
  await tap('Publik')
  await record('public')
  await tap('Siaran')
  await record('live')
  await tap('Teman')
  await record('friends')
  await row('Mia')
  await record('person')
  await tap('Chat')
  await page.locator('.bubble').first().waitFor()
  await record('chat')
  await tap('Kembali')
  await tap('Kembali')
  await tap('Pengaturan')
  await record('settings')
  for (const [label, name] of [
    ['Koin saya', 'coins'],
    ['Suara & sentuhan', 'sound'],
    ['Privasi & waktu tenang', 'privacy'],
    ['Bantuan', 'help'],
    ['Tentang Bemi', 'about'],
    ['Akun & akses', 'account'],
    ['Hapus akun', 'delete'],
    ['Perjanjian Pengguna', '177'],
    ['Kebijakan Privasi', '178']
  ]) {
    await row(label)
    await record(name)
    await tap('Kembali')
  }
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  await browser.close()
  server.close()
  db.close()
  rmSync(process.env.BEMI_HOME, { recursive: true })
}
