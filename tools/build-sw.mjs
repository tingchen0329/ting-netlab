/* 產生 sw.js：把網站檔案清單與內容雜湊寫進去，任何檔案有變動就會是新版本。
   用法：node tools/build-sw.mjs        重新產生
         node tools/build-sw.mjs --check 檢查 sw.js 是否為最新（CI 使用） */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
/* 音檔只收 music.mp3，資料夾裡的原始音檔不會被放進網站 */
const files = readdirSync(root).filter(f => /\.(html|css|js|woff2|png|svg|webmanifest)$|^music\.mp3$/.test(f) && f !== 'sw.js').sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(new URL(f, root)));
const out = `'use strict';
/* 自動產生，請勿手動修改。修改網站後執行：node tools/build-sw.mjs */
const CACHE = 'netlab-${hash.digest('hex').slice(0, 12)}';
const FILES = ${JSON.stringify(files)};
const base = new URL('./', location);

addEventListener('install', e => {
  /* 略過瀏覽器的 HTTP 快取，確保同一版本的檔案彼此一致；任何一個失敗就整批放棄 */
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(new URL(f, base), { cache: 'reload' })))));
});
addEventListener('activate', e => {
  /* 同一個 github.io 帳號的其他網站共用快取空間，只清理自己的舊版本 */
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('netlab-') && n !== CACHE).map(n => caches.delete(n)))).then(() => clients.claim()));
});
addEventListener('message', e => { if (e.data === 'skip') skipWaiting(); });
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const name = u.pathname.slice(base.pathname.length) || 'index.html';
  if (!FILES.includes(name)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(new URL(name, base))).then(r => (r ? slice(e.request, r) : fetch(e.request))));
});
/* 播放音樂時，瀏覽器會分段要求檔案（Range）。Safari 只接受 206 分段回應，所以從快取切出要求的範圍 */
async function slice(q, r) {
  const m = /^bytes=(\\d+)-(\\d*)$/.exec(q.headers.get('range') || '');
  if (!m) return r;
  const b = await r.blob(), from = +m[1], to = Math.min(m[2] ? +m[2] : Infinity, b.size - 1);
  if (from > to) return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + b.size } });
  return new Response(b.slice(from, to + 1), { status: 206, headers: { 'content-type': r.headers.get('content-type'), 'accept-ranges': 'bytes', 'content-length': to - from + 1, 'content-range': 'bytes ' + from + '-' + to + '/' + b.size } });
}
`;
const target = new URL('sw.js', root);
if (process.argv.includes('--check')) {
  let now = ''; try { now = readFileSync(target, 'utf8'); } catch { /* 檔案不存在視為過期 */ }
  if (now !== out) { console.error('sw.js 不是最新版本，請執行 node tools/build-sw.mjs'); process.exit(1); }
  console.log('sw.js 是最新版本');
} else { writeFileSync(target, out); console.log(`已產生 sw.js（${files.length} 個檔案）`); }
