'use strict';
/* 介面與路由。使用者輸入與雲端資料一律用 textContent 或 esc() 輸出。 */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('#main'), S = NL.store, F = NL.F;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  const TRACKS = NL.tracks;
  const lessonOf = id => NL.lessons.find(l => l.id === id), labOf = id => NL.labs.find(l => l.id === id);
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;
  let leave = null, toastT = 0;

  const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); };
  NL.toast = toast;
  const ask = (t, p, yes) => new Promise(done => {
    const d = $('#dlg'); $('#dlgt').textContent = t; $('#dlgp').textContent = p; $('#dlgy').textContent = yes;
    const end = v => { d.onclose = null; d.close(); done(v); };
    $('#dlgy').onclick = () => end(true); $('#dlgn').onclick = () => end(false); d.onclose = () => done(false);
    d.showModal();
  });
  const copy = async t => { try { await navigator.clipboard.writeText(t); toast('已複製'); } catch { toast('瀏覽器不允許複製，請手動選取'); } };
  const badge = () => { const n = S.due().length, e = $('#due'); e.hidden = !n; e.textContent = n > 99 ? '99+' : n; };

  function backup() {
    const d = $('#bk'), x = $('#bkx'), msg = t => { $('#bkm').textContent = t; };
    x.value = S.backup(); $('#bkf').value = ''; msg('');
    $('#bkd').hidden = !!window.claude;
    $('#bkq').onclick = () => d.close(); $('#bkc').onclick = () => copy(x.value);
    $('#bkd').onclick = () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([S.backup()], { type: 'application/json' })); a.href = u; a.download = 'netlab-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
    $('#bkf').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > 3e5) { msg('檔案太大，這不是本站的備份檔。'); return; } x.value = await f.text(); msg('已讀取檔案，按「還原」套用。'); };
    $('#bki').onclick = () => { if (!S.restore(x.value)) { msg('備份碼不正確。請確認有完整複製，開頭是 {"app":"netlab"。'); return; } d.close(); badge(); home(); toast('進度已還原'); };
    d.showModal();
  }

  /* ---------- 3D 舞台：全站共用一個 WebGL 畫布 ---------- */
  let stage = null, seq = 0;
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.append(s); });
  const ready = script('three.min.js').then(() => script('scene.js'));
  async function mount(host, def, then) {
    const my = ++seq;
    if (!stage) host.innerHTML = '<p class="msg">3D 場景載入中…</p>';
    try { await ready; } catch { /* 下方統一處理 */ }
    if (my !== seq || !host.isConnected) return;
    const no = () => { host.innerHTML = '<p class="msg">這個瀏覽器無法顯示 3D 畫面。<br>文字教學、實驗室與測驗仍可正常使用。</p>'; };
    if (!NL.Stage) return no();
    if (!stage) { host.textContent = ''; stage = new NL.Stage(host); if (!stage.ok) return no(); } else { if (!stage.ok) return no(); stage.unload(); stage.move(host); }
    stage.load(def); then(stage);
  }

  /* ---------- 首頁 ---------- */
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
  function home() {
    const s = S.s, n = Object.keys(s.done).length, next = lessonOf(s.pref.last) && !s.done[s.pref.last] ? lessonOf(s.pref.last) : NL.lessons.find(l => !s.done[l.id]) || NL.lessons[0];
    main.innerHTML = `<section class="sky band hero"><div class="stackv"><h1>網路工程師養成模擬器</h1><p>跟著 3D 封包動畫，學會 Cisco 與 Aruba 的有線和無線網路。每課都有動畫、指令、小測驗與官方文件，學完就到實驗室動手做。</p>
      <div class="row"><a class="btn pri" href="#lesson-${next.id}">${n || next !== NL.lessons[0] ? '繼續' : '開始第一課'}：${next.t.split('：')[0]}</a><a class="btn" href="#labs">進入實驗室</a>${NL.pwa ? '<button class="btn" id="off">離線使用</button>' : ''}</div>
      <dl class="figs">${[[n + ' / ' + NL.lessons.length, '課完成'], [Object.keys(s.labs).length + ' / ' + NL.labs.length, '個實驗完成'], [S.due().length, '題待複習']].map(x => `<div><dt>${x[1]}</dt><dd>${x[0]}</dd></div>`).join('')}</dl></div>
      <div class="stage" id="stage"></div></section>
      <section class="band"><div class="find"><label class="fld">搜尋課程<input id="ls" type="search" maxlength="40" autocomplete="off" placeholder="例如 VLAN、FlexConnect、ClearPass"></label><div class="chips scroll" role="group" aria-label="跳到學習路線">${Object.entries(TRACKS).map(([k, t]) => `<button type="button" data-g="${k}">${t[3]}</button>`).join('')}</div></div><p id="lr" class="mut" role="status"></p>
      ${Object.entries(TRACKS).map(([k, [t, d, c]]) => { const L = NL.lessons.filter(l => l.track === k); return `<div class="track" id="t-${k}" style="--c:${c}"><header><h2>${t}</h2><span class="mut">${L.filter(l => s.done[l.id]).length} / ${L.length} 課</span><p>${d}</p></header><ol class="path">${L.map((l, i) => `<li data-l="${l.id}"><a href="#lesson-${l.id}" class="${s.done[l.id] ? 'done' : ''}"><span class="dot">${s.done[l.id] ? TICK : i + 1}</span><b>${l.t}</b><small>${s.done[l.id] ? '已完成' : l.min + ' 分鐘'}</small></a></li>`).join('')}</ol></div>`; }).join('')}</section>
      <section class="band stackv"><h2>最近更新</h2><ul class="news">${NL.news.slice(0, 5).map(([d, t, x, h, k]) => `<li><time datetime="${d}">${d.replaceAll('-', '/')}</time><div><b>${t}</b><p>${x}</p><p class="sm"><a href="#${h}">看站內說明</a><a href="${NL.docs[k][1]}" target="_blank" rel="noopener noreferrer">官方公告</a></p></div></li>`).join('')}</ul></section>
      <section class="band pale stackv"><div class="row" style="justify-content:space-between"><h2>證照與考試資訊</h2><a class="btn" href="#map">考綱對照表</a></div><div class="scroll"><table class="stack"><thead><tr><th>證照<th>考試<th>形式<th>重點</tr></thead><tbody>${NL.certs.map(r => `<tr>${r.map((c, i) => `<td data-l="${['證照', '考試', '形式', '重點'][i]}">${i ? c : `<b>${c}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="sm mut">${NL.checked}查核。報名前請再確認官網：${['x-ccna', 'x-encor', 'x-aidoo', 'x-acp'].map(k => `<a href="${NL.docs[k][1]}" target="_blank" rel="noopener noreferrer">${NL.docs[k][0]}</a>`).join('、')}。本站題目皆為自編練習，與 Cisco、HPE 無關，也不是真實考題。</p></section>
      <section class="band row" style="justify-content:space-between"><p class="mut" id="sync">${S.cloud ? '進度已同步到你的帳號，換裝置也能接著學。' : '進度保存在這個瀏覽器。'}</p><span class="row"><button class="link" id="bak">備份與還原進度</button><button class="link" id="wipe">清除所有學習進度</button></span>
      <p class="sm mut" style="flex-basis:100%">背景音樂：<a href="https://freemusicarchive.org/music/fretbound/acoustic-background-music/uplifting-acoustic-guitar-and-piano/" target="_blank" rel="noopener noreferrer">Uplifting Acoustic Guitar And Piano</a>，作者 Music for Creators，採用 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> 授權，已調整音量、剪去結尾空白並重新壓縮。</p></section>`;
    if (NL.pwa) { const e = document.createElement('section'); e.className = 'band stackv'; e.id = 'pwa'; main.lastElementChild.before(e); NL.pwa.render(e); $('#off').onclick = () => e.scrollIntoView({ behavior: NL.reduced.matches ? 'auto' : 'smooth' }); }
    $('#bak').onclick = backup;
    const jump = k => $('#t-' + k).scrollIntoView({ behavior: NL.reduced.matches ? 'auto' : 'smooth' });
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
  const qState = q => ({ id: q.id, ord: shuffle(q.o.map((_, i) => i)), sel: [], shown: false });
  const right = x => { const q = NL.byId.get(x.id); return x.sel.length === q.n && x.sel.every(i => i < q.n); };
  function qHtml(x, head, instant) {
    const q = NL.byId.get(x.id), multi = q.n > 1;
    return `<div class="q ${multi ? 'multi' : ''}" data-q="${x.id}">${head || ''}<p class="t">${esc(q.q)}</p><div class="opt">${x.ord.map(i => { const on = x.sel.includes(i), c = !x.shown ? '' : i < q.n ? 'good' : on ? 'wrong' : ''; return `<button type="button" data-o="${i}" class="${c}" aria-pressed="${on}" ${x.shown ? 'disabled' : ''}><i aria-hidden="true">${c === 'good' ? '✓' : c === 'wrong' ? '✕' : on ? '✓' : ''}</i><span>${esc(q.o[i])}${x.shown ? `<span class="sm"><b>${i < q.n ? '（正確答案）' : on ? '（你的選擇）' : ''}</b></span>` : ''}</span></button>`; }).join('')}</div>
      ${instant && multi && !x.shown ? `<div><button type="button" class="btn" data-ok ${x.sel.length ? '' : 'disabled'}>確認答案</button></div>` : ''}
      ${x.shown ? `<div class="exp" role="status"><b>${right(x) ? '答對了。' : '答錯了。'}</b>${esc(q.x)} ${lessonOf(q.l) ? `<a href="#lesson-${q.l}">看課程：${lessonOf(q.l).t.split('：')[0]}</a>` : ''}</div>` : ''}</div>`;
  }
  const pick = (x, i) => { const q = NL.byId.get(x.id); if (q.n === 1) x.sel = [i]; else x.sel = x.sel.includes(i) ? x.sel.filter(k => k !== i) : [...x.sel, i]; };
  /* 立即顯示答案的題組；onDone(答對數) */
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
  function lesson(id) {
    const l = lessonOf(id); if (!l) return home();
    const all = NL.lessons, k = all.indexOf(l), nx = all[k + 1], pr = S.s.pref, tabs = [['ios', 'Cisco'], ['cx', 'Aruba'], ['old', 'ArubaOS-Switch'], ['win', 'Windows'], ['mac', 'macOS'], ['lin', 'Linux'], ['yml', 'Ansible'], ['py', 'Python']].filter(t => l.cli[t[0]]);
    if (l.track === 'asw' || l.track === 'awl') tabs.sort((a, b) => (a[0] === 'cx' ? -1 : b[0] === 'cx' ? 1 : 0));
    let i = 0, tab = tabs[0][0], n = l.steps.length;
    pr.last = id; S.save();
    main.innerHTML = `<section class="band stackv" data-head><p class="crumb"><a href="#home">課程</a><span class="mut">${TRACKS[l.track][0]}${l.exam ? '・' + l.exam : ''}</span></p><h1>${l.t}</h1><p class="hook">${l.hook}</p></section>
      <section class="learn"><div class="view"><div class="stage" id="stage"></div><div class="ctl"><button class="btn" id="prev">上一步</button><button class="btn" id="play" aria-label="暫停動畫">暫停</button><button class="btn pri" id="next">下一步</button></div></div>
      <div class="say"><ol class="dots" aria-label="教學步驟">${l.steps.map((s, j) => `<li><button data-s="${j}" aria-label="第 ${j + 1} 步：${s[0]}"></button></li>`).join('')}</ol><div class="txt" aria-live="polite" id="txt"></div><div class="mini" id="tbl" hidden></div>
      <div class="sub" style="padding:0"><button id="auto" aria-pressed="${pr.auto}">自動播放</button><button id="speed">速度 ${pr.speed}×</button><button data-v="left" aria-label="向左旋轉">↺</button><button data-v="right" aria-label="向右旋轉">↻</button><button data-v="in" aria-label="放大">＋</button><button data-v="out" aria-label="縮小">－</button><button data-v="reset">重設視角</button></div></div></section>
      <section class="band duo"><div class="stackv"><h2>考試與工作重點</h2><ul class="pts">${l.keys.map(x => `<li>${x}</li>`).join('')}</ul></div><div class="stackv"><h2>新手常犯的錯</h2><ul class="pts">${l.traps.map(x => `<li>${x}</li>`).join('')}</ul></div></section>
      <section class="band pale stackv"><h2>實際指令</h2><div class="code"><div class="bar"><div class="tl" role="tablist" aria-label="平台">${tabs.map(t => `<button role="tab" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><button id="cp">複製</button></div><pre id="cli" tabindex="0"></pre></div></section>
      <section class="band stackv"><h2>小測驗</h2><div class="quiz" id="quiz"></div></section>
      <section class="band stackv" style="padding-top:0"><h2>官方文件</h2><ul class="pts">${l.src.map(k => `<li><a href="${NL.docs[k][1]}" target="_blank" rel="noopener noreferrer">${NL.docs[k][0]}</a></li>`).join('')}</ul></section>
      <section class="band pale row"><button class="btn pri" id="fin">${S.s.done[id] ? '已完成，前往下一課' : '完成這一課'}</button>${l.lab ? `<a class="btn" href="#lab-${l.lab}">動手做：${labOf(l.lab).t}</a>` : ''}${l.more ? `<a class="btn" href="#${l.more[0]}">${l.more[1]}</a>` : ''}</section>`;
    const cli = () => { $('#cli').textContent = l.cli[tab]; $$('[data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab)); };
    const show = (j, quiet) => {
      i = Math.max(0, Math.min(n - 1, j));
      $('#txt').innerHTML = `<h2>${l.steps[i][0]}</h2><p style="margin-top:8px">${l.steps[i][1]}</p>`;
      $$('.dots button').forEach((b, x) => { b.className = x === i ? 'on' : x < i ? 'was' : ''; if (x === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      $('#prev').disabled = !i; $('#next').textContent = i === n - 1 ? '看重點' : '下一步';
      if (!quiet && stage && stage.def === scene) stage.go(i);
    };
    const go = d => { if (i + d >= n) { $('.duo').scrollIntoView({ behavior: NL.reduced.matches ? 'auto' : 'smooth' }); return; } show(i + d); const L = $('.learn'); if (innerWidth < 900 && Math.abs(L.getBoundingClientRect().top) > 8) L.scrollIntoView({ behavior: NL.reduced.matches ? 'auto' : 'smooth' }); };
    const playing = on => { const b = $('#play'); b.textContent = on ? '暫停' : '播放'; b.setAttribute('aria-label', on ? '暫停動畫' : '播放動畫'); if (stage) stage.play(on); };
    const table = t => { const e = $('#tbl'); if (!e) return; e.hidden = !t; e.innerHTML = t ? `<b>${t.t}</b><div class="scroll"><table><thead><tr>${t.h.map(x => `<th>${x}`).join('')}</tr></thead><tbody>${t.r.length ? t.r.map(r => `<tr>${r.map(x => `<td>${x}`).join('')}</tr>`).join('') : `<tr><td colspan="${t.h.length}" class="mut">目前是空的</td></tr>`}</tbody></table></div>` : ''; };
    const scene = { ...l.scene, steps: l.steps };
    $('#prev').onclick = () => go(-1); $('#next').onclick = () => go(1);
    $('#play').onclick = () => playing(!(stage && stage.playing));
    $('.dots').onclick = e => { if (e.target.dataset.s) show(+e.target.dataset.s); };
    $('#auto').onclick = e => { pr.auto = !pr.auto; e.target.setAttribute('aria-pressed', pr.auto); S.save(); if (pr.auto) playing(true); };
    $('#speed').onclick = e => { pr.speed = { 1: 2, 2: 0.5, 0.5: 1 }[pr.speed]; e.target.textContent = `速度 ${pr.speed}×`; if (stage) stage.speed = pr.speed; S.save(); };
    $$('[data-v]').forEach(b => { b.onclick = () => stage && stage.view(b.dataset.v); });
    $('.bar').onclick = e => { if (e.target.dataset.t) { tab = e.target.dataset.t; cli(); } };
    $('#cp').onclick = () => copy(l.cli[tab]);
    $('#fin').onclick = () => { const first = S.done('done', id); if (first) toast('完成一課！'); location.hash = nx ? 'lesson-' + nx.id : 'exams'; };
    const key = e => { if (e.target.closest('input,select,textarea,[role=tablist],pre,dialog') || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight' && i < n - 1) show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); };
    document.addEventListener('keydown', key);
    leave = () => document.removeEventListener('keydown', key);
    drill($('#quiz'), shuffle(NL.bank.filter(q => q.l === id)).slice(0, 3).map(qState));
    cli(); show(0, true);
    mount($('#stage'), scene, st => { st.onTable = table; st.speed = pr.speed; st.onCycle = () => { if (!pr.auto || i >= n - 1) return false; show(i + 1); return true; }; playing(!NL.reduced.matches); st.go(i); });
  }

  /* ---------- 實驗室 ---------- */
  function labs() {
    main.innerHTML = `<section class="sky band stackv"><h1>CLI 實驗室</h1><p class="hook">在瀏覽器裡操作模擬的 Cisco 交換器、路由器、9800 無線控制器與 Aruba CX。你的設定會影響 ping 或 SSID 的結果，打錯也不會弄壞任何東西。</p></section>
      <section class="band"><ul class="list">${NL.labs.map(l => `<li class="two"><div><h3>${l.t}</h3><p>${l.goal}</p><p class="sm mut">${l.lv}・${l.os}・約 ${l.min} 分鐘${S.s.labs[l.id] ? '・<b>已完成</b>' : ''}</p></div><div><a class="btn ${S.s.labs[l.id] ? '' : 'pri'}" href="#lab-${l.id}">${S.s.labs[l.id] ? '再做一次' : '開始'}</a></div></li>`).join('')}</ul></section>`;
  }
  function lab(id) {
    const d = labOf(id); if (!d) return labs();
    const key = 'netlab.lab.' + id, names = Object.keys(d.devs);
    let net = new NL.Lab(d, S.ls.get(key)), cur = names[0], logs = {}, hist = {}, hp = 0, open = new Set();
    const fresh = () => { logs = {}; hist = {}; for (const n of names) { hist[n] = []; logs[n] = [['', d.devs[n].kind === 'pc' ? `${n} 命令提示字元\n可用：ping <IP>、tracert <IP>、ipconfig` : `${n} 主控台已連線。輸入 ? 看可用指令，指令可以縮寫。`]]; } };
    fresh();
    main.innerHTML = `<section class="band stackv" data-head><p class="crumb"><a href="#labs">實驗室</a><span class="mut">${d.lv}・${d.os}</span></p><h1>${d.t}</h1><p class="hook">${d.goal}</p></section>
      <section class="band lab" style="padding-top:0"><div class="stage" id="stage"></div><div class="stackv side"><h2>任務 <span id="cnt" class="mut"></span></h2><ol class="tasks" id="tasks"></ol><div id="win"></div>
      <details id="sol"><summary>看參考解答</summary><div class="stackv">${Object.entries(d.sol).map(([n, t]) => `<div><b>${n}</b><div class="code"><pre>${esc(t)}</pre></div></div>`).join('')}</div></details>
      <div class="row"><button class="link" id="rst">重設這個實驗</button><a href="#lesson-${d.lesson}">複習課程：${lessonOf(d.lesson).t.split('：')[0]}</a></div></div>
      <div class="term"><div class="tabs" role="tablist" aria-label="設備">${names.map(n => `<button role="tab" data-d="${n}">${n}</button>`).join('')}</div><p class="todo" id="todo"></p><div class="out" id="out" role="log" aria-label="終端機輸出" tabindex="0"></div>
      <form class="in" id="form"><label for="cmd" id="pr"></label><input id="cmd" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" maxlength="300" aria-label="輸入指令"></form>
      <div class="keys"><button type="button" data-k="?">? 說明</button><button type="button" data-k="Tab">Tab 補齊</button><button type="button" data-k="ArrowUp">↑ 上一筆</button><button type="button" data-k="ArrowDown">↓</button></div></div></section>`;
    const out = $('#out'), cmd = $('#cmd'), dev = () => net.dev[cur];
    const line = (c, t) => { const e = document.createElement('div'); e.className = c; e.textContent = t; if (/^(Interface|Port|VLAN|Neighbor|Group| {3}Network| {21}P |C {5}|Codes)/m.test(t)) e.classList.add('wide'); out.append(e); };
    const print = (c, t) => { if (!t && c !== 'c') return; logs[cur].push([c, t]); if (logs[cur].length > 300) logs[cur].shift(); line(c, t); while (out.childElementCount > 300) out.firstElementChild.remove(); out.scrollTop = out.scrollHeight; };
    const prompt = () => { $('#pr').textContent = dev().prompt(); };
    const swap = n => { cur = n; hp = hist[n].length; $$('[data-d]').forEach(b => b.setAttribute('aria-selected', b.dataset.d === n)); out.textContent = ''; logs[n].forEach(x => line(...x)); out.scrollTop = out.scrollHeight; prompt(); };
    const check = () => {
      const r = d.tasks.map(t => !!t[1](net)), all = r.every(Boolean);
      $('#todo').textContent = all ? '全部任務完成' : '任務：' + d.tasks[r.indexOf(false)][0];
      $('#cnt').textContent = `${r.filter(Boolean).length} / ${r.length}`;
      $('#tasks').innerHTML = d.tasks.map((t, i) => `<li class="${r[i] ? 'ok' : ''}"><i>${r[i] ? TICK : ''}</i><span>${t[0]}${r[i] ? '<span class="sm mut">（完成）</span>' : ''}</span>${t[2] && !r[i] ? `<details data-h="${i}" ${open.has(i) ? 'open' : ''}><summary>提示</summary><p>${esc(t[2])}</p></details>` : ''}</li>`).join('');
      const nxt = NL.labs[NL.labs.indexOf(d) + 1];
      $('#win').innerHTML = all ? `<div class="winbox"><h3>全部完成</h3><p>網路已經照需求運作。</p><div class="row"><a class="btn pri" href="#${nxt ? 'lab-' + nxt.id : 'exams'}">${nxt ? '下一個：' + nxt.t : '挑戰模擬考'}</a></div></div>` : '';
      if (all && S.done('labs', id)) toast('實驗完成！');
      return r;
    };
    const links = () => { const o = {}; for (const [a, b] of net.wires) { const k = a.d + '-' + b.d, up = net.dev[a.d].kind === 'pc' ? net.dev[b.d].portUp(b.p) : net.dev[a.d].portUp(a.p); o[k] = o[k] === 'up' || up ? 'up' : 'down'; }
      /* 無線實驗：AP 有廣播 SSID，用戶的無線連線才會出現 */
      if (d.aps) { const w = Object.values(net.dev).find(x => x.os === 'wlc'); o['STA-AP1'] = net.ap(w, d.aps[0][1]).ssids.length ? 'up' : 'hide'; }
      return o; };
    const scene = { nodes: { ...Object.fromEntries(names.map(n => [n, [...d.pos[n], n + (d.devs[n].ip ? '\n' + d.devs[n].ip : '')]])), ...d.extra }, links: [...new Set(d.wires.map(w => w.split(' ').map(x => x.split(':')[0]).join('-'))), d.extraLinks || ''].join(' '), steps: [['', '', {}, []]] };
    const paint = () => { if (!stage || stage.def !== scene) return; scene.steps[0][2] = { links: links() }; };
    const run = text => {
      const t = text.trim(); print('c', dev().prompt() + ' ' + text);
      if (!t) return;
      if (hist[cur][hist[cur].length - 1] !== t) hist[cur].push(t); hp = hist[cur].length;
      if (t.endsWith('?')) { help(t.slice(0, -1)); return; }
      const r = dev().exec(t); print(r.err ? 'e' : '', r.out);
      S.ls.set(key, net.dump()); prompt(); check(); paint();
      if (stage && stage.def === scene) { if (r.net && r.path && r.path.length > 1) { const p = r.path.join('>'); stage.apply(stage.stateAt(0)); stage.shoot(r.ok ? [F(p, 'ping', 'o'), F([...r.path].reverse().join('>'), '回應', 'g')] : [F(p, 'ping', 'r', { drop: true })]); } else stage.go(0); }
    };
    const help = t => { const h = dev().help(t); print('', h.length ? h.map(x => '  ' + x[0].padEnd(24) + x[1]).join('\n') : '% 沒有符合的指令'); };
    const special = k => {
      if (k === '?') { print('c', dev().prompt() + ' ' + cmd.value + '?'); help(cmd.value); } else if (k === 'Tab') cmd.value = dev().complete(cmd.value);
      else { const H = hist[cur]; hp = Math.max(0, Math.min(H.length, hp + (k === 'ArrowUp' ? -1 : 1))); cmd.value = H[hp] || ''; }
      cmd.focus(); cmd.setSelectionRange(cmd.value.length, cmd.value.length);
    };
    $('#form').onsubmit = e => { e.preventDefault(); const v = cmd.value; cmd.value = ''; run(v); };
    cmd.onkeydown = e => { if (e.isComposing) return; if (e.key === '?' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey && cmd.value)) { e.preventDefault(); special(e.key); } };
    /* 貼上多行設定時逐行執行 */
    cmd.onpaste = e => { const t = (e.clipboardData || { getData: () => '' }).getData('text'); if (/\n/.test(t.trim())) { e.preventDefault(); t.split(/\r?\n/).slice(0, 200).filter(x => x.trim()).forEach(run); } };
    $('.keys').onclick = e => { if (e.target.dataset.k) special(e.target.dataset.k); };
    $('.tabs').onclick = e => { if (e.target.dataset.d) { swap(e.target.dataset.d); cmd.focus({ preventScroll: true }); } };
    $('#tasks').addEventListener('toggle', e => { const h = e.target.dataset.h; if (h !== undefined) e.target.open ? open.add(+h) : open.delete(+h); }, true);
    $('#rst').onclick = async () => { if (!await ask('重設這個實驗？', '所有設備會回到初始設定。', '重設')) return; S.ls.del(key); net = new NL.Lab(d); fresh(); open.clear(); swap(names[0]); check(); paint(); if (stage && stage.def === scene) stage.go(0); toast('已重設'); };
    swap(cur); check();
    mount($('#stage'), scene, st => { st.speed = 1; paint(); st.play(true); st.go(0); });
  }

  /* ---------- 模擬考 ---------- */
  const EK = 'netlab.exam';
  let E = null, clock = 0;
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
    const calc = () => {
      const n = I.ip2n($('#sip').value.trim()), l = +$('#slen').value, r = $('#sres');
      if (n === null) { r.innerHTML = '<p class="mut">請輸入正確的 IPv4 位址，例如 10.1.1.77</p>'; return; }
      const b = I.net(n, l), size = 2 ** (32 - l), last = b + size - 1, m = I.lenMask(l);
      r.innerHTML = `<dl class="kv">${[['網路位址', I.n2ip(b) + '/' + l], ['廣播位址', l > 30 ? '不適用' : I.n2ip(last)], ['可用範圍', l === 32 ? I.n2ip(b) : l === 31 ? `${I.n2ip(b)} – ${I.n2ip(last)}` : `${I.n2ip(b + 1)} – ${I.n2ip(last - 1)}`], ['可用台數', (l === 32 ? 1 : l === 31 ? 2 : size - 2).toLocaleString('en-US')], ['子網路遮罩', m], ['反向遮罩', I.n2ip(2 ** 32 - 1 - I.ip2n(m))]].map(x => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl>`;
    };
    let Q, good = 0, tot = 0, fin = false;
    const newQ = () => {
      const l = 17 + Math.floor(Math.random() * 14), ip = (l > 23 ? I.ip2n('192.168.0.0') : I.ip2n('10.0.0.0')) + Math.floor(Math.random() * 65536), b = I.net(ip, l), a = `${I.n2ip(ip)}/${l}`, k = Math.floor(Math.random() * 4), size = 2 ** (32 - l), oct = l > 24 ? 4 : 3, blk = 2 ** ((l > 24 ? 32 : 24) - l);
      const why = `/${l} 的遮罩是 ${I.lenMask(l)}，第 ${oct} 段的區塊大小是 ${blk}，所以網段從 ${I.n2ip(b)} 開始，到 ${I.n2ip(b + size - 1)} 結束。`;
      Q = [[`${a} 的網路位址是什麼？`, I.n2ip(b), why], [`${a} 的廣播位址是什麼？`, I.n2ip(b + size - 1), why], [`/${l} 有幾個可用的主機位址？`, '' + (size - 2), `主機位元有 ${32 - l} 個，2 的 ${32 - l} 次方減 2 = ${size - 2}。`], [`/${l} 的子網路遮罩是什麼？`, I.lenMask(l), `前 ${l} 個位元是 1，換算成十進位就是 ${I.lenMask(l)}。`]][k];
      $('#sqt').textContent = Q[0]; $('#sqa').value = ''; $('#sqr').textContent = ''; fin = false;
    };
    $('#sip').oninput = calc; $('#slen').onchange = calc;
    $('#sq').onsubmit = e => { e.preventDefault(); if (fin) { newQ(); return; } const v = $('#sqa').value.trim().replace(/[,/].*$/, ''); if (!v) return; const ok = v === Q[1]; tot++; if (ok) good++; fin = true; $('#sqr').textContent = `${ok ? '答對了。' : `答案是 ${Q[1]}。`}${Q[2]}`; $('#sqs').textContent = `答對 ${good} / ${tot}`; };
    $('#sqn').onclick = () => { newQ(); $('#sqa').focus(); };
    const gl = () => { const v = $('#gs').value.trim().toLowerCase(), r = NL.terms.filter(t => !v || (t[0] + t[1]).toLowerCase().includes(v)); $('#gl').innerHTML = r.length ? r.map(t => `<div><dt>${t[0]}</dt><dd>${t[1]}</dd></div>`).join('') : '<p class="mut">找不到，換個關鍵字試試。</p>'; };
    $('#gs').oninput = gl;
    calc(); newQ(); gl();
  }

  /* ---------- 路由 ---------- */
  const focusTop = () => { scrollTo(0, 0); main.focus({ preventScroll: true }); };
  const VIEWS = { home, labs, exams, exam, review, tools, map };
  function route(first) {
    const h = location.hash.slice(1);
    if (h === 'main' && !first) { main.focus(); return; }
    if (leave) { leave(); leave = null; }
    seq++; if (stage) stage.unload();
    for (const d of $$('dialog[open]')) d.close();
    const m = h.match(/^(lesson|lab)-([a-z0-9]+)$/), v = Object.hasOwn(VIEWS, h) ? h : 'home', sec = m ? (m[1] === 'lesson' ? 'home' : 'labs') : v === 'exam' ? 'exams' : v === 'map' ? 'home' : v;
    $$('[data-n]').forEach(a => (a.dataset.n === sec ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    if (m) (m[1] === 'lesson' ? lesson : lab)(m[2]); else VIEWS[v]();
    const t = $('h1', main); document.title = (t && (m || v !== 'home') ? t.textContent + '｜' : '') + '網路工程師養成模擬器';
    badge(); if (!first) focusTop();
  }
  addEventListener('hashchange', () => route());

  /* 發布新版本時保留正在輸入的內容 */
  const hot = window.claude && claude.hot, FIELDS = ['cmd', 'sip', 'slen', 'gs', 'ls'];
  route(true);
  if (hot && hot.snapshot && hot.ready) {
    hot.snapshot(() => Object.fromEntries(FIELDS.filter(i => $('#' + i)).map(i => [i, $('#' + i).value])));
    hot.ready(d => { for (const i of FIELDS) { const e = $('#' + i); if (e && d && typeof d[i] === 'string') { e.value = d[i]; if (i !== 'cmd') e.dispatchEvent(new Event(i === 'slen' ? 'change' : 'input')); } } });
  }
  S.connect(() => { badge(); if (!location.hash || location.hash === '#home') { const y = scrollY; route(true); scrollTo(0, y); } });
}
