'use strict';
/* 學習進度：全部存在瀏覽器的 localStorage，不會上傳。所有讀入的資料都會先驗證。
   資料格式 { reset 上次清除的時間, done 完成的課, labs 完成的實驗, wrong 錯題 {b 盒子, t 下次複習, u 更新時間}, hist 考試紀錄 {e 考試, s 分數, n 題數, t 時間}, pref 設定 } */
window.NL = window.NL || {};
{
  const KEY = 'netlab.v1', DAY = 864e5, MAX = 4e12;
  /* localStorage 的包裝：無法寫入時改存在記憶體，網站仍可使用 */
  const mem = {};
  const ls = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return mem[k] ? JSON.parse(mem[k]) : null; } },
    set(k, v) { const s = JSON.stringify(v); mem[k] = s; try { localStorage.setItem(k, s); } catch { /* 無痕模式或空間不足：改存在記憶體 */ } },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch { /* 同上 */ } }
  };
  const num = (v, lo, hi) => (typeof v === 'number' && v >= lo && v <= hi ? v : null);
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const lessons = new Set(NL.lessons.map(l => l.id)), labs = new Set(NL.labs.map(l => l.id)), exams = new Set(NL.exams.map(e => e.id));

  /* 驗證並整理讀入的資料，只留下格式正確、代號存在的內容 */
  function clean(raw) {
    const r = obj(raw), reset = num(r.reset, 0, MAX) || 0, stamp = (o, ids) => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => ids.has(k) && num(v, reset + 1, MAX)));
    const wrong = {};
    for (const [k, w] of Object.entries(obj(r.wrong))) { const x = obj(w); if (NL.byId.has(k) && num(x.b, 0, 3) !== null && num(x.t, 0, MAX) !== null && num(x.u, reset + 1, MAX)) wrong[k] = { b: x.b, t: x.t, u: x.u }; }
    const hist = (Array.isArray(r.hist) ? r.hist : []).filter(h => h && exams.has(h.e) && num(h.s, 0, 100) !== null && num(h.n, 1, 200) && num(h.t, reset + 1, MAX)).map(h => ({ e: h.e, s: h.s, n: h.n, t: h.t })).sort((a, b) => b.t - a.t).slice(0, 30);
    const p = obj(r.pref);
    return { reset, done: stamp(r.done, lessons), labs: stamp(r.labs, labs), wrong, hist, pref: { auto: !!p.auto, speed: [0.5, 1, 2].includes(p.speed) ? p.speed : 1, last: lessons.has(p.last) ? p.last : '', music: p.music !== false, hop: !!p.hop, tips: p.tips !== false } };
  }
  /* 合併兩份進度（還原備份用）：完成紀錄取聯集，錯題取較新的 */
  function merge(a, b) {
    const m = { reset: Math.max(a.reset, b.reset), done: { ...b.done, ...a.done }, labs: { ...b.labs, ...a.labs }, wrong: { ...b.wrong }, hist: [], pref: { ...a.pref, last: a.pref.last || b.pref.last } };
    for (const [k, w] of Object.entries(a.wrong)) if (!m.wrong[k] || w.u >= m.wrong[k].u) m.wrong[k] = w;
    m.hist = [...new Map([...a.hist, ...b.hist].map(h => [h.t, h])).values()];
    return clean(m);
  }

  const st = {
    s: clean(ls.get(KEY)), ls,
    save() { ls.set(KEY, this.s); },
    /* 記錄完成；第一次完成才回傳 true */
    done(kind, id) { if (!this.s[kind][id]) { this.s[kind][id] = Date.now(); this.save(); return true; } return false; },
    /* 答錯放回第 0 盒；答對則往後推 1、3、7 天，連過三關就從複習清單移除 */
    answer(id, ok) {
      const w = this.s.wrong[id], now = Date.now();
      if (!ok) this.s.wrong[id] = { b: 0, t: now, u: now };
      else if (w && w.b < 3 && w.t <= now) this.s.wrong[id] = { b: w.b + 1, t: now + [1, 3, 7][w.b] * DAY, u: now };
      else return;
      this.save();
    },
    /* 今天要複習的題號 */
    due() { const now = Date.now(); return Object.entries(this.s.wrong).filter(([, w]) => w.b < 3 && w.t <= now).map(([k]) => k); },
    /* 還在複習清單裡的題數 */
    waiting() { return Object.values(this.s.wrong).filter(w => w.b < 3).length; },
    /* 備份碼：只含進度，不含個人資料；還原時逐欄驗證再合併 */
    backup() { return JSON.stringify({ app: 'netlab', v: 1, data: this.s }); },
    restore(text) {
      let raw; try { raw = JSON.parse(text); } catch { return false; }
      if (!raw || raw.app !== 'netlab') return false;
      const b = clean({ ...obj(raw.data), reset: 0 }), min = this.s.reset + 1, up = v => Math.max(v, min);
      for (const k of ['done', 'labs']) for (const id in b[k]) b[k][id] = up(b[k][id]);
      for (const w of Object.values(b.wrong)) w.u = up(w.u);
      b.hist.forEach((h, i) => { if (h.t < min) h.t = min + b.hist.length - i; });
      this.s = merge(this.s, b); this.save(); return true;
    },
    /* 清除全部進度與實驗存檔，保留使用偏好 */
    reset() { const p = this.s.pref; this.s = clean({ reset: Date.now() - 1, pref: { ...p, last: '' } }); for (const l of NL.labs) ls.del('netlab.lab.' + l.id); ls.del('netlab.exam'); this.save(); }
  };
  /* 同時開兩個分頁時，另一頁存檔後這裡要跟著更新，否則下次存檔會把對方的進度蓋掉。pref 保留同一個物件，因為頁面正在使用它 */
  if (window.addEventListener) window.addEventListener('storage', e => { if (e.key !== KEY) return; const { pref, ...rest } = clean(ls.get(KEY)); Object.assign(st.s, rest); Object.assign(st.s.pref, pref); });
  NL.store = st;
}
