'use strict';
/* 介面與路由。每個頁面是一個函式，由最下方的 route() 依網址 # 後面的文字呼叫：
     home 首頁、lesson 課程、labs／lab 實驗室、exams／exam／result 模擬考、review 複習、map 考綱對照、tools 工具
   資料來自 lessons-*.js、guide.js、questions.js、labs.js、reference.js；進度由 store.js 保存。
   安全原則：使用者輸入與讀入的資料一律用 textContent 或 esc() 輸出。 */
{
  /* ---------- 共用小工具 ---------- */
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('#main'), S = NL.store, F = NL.F;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  const TRACKS = NL.tracks;
  const lessonOf = id => NL.lessons.find(l => l.id === id), labOf = id => NL.labs.find(l => l.id === id);
  /* 隨機排列，不改動原陣列 */
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* 秒數 → 分:秒 */
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;
  const short = t => t.split('：')[0]; /* 課名取冒號前面的部分 */
  const smoothTo = e => e.scrollIntoView({ behavior: NL.reduced.matches ? 'auto' : 'smooth' });
  let leave = null, toastT = 0; /* leave：離開目前頁面時要做的清理 */

  /* 畫面下方的短暫訊息 */
  const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); };
  NL.toast = toast;
  /* 確認視窗，回傳 Promise<true／false> */
  const ask = (t, p, yes) => new Promise(done => {
    const d = $('#dlg'); $('#dlgt').textContent = t; $('#dlgp').textContent = p; $('#dlgy').textContent = yes;
    const end = v => { d.onclose = null; d.close(); done(v); };
    $('#dlgy').onclick = () => end(true); $('#dlgn').onclick = () => end(false); d.onclose = () => done(false);
    d.showModal();
  });
  const copy = async t => { try { await navigator.clipboard.writeText(t); toast('已複製'); } catch { toast('瀏覽器不允許複製，請手動選取'); } };
  /* 選單「複習」旁的待複習題數 */
  const badge = () => { const n = S.due().length, e = $('#due'); e.hidden = !n; e.textContent = n > 99 ? '99+' : n; };

  /* ---------- 名詞解釋 ---------- */
  /* 名詞 → 解釋。一筆資料可以有好幾種寫法，例如「DR／BDR」。容易和其他意思混淆的縮寫不自動加連結 */
  const TERMS = new Map(), SKIP = new Set(['MX', 'PTR', 'MAP']);
  for (const [name, text, alias] of [...NL.basics, ...NL.terms]) for (const k of [...name.split('／'), alias]) if (k && !SKIP.has(k) && !TERMS.has(k)) TERMS.set(k, [name, text]);
  TERMS.set('trunk', TERMS.get('Trunk'));
  const TERM = new RegExp([...TERMS.keys()].sort((a, b) => b.length - a.length).map(k => { const e = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return (/^\w/.test(k) ? '(?<![\\w-])' : '') + e + (/\w$/.test(k) ? '(?![\\w-])' : ''); }).join('|'), 'g');
  /* 把元素裡第一次出現的名詞換成可以點的按鈕；seen 記錄這一區已經標過的名詞 */
  function gloss(root, seen = new Set()) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = []; while (walk.nextNode()) list.push(walk.currentNode);
    for (const n of list) {
      if (n.parentElement.closest('code,a,button,h1,h2,h3')) continue;
      const text = n.data, out = document.createDocumentFragment(); let at = 0;
      for (const m of text.matchAll(TERM)) {
        const d = TERMS.get(m[0]); if (seen.has(d[0])) continue; seen.add(d[0]);
        const b = document.createElement('button'); b.type = 'button'; b.className = 'word'; b.textContent = m[0]; b.setAttribute('aria-expanded', 'false');
        out.append(text.slice(at, m.index), b); at = m.index + m[0].length;
      }
      if (at) { out.append(text.slice(at)); n.replaceWith(out); }
    }
  }
  /* 點名詞顯示解釋；點其他地方、捲動或按 Esc 關閉 */
  const tip = document.createElement('div'); tip.id = 'tip'; tip.hidden = true; tip.setAttribute('role', 'status'); document.body.append(tip);
  let tipOf = null;
  const closeTip = () => { if (!tipOf) return; tipOf.setAttribute('aria-expanded', 'false'); tipOf = null; tip.hidden = true; };
  function openTip(b) {
    const [name, text] = TERMS.get(b.textContent), r = b.getBoundingClientRect(), t = document.createElement('b'), p = document.createElement('p');
    t.textContent = name; p.textContent = text; tip.replaceChildren(t, p); tip.hidden = false; tipOf = b; b.setAttribute('aria-expanded', 'true');
    const w = tip.offsetWidth, h = tip.offsetHeight, below = r.bottom + 8 + h < innerHeight;
    tip.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, r.left)) + 'px'; tip.style.top = Math.max(8, below ? r.bottom + 8 : r.top - h - 8) + 'px';
  }
  document.addEventListener('click', e => { const b = e.target.closest('.word'), same = b && b === tipOf; closeTip(); if (b && !same) openTip(b); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeTip(); });
  addEventListener('scroll', closeTip, { passive: true });

  /* ---------- 新手路線 ---------- */
  /* 路線項目 {kind, id} 的名稱、網址、是否完成 */
  const KIND = {
    lesson: x => ({ t: lessonOf(x.id).t, tag: lessonOf(x.id).min + ' 分鐘', href: '#lesson-' + x.id, done: !!S.s.done[x.id] }),
    lab: x => ({ t: labOf(x.id).t, tag: '實驗', href: '#lab-' + x.id, done: !!S.s.labs[x.id] }),
    exam: x => { const e = NL.exams.find(y => y.id === x.id); return { t: e.t, tag: `測驗，${e.pass} 分過關`, href: '#exams', done: S.s.hist.some(h => h.e === x.id && h.s >= e.pass) }; }
  };
  const item = x => KIND[x.kind](x), PATH = NL.path.flatMap(p => p.items);
  /* 做完某一課或實驗後的下一步：在新手路線裡就照路線走，否則照原本的課程順序 */
  function after(kind, id) {
    const k = PATH.findIndex(x => x.kind === kind && x.id === id);
    if (k >= 0 && k < PATH.length - 1 && !PATH.every(x => item(x).done)) return item(PATH[k + 1]);
    const all = kind === 'lab' ? NL.labs : NL.lessons, nx = all[all.findIndex(x => x.id === id) + 1];
    return nx ? item({ kind, id: nx.id }) : { t: '模擬考', href: '#exams' };
  }
  /* 首頁主要按鈕：上次沒看完的課 → 路線上第一個沒完成的 → 任何沒完成的課 */
  function todo() {
    const last = S.s.pref.last; if (last && !S.s.done[last]) return item({ kind: 'lesson', id: last });
    const x = PATH.find(y => !item(y).done) || NL.lessons.filter(l => !S.s.done[l.id]).map(l => ({ kind: 'lesson', id: l.id }))[0];
    return x ? item(x) : { t: '模擬考', href: '#exams' };
  }

  /* 備份與還原視窗 */
  function backup() {
    const d = $('#bk'), x = $('#bkx'), msg = t => { $('#bkm').textContent = t; };
    x.value = S.backup(); $('#bkf').value = ''; msg('');
    $('#bkq').onclick = () => d.close(); $('#bkc').onclick = () => copy(x.value);
    $('#bkd').onclick = () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([S.backup()], { type: 'application/json' })); a.href = u; a.download = 'netlab-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
    $('#bkf').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > 3e5) { msg('檔案太大，這不是本站的備份檔。'); return; } x.value = await f.text(); msg('已讀取檔案，按「還原」套用。'); };
    $('#bki').onclick = () => { if (!S.restore(x.value)) { msg('備份碼不正確。請確認有完整複製，開頭是 {"app":"netlab"。'); return; } d.close(); badge(); home(); toast('進度已還原'); };
    d.showModal();
  }

  /* ---------- 3D 舞台：全站共用一個 WebGL 畫布 ---------- */
  let stage = null, seq = 0; /* seq：每次換頁加 1，讓晚到的載入結果作廢 */
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.append(s); });
  /* 第一次需要 3D 時才下載；網路中斷造成的失敗不記住，換頁時會再試一次 */
  let loading = null;
  const ready = () => (loading ||= script('three.min.js').then(() => script('scene.js')).catch(e => { loading = null; throw e; }));
  /* 把舞台放進 host 並載入場景 def，完成後呼叫 then(stage) */
  async function mount(host, def, then) {
    const my = ++seq;
    if (!stage) host.innerHTML = '<p class="msg">3D 場景載入中…</p>';
    try { await ready(); } catch { /* 下方統一處理 */ }
    if (my !== seq || !host.isConnected) return;
    const no = () => { host.innerHTML = '<p class="msg">這個瀏覽器無法顯示 3D 畫面。<br>文字教學、實驗室與測驗仍可正常使用。</p>'; };
    if (!NL.Stage) return no();
    if (!stage) { host.textContent = ''; stage = NL.stage = new NL.Stage(host); /* 掛在 NL 上供測試使用 */ if (!stage.ok) return no(); } else { if (!stage.ok) return no(); stage.unload(); stage.move(host); }
    stage.load(def); then(stage);
  }

  /* ---------- 首頁 ---------- */
  /* 首頁的 3D 場景，點標籤可以跳到對應的學習路線 */
  const HERO = {
    bare: true, az: -0.5, el: 0.6,
    nodes: {
      i1: ['step', -2.7, 2.7, '', { arg: [0.5, 'w'], port: 0.7 }], i2: ['step', 2.7, 2.7, '', { arg: [1.2, 'w'], port: 1.4 }], i3: ['step', 2.7, -2.7, '', { arg: [2.2, 'w'], port: 2.4 }], i4: ['step', -2.7, -2.7, '', { arg: [1.5, 'w'], port: 1.7 }],
      a: ['pc', -3.6, 2.5, '網路基礎', { y: 0.5, go: 'base' }], a2: ['switch', -1.9, 3.3, '', { y: 0.5, scale: 0.75 }],
      b: ['router', 2.3, 2.4, 'Cisco 有線', { y: 1.2, go: 'ccnp' }], b2: ['fw', 3.9, 3.6, '', { y: 1.2, scale: 0.6 }],
      c: ['ap', 2.6, -2.4, 'Cisco 無線', { y: 2.2, go: 'cwl' }], c2: ['wlc', 3.7, -3.7, '', { y: 2.2, scale: 0.8 }], c3: ['cloud', 1.6, -4, '', { y: 2.4, scale: 0.7 }],
      d: ['ap', -3.3, -2.3, 'Aruba', { y: 1.5, go: 'asw' }], d2: ['cx', -2.2, -3.4, '', { y: 1.5, scale: 0.8 }]
    },
    links: 'i1~i2 i2~i3 i1~i4 i4~i3',
    steps: [['', '', {}, [F('i1~i2', '', 'o'), F('i2~i3', '', 'o'), F('i1~i4', '', 'b'), F('i4~i3', '', 'b')]]]
  };
  /* 搜尋索引：標題、說明、重點與指令 */
  const INDEX = new Map(NL.lessons.map(l => [l.id, [l.t, l.hook, l.exam || '', TRACKS[l.track][0], ...l.steps.flatMap(x => [x[0], x[1]]), ...l.keys, ...Object.values(l.cli)].join(' ').replace(/<[^>]+>/g, '').toLowerCase()]));
  /* 新手路線區塊：每一關可以展開，預設打開目前這一關 */
  function pathHtml() {
    const now = NL.path.findIndex(p => p.items.some(x => !item(x).done));
    return `<section class="band pale stackv" id="path"><h2>新手路線</h2><p class="hook">完全沒學過網路，照順序走就對了。每一關都有課程和動手做的實驗；已經有基礎的話，可以直接往下選課程。</p><ol class="stages">${NL.path.map((p, i) => {
      const L = p.items.map(item), n = L.filter(x => x.done).length;
      return `<li class="${n === L.length ? 'done' : i === now ? 'now' : ''}"><details ${i === now ? 'open' : ''}><summary><span class="dot">${n === L.length ? TICK : i + 1}</span><span><b>${p.t}</b><small>${p.d}</small></span><span class="mut sm">${n} / ${L.length}</span></summary><ul>${L.map(x => `<li><a href="${x.href}" class="${x.done ? 'done' : ''}"><i>${x.done ? TICK : ''}</i><span>${x.t}</span><small>${x.done ? '已完成' : x.tag}</small></a></li>`).join('')}</ul></details></li>`;
    }).join('')}</ol></section>`;
  }
  function home() {
    const s = S.s, n = Object.keys(s.done).length, next = todo();
    main.innerHTML = `<section class="sky band hero"><div class="stackv"><h1>網路工程師養成模擬器</h1><p>跟著 3D 封包動畫，學會 Cisco 與 Aruba 的有線和無線網路。每課都有動畫、指令、小測驗與官方文件，學完就到實驗室動手做。</p>
      <div class="row"><a class="btn pri" href="${next.href}">${n || s.pref.last ? '繼續' : '開始第一課'}：${short(next.t)}</a><a class="btn" href="#labs">進入實驗室</a>${NL.pwa ? '<button class="btn" id="off">離線使用</button>' : ''}</div>
      <dl class="figs">${[[n + ' / ' + NL.lessons.length, '課完成'], [Object.keys(s.labs).length + ' / ' + NL.labs.length, '個實驗完成'], [S.due().length, '題待複習']].map(x => `<div><dt>${x[1]}</dt><dd>${x[0]}</dd></div>`).join('')}</dl></div>
      <div class="stage" id="stage"></div></section>
      ${pathHtml()}
      <section class="band"><h2 style="margin-bottom:14px">全部課程</h2><div class="find"><label class="fld">搜尋課程<input id="ls" type="search" maxlength="40" autocomplete="off" placeholder="例如 VLAN、FlexConnect、ClearPass"></label><div class="chips scroll" role="group" aria-label="跳到學習路線">${Object.entries(TRACKS).map(([k, t]) => `<button type="button" data-g="${k}">${t[3]}</button>`).join('')}</div></div><p id="lr" class="mut" role="status"></p>
      ${Object.entries(TRACKS).map(([k, [t, d, c]]) => { const L = NL.lessons.filter(l => l.track === k); return `<div class="track" id="t-${k}" style="--c:${c}"><header><h2>${t}</h2><span class="mut">${L.filter(l => s.done[l.id]).length} / ${L.length} 課</span><p>${d}</p></header><ol class="path">${L.map((l, i) => `<li data-l="${l.id}"><a href="#lesson-${l.id}" class="${s.done[l.id] ? 'done' : ''}"><span class="dot">${s.done[l.id] ? TICK : i + 1}</span><b>${l.t}</b><small>${s.done[l.id] ? '已完成' : l.min + ' 分鐘'}</small></a></li>`).join('')}</ol></div>`; }).join('')}</section>
      <section class="band stackv"><h2>最近更新</h2><ul class="news">${NL.news.slice(0, 5).map(([d, t, x, h, k]) => `<li><time datetime="${d}">${d.replaceAll('-', '/')}</time><div><b>${t}</b><p>${x}</p><p class="sm"><a href="#${h}">看站內說明</a><a href="${NL.docs[k][1]}" target="_blank" rel="noopener noreferrer">官方公告</a></p></div></li>`).join('')}</ul></section>
      <section class="band pale stackv"><div class="row" style="justify-content:space-between"><h2>證照與考試資訊</h2><a class="btn" href="#map">考綱對照表</a></div><div class="scroll"><table class="stack"><thead><tr><th>證照<th>考試<th>形式<th>重點</tr></thead><tbody>${NL.certs.map(r => `<tr>${r.map((c, i) => `<td data-l="${['證照', '考試', '形式', '重點'][i]}">${i ? c : `<b>${c}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="sm mut">${NL.checked}查核。報名前請再確認官網：${['x-ccna', 'x-encor', 'x-aidoo', 'x-acp'].map(k => `<a href="${NL.docs[k][1]}" target="_blank" rel="noopener noreferrer">${NL.docs[k][0]}</a>`).join('、')}。本站題目皆為自編練習，與 Cisco、HPE 無關，也不是真實考題。</p></section>
      <section class="band row" style="justify-content:space-between"><p class="mut">進度保存在這個瀏覽器。</p><span class="row"><button class="link" id="bak">備份與還原進度</button><button class="link" id="wipe">清除所有學習進度</button></span>
      <p class="sm mut" style="flex-basis:100%">背景音樂：<a href="https://freemusicarchive.org/music/fretbound/acoustic-background-music/uplifting-acoustic-guitar-and-piano/" target="_blank" rel="noopener noreferrer">Uplifting Acoustic Guitar And Piano</a>，作者 Music for Creators，採用 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> 授權，已調整音量、剪去結尾空白並重新壓縮。</p></section>`;
    if (NL.pwa) { const e = document.createElement('section'); e.className = 'band stackv'; e.id = 'pwa'; main.lastElementChild.before(e); NL.pwa.render(e); $('#off').onclick = () => smoothTo(e); }
    $('#bak').onclick = backup;
    const jump = k => smoothTo($('#t-' + k));
    $('.chips').onclick = e => { if (e.target.dataset.g) jump(e.target.dataset.g); };
    $('#ls').oninput = () => {
      const v = $('#ls').value.trim().toLowerCase(), hit = new Set(NL.lessons.filter(l => !v || INDEX.get(l.id).includes(v)).map(l => l.id));
      $$('.path [data-l]').forEach(e => { e.hidden = !hit.has(e.dataset.l); });
      $$('.track').forEach(e => { e.hidden = !$('[data-l]:not([hidden])', e); });
      $('#lr').textContent = !v ? '' : hit.size ? `找到 ${hit.size} 課` : '找不到，換個關鍵字試試，例如 OSPF 或漫遊。';
    };
    $('#wipe').onclick = async () => { if (await ask('清除所有學習進度？', '課程、實驗、錯題與考試紀錄都會刪除，無法復原。', '全部清除')) { S.reset(); badge(); home(); toast('已清除'); } };
    mount($('#stage'), HERO, st => { st.onPick = jump; st.speed = 1; st.play(!NL.reduced.matches); st.go(0); });
  }

  /* ---------- 題目元件（課程測驗、練習、複習共用） ---------- */
  /* 一題的作答狀態：ord 選項顯示順序、sel 已選、shown 是否已公布答案 */
  const qState = q => ({ id: q.id, ord: shuffle(q.o.map((_, i) => i)), sel: [], shown: false });
  /* 題庫的正確選項都排在最前面 n 個，所以選到的都小於 n 才算對 */
  const right = x => { const q = NL.byId.get(x.id); return x.sel.length === q.n && x.sel.every(i => i < q.n); };
  /* 一題的 HTML；instant 為 true 時，複選題會有「確認答案」按鈕 */
  function qHtml(x, head, instant) {
    const q = NL.byId.get(x.id), multi = q.n > 1;
    return `<div class="q ${multi ? 'multi' : ''}" data-q="${x.id}">${head || ''}<p class="t">${esc(q.q)}</p><div class="opt">${x.ord.map(i => { const on = x.sel.includes(i), c = !x.shown ? '' : i < q.n ? 'good' : on ? 'wrong' : ''; return `<button type="button" data-o="${i}" class="${c}" aria-pressed="${on}" ${x.shown ? 'disabled' : ''}><i aria-hidden="true">${c === 'good' ? '✓' : c === 'wrong' ? '✕' : on ? '✓' : ''}</i><span>${esc(q.o[i])}${x.shown ? `<span class="sm"><b>${i < q.n ? '（正確答案）' : on ? '（你的選擇）' : ''}</b></span>` : ''}</span></button>`; }).join('')}</div>
      ${instant && multi && !x.shown ? `<div><button type="button" class="btn" data-ok ${x.sel.length ? '' : 'disabled'}>確認答案</button></div>` : ''}
      ${x.shown ? `<div class="exp" role="status"><b>${right(x) ? '答對了。' : '答錯了。'}</b>${esc(q.x)} ${lessonOf(q.l) ? `<a href="#lesson-${q.l}">看課程：${lessonOf(q.l).t.split('：')[0]}</a>` : ''}</div>` : ''}</div>`;
  }
  /* 選或取消選項；單選題會取代原本的選擇 */
  const pick = (x, i) => { const q = NL.byId.get(x.id); if (q.n === 1) x.sel = [i]; else x.sel = x.sel.includes(i) ? x.sel.filter(k => k !== i) : [...x.sel, i]; };
  /* 立即顯示答案的題組；每答完一題呼叫 onEach(全部題目) */
  function drill(box, list, onEach) {
    const draw = (x, el, focus) => { const t = document.createElement('div'); t.innerHTML = qHtml(x, '', true); el.replaceWith(t.firstElementChild); if (focus !== undefined) { const b = $(`[data-q="${x.id}"] ${x.shown ? 'a' : `[data-o="${focus}"]`}`, box); if (b) b.focus({ preventScroll: true }); } };
    box.innerHTML = list.map(x => qHtml(x, '', true)).join('');
    box.onclick = e => {
      const el = e.target.closest('[data-q]'), b = e.target.closest('button'); if (!el || !b) return;
      const x = list.find(k => k.id === el.dataset.q); if (!x || x.shown) return;
      if (b.dataset.o) { pick(x, +b.dataset.o); if (NL.byId.get(x.id).n === 1) x.shown = true; } else if ('ok' in b.dataset) x.shown = true;
      if (x.shown) { S.answer(x.id, right(x)); badge(); }
      draw(x, el, b.dataset.o || x.sel[0]);
      if (x.shown && onEach) onEach(list);
    };
  }

  /* ---------- 課程頁 ---------- */
  /* 名稱對照：指令分頁的代號 → 顯示文字 */
  const TABS = [['ios', 'Cisco'], ['cx', 'Aruba'], ['old', 'ArubaOS-Switch'], ['win', 'Windows'], ['mac', 'macOS'], ['lin', 'Linux'], ['yml', 'Ansible'], ['py', 'Python']];
  /* 動畫旁白：封包現在從哪裡到哪裡、帶著什麼 */
  function caption(v) {
    if (v.phase === 'idle') return '<p class="mut">這一步沒有封包動畫，請看文字說明與圖上的標示。</p>';
    const more = v.items.length - 3;
    return `<p><b class="no">${v.no} / ${v.of}</b>${v.items.slice(0, 3).map(x => `<span class="hop${x.drop ? ' bad' : ''}"><i style="background:${x.color}"></i>${esc(x.from === x.to ? x.from : x.from + ' → ' + x.to)}${x.text ? '：' + esc(x.text) : ''}${x.drop ? '（會被丟棄）' : ''}</span>`).join('')}${more > 0 ? `<span class="mut">還有 ${more} 個</span>` : ''}</p>${v.layers.length ? `<p class="lay"><span class="mut">封包由外到內：</span>${v.layers.map(x => `<span><i style="background:${x.color}"></i>${esc(x.text)}</span>`).join('')}</p>` : ''}`;
  }
  function lesson(id) {
    const l = lessonOf(id); if (!l) return home();
    const nx = after('lesson', id), pr = S.s.pref, tabs = TABS.filter(t => l.cli[t[0]]), pre = NL.pre[id] || [];
    const labs = [...new Set([l.lab, ...NL.labs.filter(x => x.lesson === id).map(x => x.id)])].filter(Boolean).map(labOf);
    if (l.track === 'asw' || l.track === 'awl') tabs.sort((a, b) => (a[0] === 'cx' ? -1 : b[0] === 'cx' ? 1 : 0));
    let i = 0, tab = tabs[0][0], n = l.steps.length, held = false; /* held：逐站停正停在某一站 */
    pr.last = id; S.save();
    main.innerHTML = `<section class="band stackv" data-head><p class="crumb"><a href="#home">課程</a><span class="mut">${TRACKS[l.track][0]}${l.exam ? '・' + l.exam : ''}</span></p><h1>${l.t}</h1><p class="hook">${l.hook}</p>${pre.length ? `<p class="sm pre"><span class="mut">先學會：</span>${pre.map(p => `<a href="#lesson-${p}">${short(lessonOf(p).t)}</a>${S.s.done[p] ? '（完成）' : ''}`).join('、')}</p>` : ''}</section>
      <section class="learn"><div class="view"><div class="stage" id="stage"></div><div class="cap" id="cap"></div><div class="ctl"><button class="btn" id="prev">上一步</button><button class="btn" id="play" aria-label="暫停動畫">暫停</button><button class="btn pri" id="next">下一步</button></div></div>
      <div class="say"><ol class="dots" aria-label="教學步驟">${l.steps.map((s, j) => `<li><button data-s="${j}" aria-label="第 ${j + 1} 步：${s[0]}"></button></li>`).join('')}</ol><div class="txt" aria-live="polite" id="txt"></div><div class="mini" id="tbl" hidden></div>
      <div class="sub" style="padding:0"><button id="again" title="從頭播放這一步的動畫">重播</button><button id="hop" aria-pressed="${pr.hop}" title="封包每到一台設備就停下來，按「繼續」再走">逐站停</button><button id="auto" aria-pressed="${pr.auto}" title="播完自動進到下一步">自動下一步</button><button id="speed" title="切換動畫快慢">速度 ${pr.speed}×</button><button data-v="left" aria-label="向左旋轉">↺</button><button data-v="right" aria-label="向右旋轉">↻</button><button data-v="in" aria-label="放大">＋</button><button data-v="out" aria-label="縮小">－</button><button data-v="reset">重設視角</button></div></div></section>
      <section class="band duo"><div class="stackv"><h2>考試與工作重點</h2><ul class="pts">${l.keys.map(x => `<li>${x}</li>`).join('')}</ul></div><div class="stackv"><h2>新手常犯的錯</h2><ul class="pts">${l.traps.map(x => `<li>${x}</li>`).join('')}</ul></div></section>
      <section class="band pale stackv"><h2>實際指令</h2><p class="sm mut">灰色小字是每一行的作用，按「複製」只會複製指令。</p><div class="code"><div class="bar"><div class="tl" role="tablist" aria-label="平台">${tabs.map(t => `<button role="tab" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><button id="why" aria-pressed="${pr.tips}">說明</button><button id="cp">複製</button></div><pre id="cli" tabindex="0"></pre></div></section>
      <section class="band stackv"><h2>小測驗</h2><div class="quiz" id="quiz"></div></section>
      <section class="band stackv" style="padding-top:0"><h2>官方文件</h2><ul class="pts">${l.src.map(k => `<li><a href="${NL.docs[k][1]}" target="_blank" rel="noopener noreferrer">${NL.docs[k][0]}</a></li>`).join('')}</ul></section>
      <section class="band pale row"><button class="btn pri" id="fin">${S.s.done[id] ? '下一步' : '完成，下一步'}：${short(nx.t)}</button>${labs.map(x => `<a class="btn" href="#lab-${x.id}">動手做：${x.t}</a>`).join('')}${l.more ? `<a class="btn" href="#${l.more[0]}">${l.more[1]}</a>` : ''}</section>`;
    /* 指令區：每行一個 <span class="ln">，說明放在 <i>，複製時不會帶到 */
    const cli = () => {
      $('#cli').replaceChildren(...l.cli[tab].split('\n').map(x => { const e = document.createElement('span'), t = pr.tips && NL.explain(x); e.className = 'ln'; e.textContent = x; if (t) { const i = document.createElement('i'); i.textContent = t; e.append(i); } return e; }));
      $$('[data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab));
    };
    /* 顯示第 j 步；quiet 為 true 時只更新文字，不動場景 */
    const show = (j, quiet) => {
      i = Math.max(0, Math.min(n - 1, j));
      $('#txt').innerHTML = `<h2>${l.steps[i][0]}</h2><p style="margin-top:8px">${l.steps[i][1]}</p>`; closeTip(); gloss($('#txt'));
      $$('.dots button').forEach((b, x) => { b.className = x === i ? 'on' : x < i ? 'was' : ''; if (x === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      $('#prev').disabled = !i; $('#next').textContent = i === n - 1 ? '看重點' : '下一步';
      if (held) { held = false; playing(true); } /* 停在某一站時換步驟，新的步驟要直接開始播 */
      if (!quiet && stage && stage.def === scene) stage.go(i);
    };
    const go = d => { if (i + d >= n) { smoothTo($('.duo')); return; } show(i + d); const L = $('.learn'); if (innerWidth < 900 && Math.abs(L.getBoundingClientRect().top) > 8) smoothTo(L); };
    /* 播放或暫停；idle 是按鈕暫停時顯示的文字（逐站停時顯示「繼續」） */
    const playing = (on, idle = '播放') => { const b = $('#play'); b.textContent = on ? '暫停' : idle; b.setAttribute('aria-label', on ? '暫停動畫' : idle + '動畫'); held = false; if (stage) stage.play(on); };
    /* 步驟附帶的表格，例如 MAC 位址表 */
    const table = t => { const e = $('#tbl'); if (!e) return; e.hidden = !t; e.innerHTML = t ? `<b>${t.t}</b><div class="scroll"><table><thead><tr>${t.h.map(x => `<th>${x}`).join('')}</tr></thead><tbody>${t.r.length ? t.r.map(r => `<tr>${r.map(x => `<td>${x}`).join('')}</tr>`).join('') : `<tr><td colspan="${t.h.length}" class="mut">目前是空的</td></tr>`}</tbody></table></div>` : ''; };
    const scene = { ...l.scene, steps: l.steps };
    $('#prev').onclick = () => go(-1); $('#next').onclick = () => go(1);
    $('#play').onclick = () => playing(!(stage && stage.playing));
    $('.dots').onclick = e => { if (e.target.dataset.s) show(+e.target.dataset.s); };
    $('#again').onclick = () => { if (stage && stage.def === scene) { playing(true); stage.go(i); } };
    $('#hop').onclick = e => { pr.hop = !pr.hop; e.target.setAttribute('aria-pressed', pr.hop); S.save(); if (!(stage && stage.playing)) playing(true); };
    $('#auto').onclick = e => { pr.auto = !pr.auto; e.target.setAttribute('aria-pressed', pr.auto); S.save(); if (pr.auto) playing(true); };
    $('#speed').onclick = e => { pr.speed = { 1: 2, 2: 0.5, 0.5: 1 }[pr.speed]; e.target.textContent = `速度 ${pr.speed}×`; if (stage) stage.speed = pr.speed; S.save(); };
    $$('[data-v]').forEach(b => { b.onclick = () => stage && stage.view(b.dataset.v); });
    $('.bar').onclick = e => { if (e.target.dataset.t) { tab = e.target.dataset.t; cli(); } };
    $('#cp').onclick = () => copy(l.cli[tab]);
    $('#why').onclick = e => { pr.tips = !pr.tips; e.target.setAttribute('aria-pressed', pr.tips); S.save(); cli(); };
    $('#fin').onclick = () => { const first = S.done('done', id); if (first) toast('完成一課！'); location.hash = nx.href; };
    const key = e => { if (e.target.closest('input,select,textarea,[role=tablist],pre,dialog') || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight' && i < n - 1) show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); };
    document.addEventListener('keydown', key);
    leave = () => document.removeEventListener('keydown', key);
    drill($('#quiz'), shuffle(NL.bank.filter(q => q.l === id)).slice(0, 3).map(qState));
    gloss($('.duo')); cli(); show(0, true);
    mount($('#stage'), scene, st => { st.onTable = table; st.onSay = v => { const e = $('#cap'); if (e) e.innerHTML = caption(v); }; st.onHop = () => { if (pr.hop) { playing(false, '繼續'); held = true; } }; st.speed = pr.speed; st.onCycle = () => { if (!pr.auto || i >= n - 1) return false; show(i + 1); return true; }; playing(!NL.reduced.matches); st.go(i); });
  }

  /* ---------- 實驗室 ---------- */
  function labs() {
    main.innerHTML = `<section class="sky band stackv"><h1>CLI 實驗室</h1><p class="hook">在瀏覽器裡操作模擬的 Cisco 交換器、路由器、9800 無線控制器與 Aruba CX。你的設定會影響 ping 或 SSID 的結果，打錯也不會弄壞任何東西。</p>${S.s.done.cli ? '' : '<p>沒用過命令列？先花 9 分鐘看 <a href="#lesson-cli">第一次用命令列</a>。</p>'}</section>
      <section class="band"><ul class="list">${NL.labs.map(l => `<li class="two"><div><h3>${l.t}</h3><p>${l.goal}</p><p class="sm mut">${l.lv}・${l.os}・約 ${l.min} 分鐘${S.s.labs[l.id] ? '・<b>已完成</b>' : ''}</p></div><div><a class="btn ${S.s.labs[l.id] ? '' : 'pri'}" href="#lab-${l.id}">${S.s.labs[l.id] ? '再做一次' : '開始'}</a></div></li>`).join('')}</ul></section>`;
  }
  /* 單一實驗：左邊拓樸與任務，右邊終端機 */
  function lab(id) {
    const d = labOf(id); if (!d) return labs();
    const key = 'netlab.lab.' + id, names = Object.keys(d.devs);
    /* net 模擬網路、cur 目前設備、logs 各設備的畫面、hist 輸入過的指令、hp 目前翻到第幾筆、open 打開的提示 */
    let net = new NL.Lab(d, S.ls.get(key)), cur = names[0], logs = {}, hist = {}, hp = 0, open = new Set();
    const fresh = () => { logs = {}; hist = {}; for (const n of names) { hist[n] = []; logs[n] = [['', d.devs[n].kind === 'pc' ? `${n} 命令提示字元\n可用：ping <IP>、tracert <IP>、ipconfig、arp -a` : `${n} 主控台已連線。輸入 ? 看可用指令，指令可以縮寫。`]]; } };
    fresh();
    main.innerHTML = `<section class="band stackv" data-head><p class="crumb"><a href="#labs">實驗室</a><span class="mut">${d.lv}・${d.os}</span></p><h1>${d.t}</h1><p class="hook">${d.goal}</p></section>
      <section class="band lab" style="padding-top:0"><div class="stage" id="stage"></div><div class="stackv side"><h2>任務 <span id="cnt" class="mut"></span></h2><ol class="tasks" id="tasks"></ol><div id="win"></div>
      <details id="sol"><summary>看參考解答</summary><div class="stackv">${Object.entries(d.sol).map(([n, t]) => `<div><b>${n}</b><div class="code"><pre>${esc(t)}</pre></div></div>`).join('')}</div></details>
      <div class="row"><button class="link" id="rst">重設這個實驗</button><a href="#lesson-${d.lesson}">複習課程：${lessonOf(d.lesson).t.split('：')[0]}</a></div></div>
      <div class="term"><div class="tabs" role="tablist" aria-label="設備">${names.map(n => `<button role="tab" data-d="${n}">${n}</button>`).join('')}</div><p class="todo" id="todo"></p><div class="out" id="out" role="log" aria-label="終端機輸出" tabindex="0"></div>
      <form class="in" id="form"><label for="cmd" id="pr"></label><input id="cmd" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" maxlength="300" aria-label="輸入指令"></form>
      <div class="keys"><button type="button" id="tips" aria-pressed="${S.s.pref.tips}" title="每行指令後面顯示白話說明">白話</button><button type="button" data-k="?">? 查詢</button><button type="button" data-k="Tab">Tab 補齊</button><button type="button" data-k="ArrowUp" aria-label="上一筆指令">↑ 上一筆</button><button type="button" data-k="ArrowDown" aria-label="下一筆指令">↓</button></div></div></section>`;
    const out = $('#out'), cmd = $('#cmd'), dev = () => net.dev[cur];
    /* 輸出一行；c 是樣式：c 輸入的指令、e 錯誤、x 白話說明 */
    const line = (c, t) => { const e = document.createElement('div'); e.className = c; e.textContent = t; if (/^(Interface|Port|VLAN|Vlan|Address|Neighbor|Group| {3}Network| {21}P |C {5}|Codes)/m.test(t)) e.classList.add('wide'); out.append(e); };
    const print = (c, t) => { if (!t && c !== 'c') return; logs[cur].push([c, t]); if (logs[cur].length > 300) logs[cur].shift(); line(c, t); while (out.childElementCount > 300) out.firstElementChild.remove(); out.scrollTop = out.scrollHeight; };
    const prompt = () => { $('#pr').textContent = dev().prompt(); };
    /* 切換設備分頁 */
    const swap = n => { cur = n; hp = hist[n].length; $$('[data-d]').forEach(b => b.setAttribute('aria-selected', b.dataset.d === n)); out.textContent = ''; logs[n].forEach(x => line(...x)); out.scrollTop = out.scrollHeight; prompt(); };
    /* 檢查每個任務，全部完成就記錄進度 */
    const check = () => {
      const r = d.tasks.map(t => !!t[1](net)), all = r.every(Boolean);
      $('#todo').textContent = all ? '全部任務完成' : '任務：' + d.tasks[r.indexOf(false)][0];
      $('#cnt').textContent = `${r.filter(Boolean).length} / ${r.length}`;
      $('#tasks').innerHTML = d.tasks.map((t, i) => `<li class="${r[i] ? 'ok' : ''}"><i>${r[i] ? TICK : ''}</i><span>${t[0]}${r[i] ? '<span class="sm mut">（完成）</span>' : ''}</span>${t[2] && !r[i] ? `<details data-h="${i}" ${open.has(i) ? 'open' : ''}><summary>提示</summary><p>${esc(t[2])}</p></details>` : ''}</li>`).join('');
      const nxt = after('lab', id);
      $('#win').innerHTML = all ? `<div class="winbox"><h3>全部完成</h3><p>網路已經照需求運作。</p><div class="row"><a class="btn pri" href="${nxt.href}">下一步：${short(nxt.t)}</a></div></div>` : '';
      if (all && S.done('labs', id)) toast('實驗完成！');
      return r;
    };
    /* 依目前設定算出每條連線的通斷，顯示在 3D 圖上 */
    const links = () => { const o = {}; for (const [a, b] of net.wires) { const k = a.d + '-' + b.d, up = net.dev[a.d].kind === 'pc' ? net.dev[b.d].portUp(b.p) : net.dev[a.d].portUp(a.p); o[k] = o[k] === 'up' || up ? 'up' : 'down'; }
      /* 無線實驗：AP 有廣播 SSID，用戶的無線連線才會出現 */
      if (d.aps) { const w = Object.values(net.dev).find(x => x.os === 'wlc'); o['STA-AP1'] = net.ap(w, d.aps[0][1]).ssids.length ? 'up' : 'hide'; }
      return o; };
    const scene = { nodes: { ...Object.fromEntries(names.map(n => [n, [...d.pos[n], n + (d.devs[n].ip ? '\n' + d.devs[n].ip : '')]])), ...d.extra }, links: [...new Set(d.wires.map(w => w.split(' ').map(x => x.split(':')[0]).join('-'))), d.extraLinks || ''].join(' '), steps: [['', '', {}, []]] };
    const paint = () => { if (!stage || stage.def !== scene) return; scene.steps[0][2] = { links: links() }; };
    /* 執行一行指令：顯示結果 → 存檔 → 檢查任務 → 更新 3D 圖 */
    const run = text => {
      const t = text.trim(); print('c', dev().prompt() + ' ' + text);
      if (!t) return;
      if (hist[cur][hist[cur].length - 1] !== t) hist[cur].push(t); hp = hist[cur].length;
      if (t.endsWith('?')) { help(t.slice(0, -1)); return; }
      const r = dev().exec(t); print(r.err ? 'e' : '', r.out);
      const why = S.s.pref.tips && !r.err && r.said && NL.explain(r.said); if (why) print('x', (r.said.toLowerCase() !== t.toLowerCase().replace(/\s+/g, ' ') ? r.said + '：' : '') + why);
      S.ls.set(key, net.dump()); prompt(); check(); paint();
      if (stage && stage.def === scene) { if (r.net && r.path && r.path.length > 1) { const p = r.path.join('>'); stage.apply(stage.stateAt(0)); stage.shoot(r.ok ? [F(p, 'ping', 'o'), F([...r.path].reverse().join('>'), '回應', 'g')] : [F(p, 'ping', 'r', { drop: true })]); } else stage.go(0); }
    };
    const help = t => { const h = dev().help(t); print('', h.length ? h.map(x => '  ' + x[0].padEnd(24) + x[1]).join('\n') : '% 沒有符合的指令'); };
    /* 終端機的特殊鍵：? 查詢、Tab 補齊、上下鍵翻紀錄 */
    const special = k => {
      if (k === '?') { print('c', dev().prompt() + ' ' + cmd.value + '?'); help(cmd.value); } else if (k === 'Tab') cmd.value = dev().complete(cmd.value);
      else { const H = hist[cur]; hp = Math.max(0, Math.min(H.length, hp + (k === 'ArrowUp' ? -1 : 1))); cmd.value = H[hp] || ''; }
      cmd.focus(); cmd.setSelectionRange(cmd.value.length, cmd.value.length);
    };
    $('#form').onsubmit = e => { e.preventDefault(); const v = cmd.value; cmd.value = ''; run(v); };
    cmd.onkeydown = e => { if (e.isComposing) return; if (e.key === '?' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey && cmd.value)) { e.preventDefault(); special(e.key); } };
    /* 貼上多行設定時逐行執行 */
    cmd.onpaste = e => { const t = (e.clipboardData || { getData: () => '' }).getData('text'); if (/\n/.test(t.trim())) { e.preventDefault(); t.split(/\r?\n/).slice(0, 200).filter(x => x.trim()).forEach(run); } };
    $('#tips').onclick = e => { const p = S.s.pref; p.tips = !p.tips; e.target.setAttribute('aria-pressed', p.tips); S.save(); toast(p.tips ? '每行指令會附上白話說明' : '已關閉白話說明'); };
    $('.keys').onclick = e => { if (e.target.dataset.k) special(e.target.dataset.k); };
    $('.tabs').onclick = e => { if (e.target.dataset.d) { swap(e.target.dataset.d); cmd.focus({ preventScroll: true }); } };
    $('#tasks').addEventListener('toggle', e => { const h = e.target.dataset.h; if (h !== undefined) e.target.open ? open.add(+h) : open.delete(+h); }, true);
    $('#rst').onclick = async () => { if (!await ask('重設這個實驗？', '所有設備會回到初始設定。', '重設')) return; S.ls.del(key); net = new NL.Lab(d); fresh(); open.clear(); swap(names[0]); check(); paint(); if (stage && stage.def === scene) stage.go(0); toast('已重設'); };
    swap(cur); check();
    mount($('#stage'), scene, st => { st.speed = 1; paint(); st.play(true); st.go(0); });
  }

  /* ---------- 模擬考 ---------- */
  const EK = 'netlab.exam';
  let E = null, clock = 0; /* E：進行中的測驗 {id, p 練習模式, qs 題目, i 第幾題, flag 標記, end 截止時間} */
  /* 讀回沒交卷的測驗；資料不完整或題目已不存在就放棄 */
  const loadExam = () => { const x = S.ls.get(EK), ok = x && NL.exams.some(e => e.id === x.id) && Array.isArray(x.qs) && x.qs.length && x.qs.every(q => q && NL.byId.has(q.id) && Array.isArray(q.sel) && Array.isArray(q.ord) && q.ord.length === NL.byId.get(q.id).o.length && [...q.ord].sort().every((v, i) => v === i)); return ok ? x : null; };
  const saveExam = () => (E ? S.ls.set(EK, E) : S.ls.del(EK));
  /* 依考綱權重抽題（最大餘數法），題數不足時由其他領域補齊 */
  function draw(x, n) {
    const pool = d => NL.bank.filter(q => q.d === d && !(x.noPro && q.p)), sum = Object.values(x.w).reduce((a, b) => a + b, 0);
    const c = Object.entries(x.w).map(([d, w]) => { const e = n * w / sum, P = shuffle(pool(d)); return { P, k: Math.min(P.length, Math.floor(e)), r: e % 1 }; });
    let left = n - c.reduce((a, y) => a + y.k, 0);
    for (const y of [...c].sort((a, b) => b.r - a.r)) if (left && y.k < y.P.length) { y.k++; left--; }
    while (left) { const y = c.filter(z => z.k < z.P.length).sort((a, b) => (b.P.length - b.k) - (a.P.length - a.k))[0]; if (!y) break; y.k++; left--; }
    return shuffle(c.flatMap(y => y.P.slice(0, y.k)));
  }
  /* 模擬考清單 */
  function exams() {
    const run = E || loadExam();
    main.innerHTML = `<section class="sky band stackv"><h1>模擬考</h1><p class="hook">依官方考綱的比重抽題。正式模式會計時、交卷後才看解析；練習模式每題立刻告訴你為什麼。</p>${run ? `<div class="row"><a class="btn pri" href="#exam">繼續未完成的測驗</a></div>` : ''}</section>
      <section class="band"><ul class="list">${NL.exams.map(x => { const h = S.s.hist.filter(y => y.e === x.id); return `<li><div><h2>${x.t}</h2><p>${x.sub}</p>${h.length ? `<p class="sm mut">最近 ${h[0].s} 分，最高 ${Math.max(...h.map(y => y.s))} 分，共 ${h.length} 次</p>` : ''}</div><div class="row">${x.sizes.map((n, i) => `<button class="btn ${i ? '' : 'pri'}" data-x="${x.id}" data-n="${n}">正式 ${n} 題・${Math.round(n * x.per / 60)} 分鐘</button>`).join('')}<button class="btn" data-x="${x.id}" data-n="${x.sizes[0]}" data-p="1">練習 ${x.sizes[0]} 題</button></div></li>`; }).join('')}</ul>
      <p class="sm mut" style="margin-top:20px">題目是自編練習，不是真實考題。目標分數是學習參考；Cisco 不公布 ENCOR 的固定及格分數。</p></section>`;
    main.querySelector('.list').onclick = async e => {
      const b = e.target.closest('[data-x]'); if (!b) return;
      if ((E || loadExam()) && !await ask('放棄進行中的測驗？', '還有一份測驗沒有交卷。開始新的測驗會取代它。', '開始新的')) return;
      const x = NL.exams.find(y => y.id === b.dataset.x), n = +b.dataset.n, p = !!b.dataset.p;
      E = { id: x.id, p, qs: draw(x, n).map(qState), i: 0, flag: [], end: p ? 0 : Date.now() + n * x.per * 1000 };
      saveExam(); location.hash = 'exam';
    };
  }
  /* 作答中的測驗 */
  function exam() {
    E = E || loadExam(); if (!E) { location.replace('#exams'); return; }
    const x = NL.exams.find(y => y.id === E.id); if (!Array.isArray(E.flag)) E.flag = [];
    const finish = () => {
      const qs = E.qs, dom = {}; for (const q of qs) { const k = NL.byId.get(q.id).d, z = (dom[k] ||= [0, 0]), ok = right(q); z[1]++; if (ok) z[0]++; if (!E.p) S.answer(q.id, ok); q.shown = true; }
      const s = Math.round(qs.filter(right).length / qs.length * 100); S.s.hist.unshift({ e: x.id, s, n: qs.length, t: Date.now() }); S.s.hist.length = Math.min(30, S.s.hist.length); S.save();
      E = null; saveExam(); clearInterval(clock); badge(); result(x, qs, dom, s);
    };
    const go = i => { E.i = Math.max(0, Math.min(E.qs.length - 1, i)); saveExam(); paint(); };
    const paint = () => {
      const q = E.qs[E.i], n = E.qs.length, ans = E.qs.filter(k => k.sel.length).length, meta = NL.byId.get(q.id);
      main.innerHTML = `<section class="band"><div class="exam"><div class="ebar"><span>第 ${E.i + 1} 題，共 ${n} 題<span class="mut sm">・${NL.domains[meta.d]}</span></span>${E.p ? '<span class="mut">練習模式</span>' : '<span class="clock" id="clk" role="timer"></span>'}</div>
        ${qHtml(q, '<h1 class="sm mut" style="font-size:15px">' + x.t + '</h1>', E.p)}
        <div class="row"><button class="btn" id="ep" ${E.i ? '' : 'disabled'}>上一題</button><button class="btn" id="ef" aria-pressed="${E.flag.includes(q.id)}">${E.flag.includes(q.id) ? '取消標記' : '標記'}</button><button class="btn pri" id="en">${E.i === n - 1 ? '交卷' : '下一題'}</button></div>
        <details ${paint.open ? 'open' : ''} id="ov"><summary>題目總覽（已答 ${ans} / ${n}）</summary><div class="stackv"><div class="grid">${E.qs.map((k, i) => `<button data-j="${i}" class="${k.sel.length ? 'has' : ''} ${i === E.i ? 'now' : ''} ${E.flag.includes(k.id) ? 'flag' : ''}" aria-label="第 ${i + 1} 題${k.sel.length ? '，已答' : ''}${E.flag.includes(k.id) ? '，已標記' : ''}">${i + 1}</button>`).join('')}</div><div><button class="btn" id="es">交卷</button></div></div></details></div></section>`;
      const submit = async () => { const left = E.qs.filter(k => !k.sel.length).length; if (await ask('確定交卷？', left ? `還有 ${left} 題沒有作答，會算答錯。` : '所有題目都已作答。', '交卷') && E) finish(); };
      $('#ep').onclick = () => go(E.i - 1); $('#en').onclick = () => (E.i === n - 1 ? submit() : go(E.i + 1)); $('#es').onclick = submit;
      $('#ef').onclick = () => { E.flag = E.flag.includes(q.id) ? E.flag.filter(k => k !== q.id) : [...E.flag, q.id]; go(E.i); };
      $('#ov').ontoggle = e => { paint.open = e.target.open; };
      $('.grid').onclick = e => { if (e.target.dataset.j) go(+e.target.dataset.j); };
      $('.q').onclick = e => {
        const b = e.target.closest('button'); if (!b || q.shown) return;
        if (b.dataset.o) { pick(q, +b.dataset.o); if (E.p && meta.n === 1) q.shown = true; } else if ('ok' in b.dataset) q.shown = true;
        if (q.shown) { S.answer(q.id, right(q)); badge(); }
        go(E.i); const f = $(q.shown ? '#en' : `[data-o="${b.dataset.o}"]`); if (f) f.focus({ preventScroll: true });
      };
      tick();
    };
    const tick = () => { if (!E || E.p) return; const s = Math.ceil((E.end - Date.now()) / 1000); if (s <= 0) { if ($('#dlg').open) $('#dlg').close(); toast('時間到，自動交卷'); finish(); return; } const c = $('#clk'); if (c) { c.textContent = mmss(s); c.classList.toggle('low', s < 60); } };
    clearInterval(clock); clock = setInterval(tick, 1000); leave = () => clearInterval(clock);
    paint();
  }
  /* 成績頁：x 考試、qs 題目、dom 各領域 [答對, 總數]、s 分數 */
  function result(x, qs, dom, s) {
    const bad = qs.filter(q => !right(q));
    main.innerHTML = `<section class="sky band stackv"><h1>${x.t}</h1><p class="score">${s}<span style="font-size:.35em"> 分</span></p><p class="hook">${s >= x.pass ? `達到目標 ${x.pass} 分。` : `距離目標 ${x.pass} 分還差 ${x.pass - s} 分。`}${bad.length ? `${bad.length} 題答錯的已放進「複習」。` : '全部答對。'}</p><div class="row"><a class="btn pri" href="#exams">再考一次</a>${bad.length ? '<a class="btn" href="#review">去複習</a>' : ''}</div></section>
      <section class="band stackv"><h2>各領域表現</h2><dl class="bars">${Object.entries(dom).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([k, [a, b]]) => `<div class="${a / b < x.pass / 100 ? 'low' : ''}"><dt>${NL.domains[k]}</dt><dd>${a} / ${b}</dd><span><i style="width:${a / b * 100}%"></i></span></div>`).join('')}</dl></section>
      ${bad.length ? `<section class="band pale stackv"><h2>答錯的題目</h2><div class="quiz">${bad.map(q => qHtml(q)).join('')}</div></section>` : ''}`;
    focusTop();
  }

  /* ---------- 複習 ---------- */
  function review() {
    const due = shuffle(S.due()).slice(0, 10).map(id => qState(NL.byId.get(id))), all = S.waiting();
    main.innerHTML = `<section class="sky band stackv"><h1>錯題複習</h1><p class="hook">答錯的題目會在 1 天、3 天、7 天後再出現，連續答對三次就畢業。</p></section>
      <section class="band stackv"><p id="rs" role="status">${due.length ? `今天有 ${S.due().length} 題要複習${S.due().length > 10 ? '，先做 10 題' : ''}。` : all ? `今天的都複習完了。還有 ${all} 題會在之後出現。` : '還沒有錯題。做課程小測驗或模擬考，答錯的題目會自動收到這裡。'}</p>${due.length ? '<div class="quiz" id="quiz"></div><div id="more"></div>' : '<div><a class="btn pri" href="#exams">去做模擬考</a></div>'}</section>`;
    if (due.length) drill($('#quiz'), due, L => { if (L.every(x => x.shown)) { $('#more').innerHTML = `<div class="winbox"><h3>這一輪完成：答對 ${L.filter(right).length} / ${L.length}</h3><div class="row"><button class="btn pri" id="again">${S.due().length ? '繼續下一輪' : '完成'}</button></div></div>`; $('#again').onclick = () => { review(); focusTop(); }; } });
  }

  /* ---------- 考綱對照 ---------- */
  function map() {
    main.innerHTML = `<section class="sky band stackv"><h1>考綱對照表</h1><p class="hook">左邊是官方考綱的主題，右邊是對應的課程。共 ${NL.lessons.length} 課。這裡整理的是主題，不是逐條的細項，報考前請下載官方考綱核對。</p></section>
      <section class="band">${NL.blue.map(b => `<div class="track" style="--c:var(--blue)"><header><h2>${b.t}</h2><a href="${NL.docs[b.src][1]}" target="_blank" rel="noopener noreferrer">${NL.docs[b.src][0]}</a></header><table class="stack"><thead><tr><th>主題<th>課程</tr></thead><tbody>${b.rows.map(([n, ids]) => `<tr><td data-l="主題">${n}</td><td data-l="課程"><span class="tags">${ids.map(i => `<a href="#lesson-${i}" class="${S.s.done[i] ? 'ok' : ''}">${lessonOf(i).t.split('：')[0]}${S.s.done[i] ? '（完成）' : ''}</a>`).join('')}</span></td></tr>`).join('')}</tbody></table></div>`).join('')}</section>`;
  }

  /* ---------- 工具 ---------- */
  function tools() {
    const I = NL.ip;
    main.innerHTML = `<section class="sky band stackv"><h1>工具</h1><p class="hook">子網路計算與練習、Cisco 與 Aruba 指令對照、產品近況、名詞速查。</p></section>
      <section class="band duo"><div class="stackv"><h2>子網路計算機</h2><div class="duo" style="grid-template-columns:2fr 1fr;gap:12px"><label class="fld">IP 位址<input id="sip" inputmode="decimal" value="10.1.1.77" maxlength="15" autocomplete="off"></label><label class="fld">長度<select id="slen">${Array.from({ length: 25 }, (_, i) => i + 8).map(l => `<option value="${l}" ${l === 26 ? 'selected' : ''}>/${l}`).join('')}</select></label></div><div id="sres" role="status"></div></div>
      <form class="stackv" id="sq" style="align-content:start"><h2>隨機練習</h2><p id="sqt" class="t" style="font-size:18px"></p><label class="fld">你的答案<input id="sqa" autocomplete="off" maxlength="18" inputmode="decimal"></label><div class="row"><button class="btn pri">對答案</button><button class="btn" type="button" id="sqn">換一題</button><span class="mut" id="sqs"></span></div><p id="sqr" role="status"></p></form></section>
      <section class="band pale stackv"><h2>Cisco 與 Aruba CX 指令對照</h2><table class="stack"><thead><tr><th>用途<th>Cisco IOS<th>AOS-CX</tr></thead><tbody>${NL.cmds.map(r => `<tr><td data-l="用途"><b>${r[0]}</b></td>${[1, 2].map(i => `<td data-l="${i === 1 ? 'Cisco' : 'AOS-CX'}"><pre style="white-space:pre-wrap">${esc(r[i])}</pre></td>`).join('')}</tr>`).join('')}</tbody></table></section>
      <section class="band stackv"><h2>產品與版本近況</h2><p class="sm mut">${NL.checked}查核。採購或升級前，請以官方文件為準。</p><table class="stack"><thead><tr><th>產品<th>用途<th>近況<th>官方文件</tr></thead><tbody>${NL.gear.map(r => `<tr><td data-l="產品"><b>${r[0]}</b></td><td data-l="用途">${r[1]}</td><td data-l="近況">${r[2]}</td><td data-l="官方文件"><a href="${NL.docs[r[3]][1]}" target="_blank" rel="noopener noreferrer">${NL.docs[r[3]][0]}</a></td></tr>`).join('')}</tbody></table></section>
      <section class="band pale stackv"><h2>名詞速查</h2><label class="fld" style="max-width:420px">搜尋<input id="gs" type="search" placeholder="例如 VXLAN、閘道" maxlength="40" autocomplete="off"></label><dl class="gl" id="gl"></dl></section>`;
    /* 子網路計算機 */
    const calc = () => {
      const n = I.ip2n($('#sip').value.trim()), l = +$('#slen').value, r = $('#sres');
      if (n === null) { r.innerHTML = '<p class="mut">請輸入正確的 IPv4 位址，例如 10.1.1.77</p>'; return; }
      const b = I.net(n, l), size = 2 ** (32 - l), last = b + size - 1, m = I.lenMask(l);
      r.innerHTML = `<dl class="kv">${[['網路位址', I.n2ip(b) + '/' + l], ['廣播位址', l > 30 ? '不適用' : I.n2ip(last)], ['可用範圍', l === 32 ? I.n2ip(b) : l === 31 ? `${I.n2ip(b)} – ${I.n2ip(last)}` : `${I.n2ip(b + 1)} – ${I.n2ip(last - 1)}`], ['可用台數', (l === 32 ? 1 : l === 31 ? 2 : size - 2).toLocaleString('en-US')], ['子網路遮罩', m], ['反向遮罩', I.n2ip(2 ** 32 - 1 - I.ip2n(m))]].map(x => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl>`;
    };
    let Q, good = 0, tot = 0, fin = false;
    /* 出一題子網路練習：Q = [題目, 答案, 解說] */
    const newQ = () => {
      const l = 17 + Math.floor(Math.random() * 14), ip = (l > 23 ? I.ip2n('192.168.0.0') : I.ip2n('10.0.0.0')) + Math.floor(Math.random() * 65536), b = I.net(ip, l), a = `${I.n2ip(ip)}/${l}`, k = Math.floor(Math.random() * 4), size = 2 ** (32 - l), oct = l > 24 ? 4 : 3, blk = 2 ** ((l > 24 ? 32 : 24) - l);
      const why = `/${l} 的遮罩是 ${I.lenMask(l)}，第 ${oct} 段的區塊大小是 ${blk}，所以網段從 ${I.n2ip(b)} 開始，到 ${I.n2ip(b + size - 1)} 結束。`;
      Q = [[`${a} 的網路位址是什麼？`, I.n2ip(b), why], [`${a} 的廣播位址是什麼？`, I.n2ip(b + size - 1), why], [`/${l} 有幾個可用的主機位址？`, '' + (size - 2), `主機位元有 ${32 - l} 個，2 的 ${32 - l} 次方減 2 = ${size - 2}。`], [`/${l} 的子網路遮罩是什麼？`, I.lenMask(l), `前 ${l} 個位元是 1，換算成十進位就是 ${I.lenMask(l)}。`]][k];
      $('#sqt').textContent = Q[0]; $('#sqa').value = ''; $('#sqr').textContent = ''; fin = false;
    };
    $('#sip').oninput = calc; $('#slen').onchange = calc;
    $('#sq').onsubmit = e => { e.preventDefault(); if (fin) { newQ(); return; } const v = $('#sqa').value.trim().replace(/[,/].*$/, ''); if (!v) return; const ok = v === Q[1]; tot++; if (ok) good++; fin = true; $('#sqr').textContent = `${ok ? '答對了。' : `答案是 ${Q[1]}。`}${Q[2]}`; $('#sqs').textContent = `答對 ${good} / ${tot}`; };
    $('#sqn').onclick = () => { newQ(); $('#sqa').focus(); };
    /* 名詞搜尋 */
    const gl = () => { const v = $('#gs').value.trim().toLowerCase(), r = [...NL.basics, ...NL.terms].filter(t => !v || (t[0] + t[1]).toLowerCase().includes(v)); $('#gl').innerHTML = r.length ? r.map(t => `<div><dt>${t[0]}</dt><dd>${t[1]}</dd></div>`).join('') : '<p class="mut">找不到，換個關鍵字試試。</p>'; };
    $('#gs').oninput = gl;
    calc(); newQ(); gl();
  }

  /* ---------- 路由 ---------- */
  const focusTop = () => { scrollTo(0, 0); main.focus({ preventScroll: true }); };
  const VIEWS = { home, labs, exams, exam, review, tools, map };
  /* 依網址切換頁面；first 為 true 代表剛打開網站，不移動焦點 */
  function route(first) {
    const h = location.hash.slice(1);
    if (h === 'main' && !first) { main.focus(); return; }
    if (leave) { leave(); leave = null; }
    closeTip();
    seq++; if (stage) stage.unload();
    for (const d of $$('dialog[open]')) d.close();
    const m = h.match(/^(lesson|lab)-([a-z0-9]+)$/), v = Object.hasOwn(VIEWS, h) ? h : 'home', sec = m ? (m[1] === 'lesson' ? 'home' : 'labs') : v === 'exam' ? 'exams' : v === 'map' ? 'home' : v;
    $$('[data-n]').forEach(a => (a.dataset.n === sec ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    if (m) (m[1] === 'lesson' ? lesson : lab)(m[2]); else VIEWS[v]();
    const t = $('h1', main); document.title = (t && (m || v !== 'home') ? t.textContent + '｜' : '') + '網路工程師養成模擬器';
    badge(); if (!first) focusTop();
  }
  addEventListener('hashchange', () => route());

  route(true);
}
