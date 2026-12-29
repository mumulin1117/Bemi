// 把本次 Vite 构建的程序、样式、字体和交接素材写进一个签名资源。
// 原生只加载此文件，接口和信令仍使用配置的服务地址。
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import assert from 'node:assert/strict'
const root = 'Web/dist/'
const read = (name) => readFileSync(root + name, 'utf8')
const mime = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.js': 'text/javascript'
}
function inline(path) {
  const type = mime[extname(path)]
  assert.ok(type, path)
  return 'data:' + type + ';base64,' + readFileSync(root + path).toString('base64')
}
const media = { '/pitch.js': inline('pitch.js') }
for (const folder of ['images', 'audio', 'rules']) {
  for (const name of readdirSync(root + folder, { recursive: true })) {
    if (!mime[extname(name)]) continue
    const file = folder + '/' + name
    media['/' + file] = inline(file)
  }
}
const html = read('index.html')
const js = read(html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1])
const css = read(html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1])
const styles = css.replace(/\.\.\/(fonts\/[\w.-]+\.woff2)/g, (_, path) => inline(path))
assert.ok(!styles.includes('../fonts/'))
const code = js.replace(/<\/script/gi, '<\\/script')
const page = html
  .replace(
    /<script [^>]+><\/script>/,
    () =>
      '<script type="module">window.bemiAssets=' + JSON.stringify(media) + ';\n' + code + '</script>'
  )
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + styles + '</style>')
assert.ok(page.includes('window.bemiAssets=') && page.includes('<style>'))
writeFileSync(root + 'Bemi.html', page)
console.log('已打包', Object.keys(media).length, '份资源及页面、程序与字体')
