import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Package the real production app, including its event handlers, as one offline file.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist/client');
const flat = process.argv.includes('--atlas');
const mime = { '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.mp3':'audio/mpeg', '.wav':'audio/wav', '.woff':'font/woff', '.woff2':'font/woff2' };
const assets = {};
function collect(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes:true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) collect(file);
    else if (mime[path.extname(file)]) {
      const key = '/' + path.relative(dist, file).split(path.sep).join('/');
      assets[key] = `data:${mime[path.extname(file)]};base64,${fs.readFileSync(file).toString('base64')}`;
    }
  }
}
collect(dist);
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const jsPath = html.match(/<script[^>]+src="([^"]+)"[^>]*><\/script>/)[1];
const cssPath = html.match(/<link[^>]+href="([^"]+\.css)"[^>]*>/)[1];
let js = fs.readFileSync(path.join(dist, jsPath), 'utf8');
let css = fs.readFileSync(path.join(dist, cssPath), 'utf8');
js = js.replace(/(["'])(\/(?:images|audio|assets)\/[^"'\n]+)\1/g, (match, quote, url) => {
  if (!assets[url]) throw new Error(`Missing asset: ${url}`);
  return `__bemiAsset(${JSON.stringify(url)})`;
});
js = js.replace(/`\/(?:images|audio|assets)\/[^`]+`/g, literal => {
  if (!literal.includes('${') && !assets[literal.slice(1, -1)]) throw new Error(`Missing asset: ${literal}`);
  return `__bemiAsset(${literal})`;
});
css = css.replace(/url\(([^)]+)\)/g, (match, raw) => {
  const url = raw.trim().replace(/^["']|["']$/g, '');
  if (url.startsWith('data:') || url.startsWith('#')) return match;
  if (!assets[url]) throw new Error(`Missing CSS asset: ${url}`);
  return `url("${assets[url]}")`;
});
// file:// frames have the opaque origin "null", which is not a valid targetOrigin.
js = js.replace(/,location\.origin\)/g, ',location.origin==="null"?"*":location.origin)');
js = js.replace(/href:["`]\/["`]/g, 'href:location.pathname');
if (flat) {
  // Default to the overview while preserving per-frame URLs and the phone link.
  if (!js.includes('new URLSearchParams(location.search)')) throw new Error('Atlas entry point not found');
  js = js.replaceAll('new URLSearchParams(location.search)', 'new URLSearchParams(location.search||"?view=atlas")');
  js = js.replace(/(?:window\.)?location\.search/g, '(window.__bemiQuery??location.search)');
  const frameSource = /src:`\?atlas=\$\{([^}]+)\}`/g;
  if (!frameSource.test(js)) throw new Error('Atlas frame source not found');
  frameSource.lastIndex = 0;
  js = js.replace(frameSource, (_, id) => `srcDoc:__bemiFrame(${id})`);
  js = js.replaceAll('href:location.pathname', 'href:location.pathname+"?view=phone"');
  css += '\n.atlas-grid{display:flex;flex-wrap:nowrap;align-items:flex-start;gap:24px;width:max-content}.atlas-tile{flex:none}.atlas-board{width:max-content;min-width:100%;box-sizing:border-box}.atlas-toolbar,.atlas-nav{position:sticky;left:0;max-width:100vw;box-sizing:border-box}.atlas-section-heading{width:calc(100vw - 64px);position:sticky;left:32px}\n';
}
let prelude = `const __bemiAssets=${JSON.stringify(assets)};const __bemiAsset=p=>__bemiAssets[p]||p;\n`;
if (flat) {
  // srcdoc inherits the parent origin, including for offline file:// opening.
  // Frames share the asset map and cached script/style blobs instead of rereading
  // the multi-megabyte HTML file for every screen.
  const frameCode = 'const __bemiAssets=parent.__bemiAssets;const __bemiAsset=p=>__bemiAssets[p]||p;const __bemiFrame=parent.__bemiFrame;\n' + js;
  prelude += `window.__bemiAssets=__bemiAssets;\nconst __bemiJs=URL.createObjectURL(new Blob([${JSON.stringify(frameCode)}],{type:'text/javascript'}));\nconst __bemiCss=URL.createObjectURL(new Blob([${JSON.stringify(css)}],{type:'text/css'}));\nfunction __bemiFrame(id){return '<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="'+__bemiCss+'"></head><body><div id="root"></div><script>window.__bemiQuery='+JSON.stringify('?atlas='+id)+';<'+ '/script><script type="module" src="'+__bemiJs+'"><'+'/script></body></html>';}window.__bemiFrame=__bemiFrame;\n`;
}
html = html.replace(/<script[^>]+src="[^"]+"[^>]*><\/script>/, () => `<script type="module">${(prelude + js).replace(/<\/script/gi, '<\\/script')}</script>`);
html = html.replace(/<link[^>]+href="[^"]+\.css"[^>]*>/, () => `<style>${css}</style>`);
html = html.replace(/<title>.*?<\/title>/, `<title>Bemi · ${flat ? '平铺可交互原型' : '可交互原型'}</title>`);
const output = path.join(root, 'exports', flat ? 'Bemi-平铺可交互原型.html' : 'Bemi-可交互原型.html');
fs.mkdirSync(path.dirname(output), { recursive:true });
fs.writeFileSync(output, html);
console.log(JSON.stringify({ output, bytes:Buffer.byteLength(html), embeddedAssets:Object.keys(assets).length }));
