'use strict';
/* 自動產生，請勿手動修改。修改網站後執行：node tools/build-sw.mjs */
const CACHE = 'netlab-d2fdba7ff6c5';
const FILES = ["app.js","catalog.js","explain.js","guide.js","icon-180.png","icon-192.png","icon-512.png","icon-mask-512.png","icon.svg","index.html","inter.woff2","labs.js","lessons-adv.js","lessons-ccna.js","lessons-core.js","lessons-field.js","lessons-start.js","lessons-wifi.js","lessons-wired.js","manifest.webmanifest","music.js","music.mp3","outfit.woff2","pwa.js","questions.js","reference.js","scene.js","sim.js","store.js","style.css","three.min.js"];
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
  const m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.get('range') || '');
  if (!m) return r;
  const b = await r.blob(), from = +m[1], to = Math.min(m[2] ? +m[2] : Infinity, b.size - 1);
  if (from > to) return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + b.size } });
  return new Response(b.slice(from, to + 1), { status: 206, headers: { 'content-type': r.headers.get('content-type'), 'accept-ranges': 'bytes', 'content-length': to - from + 1, 'content-range': 'bytes ' + from + '-' + to + '/' + b.size } });
}
