import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1300, height: 1210 } })
  await page.goto(pathToFileURL(resolve('.artifacts/evidence/compare.html')).href)
  const cards = page.locator('article')
  assert.equal(await cards.count(), 164)
  await page.selectOption('#kind', 'yes')
  const count = await page.locator('#count').innerText()
  console.log('available', count)
  await page.selectOption('#kind', 'no')
  console.log('pending', await page.locator('#count').innerText())
  await page.selectOption('#kind', '')
  await page.addStyleTag({
    content: `
body{max-width:none;padding:4px;display:grid;grid-template-columns:repeat(5,250px);gap:8px}
h1,body>p,header,p,figcaption,article>a{display:none} h2{margin:0;font-size:12px;line-height:24px;white-space:nowrap;overflow:hidden}
article{margin:0;padding:3px;border-radius:5px;}section{gap:3px}figure div{overflow:hidden}
`
  })
  const images = await page.evaluate(async () => {
    for (const img of document.images) img.loading = 'eager'
    await Promise.all([...document.images].map((i) => i.decode()))
    return document.images.length
  })
  console.log('decoded', images)
  const scrollCount = await page.evaluate(async () => {
    const links = [...document.querySelectorAll('article a')]
    for (const link of links) {
      const photo = new Image()
      photo.src = link.href
      await photo.decode()
    }
    return links.length
  })
  console.log('滚动位置补图', scrollCount)
  for (let i = 0; i < 9; i++) {
    await cards.evaluateAll((nodes, k) => {
      nodes.forEach((n, j) => (n.hidden = Math.floor(j / 20) !== k))
    }, i)
    await page.screenshot({ path: '.artifacts/evidence/proof-' + i + '.png', fullPage: true })
  }
} finally {
  await browser.close()
}
