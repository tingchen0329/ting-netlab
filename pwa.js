'use strict';
/* 離線與安裝：只在 GitHub Pages 版載入。用下載的檔案直接開啟時（file:），不需要 Service Worker。 */
{
  const local = location.protocol === 'file:', can = 'serviceWorker' in navigator && !local;
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let state = local ? 'file' : can ? 'load' : 'none', prompt = null, box = null, asked = false;
  const TEXT = {
    file: '你正在用下載的檔案開啟，整個網站都在這台裝置上，不需要網路。',
    load: '正在下載離線內容，完成後沒有網路也能開啟。',
    ready: '離線內容已就緒。關掉網路後，用同一個網址就能開啟全部課程、實驗與模擬考。',
    none: '這個瀏覽器不支援離線功能。請改用 Chrome、Edge 或 Safari，或下載 ZIP 後直接開啟 index.html。',
    fail: '離線內容沒有下載完成。請用 Chrome、Edge 或 Safari 開啟這個網址；App 內建的瀏覽器可能不支援離線。'
  };
  const render = e => {
    box = e || box; if (!box || !box.isConnected) return;
    box.innerHTML = '<h2>離線使用</h2><p id="pwas" role="status"></p><p id="pwah" class="mut"></p><div><button class="btn pri" id="pwai" hidden>安裝到這台裝置</button></div>';
    box.querySelector('#pwas').textContent = TEXT[state];
    const hint = box.querySelector('#pwah'), b = box.querySelector('#pwai');
    if (installed()) hint.textContent = '已安裝成 App。';
    else if (local || !can) hint.textContent = '';
    else if (prompt) { b.hidden = false; b.onclick = async () => { const p = prompt; prompt = null; p.prompt(); await p.userChoice; render(); }; } else hint.textContent = ios ? '安裝到主畫面：用 Safari 開啟，按「分享」，再選「加入主畫面」。安裝後的 App 與 Safari 分開存放進度，可用下方的備份碼搬移。' : '安裝成 App：打開瀏覽器選單，選「安裝」或「加到主畫面」。';
  };
  const set = s => { state = s; render(); };
  const offer = w => {
    if (document.getElementById('up')) return;
    const d = document.createElement('div'), t = document.createElement('span'), b = document.createElement('button');
    d.id = 'up'; d.setAttribute('role', 'status'); t.textContent = '有新版本'; b.className = 'btn pri'; b.textContent = '更新';
    b.onclick = () => { asked = true; b.disabled = true; w.postMessage('skip'); };
    d.append(t, b); document.body.append(d);
  };
  NL.pwa = { render };
  if (can) {
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; render(); });
    addEventListener('appinstalled', () => { prompt = null; render(); });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
    /* 已有啟用中的離線版本就是就緒；第一次下載到一半重新整理時，只看狀態事件會漏掉 */
    navigator.serviceWorker.ready.then(() => set('ready'));
    navigator.serviceWorker.register('sw.js').then(r => {
      const watch = w => { if (!w) return; const f = () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); if (w.state === 'activated') set('ready'); if (w.state === 'redundant' && state === 'load') set('fail'); }; w.addEventListener('statechange', f); f(); };
      watch(r.installing); watch(r.waiting);
      r.addEventListener('updatefound', () => watch(r.installing));
      /* 長時間開著的分頁，回到前景時檢查新版本 */
      document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.onLine) r.update().catch(() => {}); });
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    }, () => set('fail'));
  }
}
