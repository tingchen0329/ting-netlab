/* 瀏覽器回歸測試：用本機 Chrome／Edge 的 DevTools 協定實際操作網站，不需要安裝任何套件。
   用法：node tests/ui.mjs [分組]
   分組：lessons（每課每一步）、labs（每個實驗照解答輸入）、exams（每種模擬考）、misc（其他頁面、離線、惡意輸入）、
         music（背景音樂的播放、關閉、記住設定與離線播放）、stress（快速切換頁面、連點、亂打指令、改變視窗大小）
   不指定分組時，各組同時執行。找不到瀏覽器時，用環境變數 CHROME 指定路徑。 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url)), only = process.argv[2], shots = process.env.SHOTS || '';
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/opt/pw-browsers/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
if (!CHROME) { console.error('找不到 Chrome 或 Edge，請設定環境變數 CHROME'); process.exit(1); }
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const wait = ms => new Promise(r => setTimeout(r, ms));

function serve() {
  const s = createServer((q, r) => {
    const f = normalize(join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')));
    if (!f.startsWith(normalize(root)) || !TYPE[extname(f)] || !existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': TYPE[extname(f)] }).end(readFileSync(f));
  });
  return new Promise(ok => s.listen(0, '127.0.0.1', () => ok(s)));
}

/* 每一組使用自己的瀏覽器與全新的設定檔，彼此不影響，也不碰使用者的 Chrome 資料 */
async function open(name, { w, h, mobile, dark }) {
  const dir = mkdtempSync(join(tmpdir(), 'netlab-ui-')), p = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--enable-unsafe-swiftshader', ...(process.platform === 'linux' ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
  const pf = join(dir, 'DevToolsActivePort');
  for (let i = 0; !existsSync(pf); i++) { if (i > 200) throw new Error('瀏覽器沒有啟動'); await wait(100); }
  /* 連接埠檔案出現時，除錯連線不一定已經就緒，所以要重試到真的連得上 */
  let t;
  for (let i = 0; !t; i++) {
    const port = readFileSync(pf, 'utf8').split('\n')[0];
    t = await fetch(`http://127.0.0.1:${port}/json/list`).then(x => x.json()).then(x => x.find(y => y.type === 'page')).catch(() => null);
    if (!t) { if (i > 100) throw new Error('連不上瀏覽器的除錯連線'); await wait(100); }
  }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const pend = new Map(), errors = [];
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id) { const x = pend.get(d.id); pend.delete(d.id); d.error ? x.no(new Error(d.error.message)) : x.ok(d.result); return; }
    if (d.method === 'Runtime.exceptionThrown') { const e = d.params.exceptionDetails; errors.push(e.exception?.description || e.text); }
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push('console: ' + d.params.args.map(a => a.value ?? a.description).join(' '));
    /* Chrome 直接開檔時一律不載入 manifest，只是主控台訊息，不影響使用 */
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && !(/^file:/.test(d.params.entry.url || '') && /manifest/.test(d.params.entry.text + d.params.entry.url))) errors.push('log: ' + d.params.entry.text + ' ' + (d.params.entry.url || ''));
  };
  const send = (method, params = {}) => new Promise((ok, no) => { pend.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (fn, ...a) => {
    const r = await send('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  await Promise.all(['Runtime', 'Log', 'Page', 'Network'].map(d => send(d + '.enable')));
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!mobile });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }] });
  const shot = async n => { if (shots) writeFileSync(join(shots, `${name}-${n}.png`), Buffer.from((await send('Page.captureScreenshot')).data, 'base64')); };
  const until = async (fn, what, ms = 20000) => { const t0 = Date.now(); while (!await run(fn).catch(() => false)) { if (Date.now() - t0 > ms) throw new Error('等不到：' + what); await wait(60); } };
  const go = async url => { await send('Page.navigate', { url }); await until(() => document.readyState === 'complete' && !!window.NL && !!NL.store && !!document.querySelector('main h1'), '頁面載入'); };
  /* 換 # 不會重新載入頁面，先到空白頁才是真正的重新開啟 */
  const blank = async () => { await send('Page.navigate', { url: 'about:blank' }); await until(() => location.href === 'about:blank', '空白頁'); };
  const close = async () => { await send('Browser.close').catch(() => {}); ws.close(); await new Promise(ok => { if (p.exitCode !== null) ok(); else { p.once('exit', ok); setTimeout(ok, 4000); } }); await wait(200); try { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch { /* 暫存檔稍後由系統清除 */ } };
  return { send, run, until, go, blank, close, errors, shot };
}

/* 版面檢查：不可橫向溢出、按鈕要夠大、圖示按鈕要有名稱 */
const layout = () => {
  const out = [], W = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > W + 1) {
    const e = [...document.querySelectorAll('main *')].find(x => x.getBoundingClientRect().right > W + 1 && !x.closest('.scroll,.out,pre,.labels,.stage,.tabs,.chips,.dots'));
    out.push(`橫向溢出 ${document.documentElement.scrollWidth}>${W} ${e ? e.tagName + '.' + e.className : ''}`);
  }
  for (const b of document.querySelectorAll('main button, main a.btn, nav a')) {
    const r = b.getBoundingClientRect(); if (!r.width) continue;
    if (!(b.textContent.trim() || b.getAttribute('aria-label'))) out.push('按鈕沒有名稱 ' + b.outerHTML.slice(0, 80));
    if (r.height < 24) out.push(`按鈕太矮 ${Math.round(r.height)} ${b.textContent.trim().slice(0, 12)}`);
  }
  const ids = [...document.querySelectorAll('[id]')].map(e => e.id), dup = ids.find((x, i) => ids.indexOf(x) !== i); if (dup) out.push('重複 id ' + dup);
  if (document.querySelectorAll('main h1').length !== 1) out.push('h1 數量不是 1');
  if (/undefined|\[object Object\]|NaN/.test(document.querySelector('main').innerText)) out.push('畫面出現 undefined／NaN');
  return out;
};

const GROUPS = {
  /* 每一課：走完每一步、切換每個指令分頁、作答小測驗、完成課程 */
  async lessons(b, base, bad, size) {
    const all = await b.run(() => NL.lessons.map(l => l.id)), ids = all.filter((_, i) => i % 2 === (size === 'm' ? 1 : 0));
    for (const id of ids) {
      await b.run(x => { location.hash = 'lesson-' + x; }, id);
      await b.until(`() => { const l = NL.lessons.find(x => x.id === '${id}'); return document.querySelector('main h1')?.textContent === l.t && !!document.querySelector('#stage canvas'); }`, id + ' 3D 場景');
      const r = await b.run(async id => {
        const out = [], l = NL.lessons.find(x => x.id === id), tick = () => new Promise(r => setTimeout(r, 25)), $ = s => document.querySelector(s);
        for (let i = 0; i < l.steps.length; i++) {
          if ($('#txt h2').textContent !== l.steps[i][0].replace(/<[^>]+>/g, '')) out.push(`${id} 第 ${i + 1} 步標題不符`);
          await tick(); const tbl = $('#tbl');
          const want = l.steps.slice(0, i + 1).reduce((a, s) => (s[2] && 'tbl' in s[2] ? s[2].tbl : a), undefined);
          if (want && tbl.hidden) out.push(`${id} 第 ${i + 1} 步表格沒有顯示`);
          if (want === null && !tbl.hidden) out.push(`${id} 第 ${i + 1} 步表格沒有收起`);
          if (i < l.steps.length - 1) $('#next').click();
        }
        for (const t of document.querySelectorAll('[data-t]')) { t.click(); if ($('#cli').textContent !== l.cli[t.dataset.t] || t.getAttribute('aria-selected') !== 'true') out.push(id + ' 指令分頁 ' + t.dataset.t); }
        if (document.querySelectorAll('[data-t]').length !== Object.keys(l.cli).length) out.push(id + ' 有指令沒有對應的分頁');
        for (const q of [...document.querySelectorAll('[data-q]')].map(e => e.dataset.q)) {
          const n = NL.byId.get(q).n; for (let k = 0; k < n; k++) $(`[data-q="${q}"] [data-o="${k}"]`).click();
          if (n > 1) $(`[data-q="${q}"] [data-ok]`).click();
          if (!/答對了/.test($(`[data-q="${q}"] .exp`)?.textContent || '')) out.push(id + ' 測驗判定 ' + q);
        }
        return out;
      }, id);
      bad.push(...r, ...(await b.run(layout)).map(x => id + ' ' + x));
      if (['cable', 'aiops', 'patch', 'dnsrec', 'edge'].includes(id)) await b.shot(id);
      await b.run(() => document.querySelector('#fin').click());
      if (!await b.run(x => !!NL.store.s.done[x], id)) bad.push(id + ' 完成沒有記錄');
    }
    return ids.length + ' 課';
  },
  /* 每個實驗：把參考解答一行一行打進終端機，必須全部完成；重新整理後進度還在 */
  async labs(b, base, bad) {
    const ids = await b.run(() => NL.labs.map(l => l.id));
    for (const id of ids) {
      await b.run(x => { location.hash = 'lab-' + x; }, id);
      await b.until(`() => document.querySelector('main h1')?.textContent === NL.labs.find(l => l.id === '${id}').t && !!document.querySelector('#stage canvas')`, id);
      const r = await b.run(id => {
        const out = [], d = NL.labs.find(l => l.id === id), $ = s => document.querySelector(s), type = v => { $('#cmd').value = v; $('#form').requestSubmit(); };
        for (const [dev, t] of Object.entries(d.sol)) { $(`[data-d="${dev}"]`).click(); t.split('\n').forEach(type); }
        if (!$('.winbox')) out.push(`${id} 照解答做完沒有過關：${$('#cnt').textContent}`);
        const pcs = Object.keys(d.devs).filter(n => d.devs[n].kind === 'pc');
        for (const p of pcs) { $(`[data-d="${p}"]`).click(); type('ipconfig'); type('ping 999.1.1.1'); type('<img src=x onerror=window.__x=1>'); }
        if (window.__x || $('.out img')) out.push(id + ' 終端機沒有跳脫 HTML');
        return out;
      }, id);
      bad.push(...r, ...(await b.run(layout)).map(x => id + ' ' + x));
      if (['nat', 'ospfts'].includes(id)) await b.shot(id);
    }
    await b.go(base + '#lab-nat');
    if (!await b.run(() => !!document.querySelector('.winbox'))) bad.push('重新整理後實驗進度消失');
    return ids.length + ' 個實驗';
  },
  /* 每種模擬考的每個題數：抽題數量正確、全部答對得 100 分；另測練習模式與逾時交卷 */
  async exams(b, base, bad) {
    const n = await b.run(async () => {
      const out = [], $ = s => document.querySelector(s), tick = () => new Promise(r => setTimeout(r, 20)); let k = 0;
      const start = async (id, size, p) => { location.hash = 'exams'; await tick(); await tick(); $(`[data-x="${id}"][data-n="${size}"]${p ? '[data-p]' : ':not([data-p])'}`).click(); await tick(); if ($('#dlg').open) { $('#dlgy').click(); await tick(); } await tick(); };
      for (const e of NL.exams) for (const size of e.sizes) {
        await start(e.id, size); k++;
        const x = NL.store.ls.get('netlab.exam');
        if (!x || x.qs.length !== size) { out.push(`${e.id} ${size} 題，實際 ${x && x.qs.length}`); continue; }
        if (new Set(x.qs.map(q => q.id)).size !== size) out.push(e.id + ' 抽到重複題目');
        for (const [d, w] of Object.entries(e.w)) { const c = x.qs.filter(q => NL.byId.get(q.id).d === d).length, want = size * w / 100, pool = NL.bank.filter(q => q.d === d && !(e.noPro && q.p)).length; if (Math.abs(c - want) >= 1 && pool > want) out.push(`${e.id} ${size} 題 ${d} 比重 ${c}，應為 ${want}`); }
        for (let i = 0; i < size; i++) { const q = $('[data-q]').dataset.q; for (let j = 0; j < NL.byId.get(q).n; j++) $(`[data-o="${j}"]`).click(); if (i < size - 1) $('#en').click(); }
        $('#en').click(); await tick(); $('#dlgy').click(); await tick(); await tick();
        if (!/^100/.test($('.score')?.textContent || '')) out.push(`${e.id} ${size} 題全對卻得到 ${$('.score')?.textContent}`);
      }
      await start('ccna', 20, true); $('[data-o]').click(); if (NL.byId.get($('[data-q]').dataset.q).n > 1) $('[data-ok]').click(); if (!$('.exp')) out.push('練習模式沒有立即顯示解析');
      await start('ccna', 20); const x = NL.store.ls.get('netlab.exam'); location.hash = 'home'; await tick(); await tick();
      return { out, k, x };
    });
    bad.push(...n.out);
    await b.run(x => { x.end = Date.now() - 1000; localStorage.setItem('netlab.exam', JSON.stringify(x)); }, n.x);
    await b.blank(); await b.go(base + '#exam');
    if (!await b.run(() => /^0/.test(document.querySelector('.score')?.textContent || ''))) bad.push('逾時的測驗沒有自動交卷');
    bad.push(...(await b.run(layout)).map(x => '成績頁 ' + x));
    return n.k + ' 份考卷';
  },
  /* 其他頁面、深色模式、損壞與惡意資料、離線開啟 */
  async misc(b, base, bad) {
    for (const h of ['home', 'labs', 'exams', 'review', 'tools', 'map']) {
      await b.run(x => { location.hash = x; }, h); await wait(350);
      bad.push(...(await b.run(layout)).map(x => h + ' ' + x)); await b.shot(h);
    }
    bad.push(...await b.run(async () => {
      const out = [], $ = s => document.querySelector(s), tick = () => new Promise(r => setTimeout(r, 60));
      for (const h of ['lesson-nope', 'lab-nope', '__proto__', 'constructor', '%3Cimg%20src=x%20onerror=window.__x=1%3E']) { location.hash = h; await tick(); if (!$('main h1')) out.push('錯誤網址沒有回到有效頁面 ' + h); }
      for (const a of document.querySelectorAll('a[target=_blank]')) if (!/noopener/.test(a.rel) || !a.href.startsWith('https://')) out.push('外部連結不安全 ' + a.href);
      location.hash = 'tools'; await tick(); $('#gs').value = 'mcp'; $('#gs').oninput(); if (!$('#gl dt')) out.push('名詞搜尋沒有結果');
      $('#sip').value = '<img src=x onerror=window.__x=1>'; $('#sip').oninput();
      location.hash = 'home'; await tick(); $('#ls').value = '雙工'; $('#ls').oninput(); if (!/找到/.test($('#lr').textContent)) out.push('課程搜尋沒有結果'); $('#ls').value = '<b>'; $('#ls').oninput();
      const links = [...document.querySelectorAll('main a[href^="#"]')].map(a => a.getAttribute('href').slice(1)).filter(h => /^lesson-/.test(h) && !NL.lessons.some(l => l.id === h.slice(7))); if (links.length) out.push('站內連結失效 ' + links);
      if (window.__x) out.push('惡意輸入被執行');
      return out;
    }));
    await b.run(() => { localStorage.setItem('netlab.v1', '{"done":[1],"wrong":{"x":null},"hist":[null,{"e":"<img>"}],"pref":7}'); localStorage.setItem('netlab.exam', '{"id":"ccna","qs":[{"id":"zz"}]}'); localStorage.setItem('netlab.lab.nat', '{"R1":{"c":[["",["ip route x"]],[1,2]]},"ISP":"x"}'); });
    for (const h of ['home', 'exam', 'lab-nat']) { await b.blank(); await b.go(base + '#' + h); }
    /* 離線：Service Worker 就緒後切斷網路，重新開啟並進入一課 */
    await b.blank(); await b.go(base);
    await b.until(() => /已就緒/.test(document.querySelector('#pwas')?.textContent || ''), '離線內容就緒', 30000);
    await b.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    const before = b.errors.length;
    await b.blank(); await b.go(base + '#lesson-cable');
    await b.until(() => !!document.querySelector('#stage canvas'), '離線 3D 場景');
    if (b.errors.length > before) bad.push('離線時有錯誤 ' + b.errors.slice(before)); await b.shot('offline');
    /* 解壓縮後直接開啟檔案（file:）也要能用 */
    await b.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await b.blank(); await b.go(pathToFileURL(join(root, 'index.html')).href);
    if (!await b.run(() => /下載的檔案/.test(document.querySelector('#pwas').textContent))) bad.push('file: 模式的離線說明不正確');
    await b.run(() => { document.querySelector('.news').parentElement.scrollIntoView(); }); await b.shot('news');
    await b.run(() => { location.hash = 'tools'; }); await wait(300); await b.run(() => { [...document.querySelectorAll('h2')].find(h => h.textContent === '產品與版本近況').scrollIntoView(); }); await b.shot('gear');
    await b.run(() => { location.hash = 'lesson-mgmt'; }); await b.until(() => !!document.querySelector('#stage canvas'), 'file: 模式的 3D 場景');
    return '6 個頁面、惡意資料、離線與直接開檔';
  },
  /* 背景音樂：預設開啟、點畫面後播放、按鈕可關閉並記住、切到背景時暫停 */
  async music(b, base, bad) {
    const click = async sel => {
      const p = await b.run(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel);
      for (const type of ['mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
    };
    const is = (s, what) => b.until(`() => document.querySelector('#bgm').dataset.s === '${s}'`, '音樂：' + what);
    const hide = v => b.run(v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    if (await b.run(() => document.querySelector('#bgm').dataset.s === 'off')) bad.push('音樂預設不是開啟');
    await click('main h1'); await is('on', '點畫面後播放');
    await hide(true); await is('wait', '切到背景時暫停');
    await hide(false); await is('on', '回到前景時繼續');
    await click('#bgm'); await is('off', '按鈕關閉');
    await b.blank(); await b.go(base); await click('main h1'); await wait(300);
    if (await b.run(() => document.querySelector('#bgm').dataset.s !== 'off')) bad.push('關閉音樂後，重新開啟又播放了');
    await click('#bgm'); await is('on', '按鈕重新開啟');
    for (let i = 0; i < 7; i++) await click('#bgm');
    await wait(600); await is('off', '連點後的狀態正確');
    /* 離線時從快取播放；跳到結尾前，確認分段讀取與循環播放正常 */
    await b.until(() => /已就緒/.test(document.querySelector('#pwas')?.textContent || ''), '離線內容就緒', 30000);
    await b.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await b.blank(); await b.go(base); await click('#bgm'); await b.until(() => !NL.music.audio.paused && NL.music.audio.currentTime > 0, '離線播放');
    await b.run(() => { const a = NL.music.audio; a.currentTime = a.duration - 1; });
    await b.until(() => { const a = NL.music.audio; return !a.paused && a.currentTime > 0.2 && a.currentTime < 5; }, '音樂循環播放');
    const [status, size, secs] = await b.run(async () => { const r = await fetch('music.mp3', { headers: { range: 'bytes=100-199' } }); return [r.status, (await r.blob()).size, NL.music.audio.duration]; });
    if (status !== 206 || size !== 100) bad.push(`音樂分段讀取異常 ${status} ${size}`);
    return `曲長 ${Math.round(secs)} 秒`;
  },
  /* 不穩定的 bug 多半來自時機：場景還沒載入就換頁、連點、輸入到一半離開 */
  async stress(b, base, bad, size) {
    const k = await b.run(async start => {
      let seed = start; const R = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n, wait = ms => new Promise(r => setTimeout(r, ms)), $$ = s => [...document.querySelectorAll(s)];
      const pages = ['home', 'labs', 'exams', 'review', 'tools', 'map', 'exam', ...NL.lessons.map(l => 'lesson-' + l.id), ...NL.labs.map(l => 'lab-' + l.id)], W = 'show ip route nat ping 10.1.1.1 conf t interface g0/1 no shutdown exit end ? do vlan 10 router ospf 1'.split(' ');
      const t0 = performance.now(); let n = 0;
      while (performance.now() - t0 < 13000) {
        location.hash = pages[R(pages.length)]; await wait([0, 0, 5, 40, 150][R(5)]); n++;
        for (let i = R(6); i > 0; i--) {
          const B = $$('main button:not([disabled]):not(#wipe):not(#bkd), dialog[open] button'), x = B[R(B.length || 1)]; if (x && x.isConnected) x.click();
          const c = document.querySelector('#cmd'); if (c) { c.value = Array.from({ length: 1 + R(5) }, () => W[R(W.length)]).join(' '); document.querySelector('#form').requestSubmit(); }
          if (R(4) === 0) await wait(R(30));
        }
        /* 上一頁：先走兩步再退一步，避免退出網站 */
        if (R(12) === 0) { location.hash = 'labs'; location.hash = 'tools'; history.back(); }
      }
      for (const d of $$('dialog[open]')) d.close();
      return n;
    }, size === 'm' ? 20261228 : 771);
    for (const [w, h] of size === 'm' ? [[320, 568], [375, 812]] : [[844, 390], [1920, 1080]]) for (const p of ['home', 'lesson-client', 'lab-nat', 'tools', 'exams']) {
      await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 900 });
      await b.run(x => { location.hash = x; }, p); await wait(200); bad.push(...(await b.run(layout)).map(x => `${w}x${h} ${p} ${x}`));
    }
    await b.run(() => { location.hash = 'lesson-osi'; }); await b.until(() => !!document.querySelector('#stage canvas') && !!document.querySelector('#stage .lb'), '壓力測試後 3D 場景仍正常');
    return k + ' 次換頁、2 種螢幕';
  }
};

const VIEW = { d: { w: 1280, h: 800 }, m: { w: 375, h: 812, mobile: true, dark: true } };
const JOBS = [['lessons', 'd'], ['lessons', 'm'], ['labs', 'd'], ['exams', 'm'], ['misc', 'd'], ['misc', 'm'], ['music', 'd'], ['music', 'm'], ['stress', 'd'], ['stress', 'm']].filter(j => !only || j[0] === only);
const server = await serve(), base = `http://127.0.0.1:${server.address().port}/`;
let failed = 0;
await Promise.all(JOBS.map(async ([g, v]) => {
  const t0 = Date.now(), bad = [], name = g + (v === 'd' ? '（電腦）' : '（手機、深色）'); let b, note = '';
  try { b = await open(g + '-' + v, VIEW[v]); await b.go(base); note = await GROUPS[g](b, base, bad, v); bad.push(...b.errors); } catch (e) { bad.push('中斷：' + e.message, ...(b ? b.errors : [])); } finally { if (b) await b.close(); }
  failed += bad.length; console.log(`${bad.length ? 'FAIL' : '通過'} ${name} ${note} ${((Date.now() - t0) / 1000).toFixed(1)} 秒`); for (const x of [...new Set(bad)].slice(0, 25)) console.log('   ', x);
}));
server.close(); console.log('瀏覽器測試問題數', failed); process.exit(failed ? 1 : 0);
