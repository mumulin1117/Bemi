import { observations } from './review-notes.mjs'
import { chromium } from 'playwright'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const read = (file) => JSON.parse(readFileSync(file))
const boards = read('handover/01-设计/design.json').boards
const screens = { ...read('.artifacts/screens.json'), ...read('.artifacts/pair.json') }
const folder = '.artifacts/evidence'
const client = await chromium.launch({ channel: 'chrome' })
const page = await client.newPage()
const lines = []
const cards = []
const warnings = {
  60: '连接中瞬态未独立截获',
  65: '麦克风连接中瞬态未截获',
  66: '未实测麦克风发言',
  201: '未实测公开频道发言',
  200: '发送中瞬态未截获',
  132: '无可用真实录音设备',
  133: '录音取消未实测',
  134: '实际录音预览未实测',
  153: '未实测系统全部授权',
  162: '未进行 Apple 沙盒交易',
  192: '未取得 Apple 无邮箱登录态'
}
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const shell = `<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bemi · 逐页对照</title>
<style>body{max-width:1050px;margin:0 auto;padding:0 24px 60px;background:#f6f5f8;color:#151419;font:16px/1.6 system-ui}
h1,h2{letter-spacing:-.035em}header{position:sticky;top:0;padding:14px 0;background:#f6f5f8;display:flex;gap:12px;align-items:center;z-index:1;border-bottom:1px solid #ddd}
input,select{background:white;padding:10px 14px;border:1px solid #ddd;border-radius:10px;min-width:0}
article{padding:22px;background:white;margin:24px 0;border-radius:20px;scroll-margin:90px}
figure{margin:0;min-width:0}figure div{aspect-ratio:390/844;overflow:auto;border:1px solid #ddd;background:#faf9ff}
figcaption{color:#593496;margin-bottom:6px}section{display:grid;grid-template-columns:1fr 1fr;gap:18px;max-width:800px;margin:auto}img{width:100%;display:block}figure:first-child img{margin-top:-12.3076923%}strong{color:#784211}a{color:#5b338a}p{margin:6px 0 16px}small{color:#61478a}</style>
<h1>Bemi · 逐页对照</h1><p>164 张设计，${Object.keys(screens).length} 个编号有 Web 客户端截图。左侧去掉 48 px 编号栏，长图可滚动。右侧取 390 × 844 英文视口，部分长页面附另一滚动位置。未采集的状态保留空位。差异率排除顶部 54 px，其余区域任一 RGB 通道差值超过 32 计入，包含时间、动态内容、底栏及布局差异。数值不代表验收结论。</p>
<p>另见 <a href="sim-15.png">iPhone 15 模拟器</a> 和 <a href="sim-SE.png">SE 模拟器</a> 的印尼语实拍截图。</p>
<header><b>画板</b><input id="query" placeholder="编号或标题"><select id="kind"><option value="">全部</option><option value="yes">已有截图</option><option value="no">待实测</option></select><span id="count"></span></header>`
writeFileSync(folder + '/compare.html', shell)
await page.goto(pathToFileURL(resolve(folder + '/compare.html')).href)
for (const b of boards) {
  const id = String(b.num).padStart(3, '0')
  const file = 'screens/' + id + '.png'
  const design = '../../handover/01-设计/屏幕/' + id + '.png'
  const item = screens[id]
  let rate = '—'
  let note = warnings[b.num] || '缺少真实双端视频设备，未取得对应通话画面'
  if (item) {
    if (!existsSync(folder + '/' + file)) throw Error(file)
    const value = await page.evaluate(
      async ({ design, file }) => {
        async function pixels(src, offset) {
          const img = new Image()
          img.src = src
          await img.decode()
          const c = document.createElement('canvas')
          c.width = 390
          c.height = 790
          const ctx = c.getContext('2d')
          ctx.drawImage(img, 0, -54 - offset)
          return ctx.getImageData(0, 0, 390, 790).data
        }
        const a = await pixels(design, 48)
        const b = await pixels(file, 0)
        let changed = 0
        for (let i = 0; i < a.length; i += 4) {
          if (
            Math.abs(a[i] - b[i]) > 32 ||
            Math.abs(a[i + 1] - b[i + 1]) > 32 ||
            Math.abs(a[i + 2] - b[i + 2]) > 32
          )
            changed++
        }
        return ((100 * changed) / 390 / 790).toFixed(1)
      },
      {
        design: 'data:image/png;base64,' + readFileSync(folder + '/' + design).toString('base64'),
        file: 'data:image/png;base64,' + readFileSync(folder + '/' + file).toString('base64')
      }
    )
    if (item.scroll && !existsSync(folder + '/screens/' + id + '-scroll.png'))
      throw Error('缺少滚动截图 ' + id)
    rate = value + '%'
    note =
      [
        item.note,
        observations.get(b.num),
        item.scroll ? '另有滚动位置截图' : '',
        b.h > 844 ? '长页仅比较首屏' : '',
        item.width > 390 ? '存在横向溢出' : '',
        item.small ? '需复核 ' + item.small + ' 个小尺寸文字按钮的实际热区' : ''
      ]
        .filter(Boolean)
        .join('，') || '已采集，控件位置、文案与数据差异待人工签核'
  }
  lines.push(
    '|[' +
      id +
      '](../handover/01-设计/屏幕/' +
      id +
      '.png)|' +
      b.title +
      '|' +
      (item ? item.screen : '未采集') +
      '|' +
      rate +
      '|' +
      note +
      '|'
  )
  cards.push(`<article id="b${id}" data-ready="${item ? 'yes' : 'no'}"><h2>${id}　${escape(b.title)}</h2>
 <p>${item ? '首屏差异 ' + rate : '<strong>未采集</strong>'}　${escape(note)}</p>
 ${item?.scroll ? '<a href="screens/' + id + '-scroll.png">查看滚动位置截图</a>' : ''}
 <section><figure><figcaption>交接画板 · ${b.w} × ${b.h}</figcaption><div><img loading="lazy" src="${design}"></div></figure>
 <figure><figcaption>客户端 · ${item?.screen || '待验证'}</figcaption><div>${item ? '<img loading="lazy" src="' + file + '">' : ''}</div></figure></section></article>`)
}
await client.close()
writeFileSync(
  folder + '/compare.html',
  shell +
    cards.join('\n') +
    `<script>
 function filter(){let total=0;for(const card of document.querySelectorAll('article')){
 card.hidden=!card.querySelector('h2').textContent.includes(query.value)||(kind.value&&kind.value!==card.dataset.ready);if(!card.hidden)total++}
 count.textContent=total+' / 164'}
 query.oninput=kind.onchange=filter;filter()
</script></html>`
)
writeFileSync(
  'docs/逐页验收.md',
  '# Bemi 画板对照记录\n\n164 个编号，' +
    Object.keys(screens).length +
    ' 个有 Web 首屏，未覆盖的画面不计通过。运行 `node scripts/compare.mjs` 生成本地 `.artifacts/evidence/compare.html`。测量口径为 390 × 844 英文视口，忽略交接图顶栏与系统区域，RGB 任一通道相差超过 32 计入。差异包含真实资料、图标、键盘、安全区、动态内容、语言及冻结要求覆盖原型的部分。比例不能代表交互通过率。已按分组并排复核，表内记录可见差异。滚动截图仅补充另一位置。未逐一签核每个点击热区和四状态。\n\n|编号|画板状态|客户端页面|首屏像素差异|记录|\n|---|---|---|---|---|\n' +
    lines.join('\n') +
    '\n'
)
console.log(
  '画板',
  lines.length,
  '有截图',
  Object.keys(screens).length,
  '缺少',
  lines.length - Object.keys(screens).length
)
