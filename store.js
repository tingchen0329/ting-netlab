'use strict';
/* 進度保存：先存在瀏覽器，登入時再同步到使用者私人的雲端資料。所有讀入的資料都會驗證。 */
window.NL = window.NL || {};
{
  const KEY = 'netlab.v1', DAY = 864e5, MAX = 4e12;
  const mem = {};
  const ls = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return mem[k] ? JSON.parse(mem[k]) : null; } },
    set(k, v) { const s = JSON.stringify(v); mem[k] = s; try { localStorage.setItem(k, s); } catch { /* 無痕模式或空間不足：改存在記憶體 */ } },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch { /* 同上 */ } }
  };
  const num = (v, lo, hi) => (typeof v === 'number' && v >= lo && v <= hi ? v : null);
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const lessons = new Set(NL.lessons.map(l => l.id)), labs = new Set(NL.labs.map(l => l.id)), exams = new Set(NL.exams.map(e => e.id));

  function clean(raw) {
    const r = obj(raw), reset = num(r.reset, 0, MAX) || 0, stamp = (o, ids) => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => ids.has(k) && num(v, reset + 1, MAX)));
    const wrong = {};
    for (const [k, w] of Object.entries(obj(r.wrong))) { const x = obj(w); if (NL.byId.has(k) && num(x.b, 0, 3) !== null && num(x.t, 0, MAX) !== null && num(x.u, reset + 1, MAX)) wrong[k] = { b: x.b, t: x.t, u: x.u }; }
    const hist = (Array.isArray(r.hist) ? r.hist : []).filter(h => h && exams.has(h.e) && num(h.s, 0, 100) !== null && num(h.n, 1, 200) && num(h.t, reset + 1, MAX)).map(h => ({ e: h.e, s: h.s, n: h.n, t: h.t })).sort((a, b) => b.t - a.t).slice(0, 30);
    const p = obj(r.pref);
    return { reset, done: stamp(r.done, lessons), labs: stamp(r.labs, labs), wrong, hist, pref: { auto: !!p.auto, speed: [0.5, 1, 2].includes(p.speed) ? p.speed : 1, last: lessons.has(p.last) ? p.last : '', music: p.music !== false } };
  }
  function merge(a, b) {
    const m = { reset: Math.max(a.reset, b.reset), done: { ...b.done, ...a.done }, labs: { ...b.labs, ...a.labs }, wrong: { ...b.wrong }, hist: [], pref: { ...a.pref, last: a.pref.last || b.pref.last } };
    for (const [k, w] of Object.entries(a.wrong)) if (!m.wrong[k] || w.u >= m.wrong[k].u) m.wrong[k] = w;
    m.hist = [...new Map([...a.hist, ...b.hist].map(h => [h.t, h])).values()];
    return clean(m);
  }

  const st = {
    s: clean(ls.get(KEY)), cloud: false, ls,
    save() { ls.set(KEY, this.s); this.push(); },
    push() { if (!this.ref) return; clearTimeout(this.tm); this.tm = setTimeout(() => this.flush(), 1200); },
    async flush() {
      if (!this.ref) return;
      if (this.busy) { this.again = true; return; }
      this.busy = true;
      try { await this.ref.set(JSON.parse(JSON.stringify(this.s))); this.cloud = true; } catch { this.cloud = false; }
      this.busy = false;
      if (this.again) { this.again = false; this.flush(); }
    },
    async connect(onChange) {
      try {
        if (!window.claude || !claude.use) return;
        const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
        const id = db && user && await user.id();
        if (!id) return;
        const ref = db.doc(`data/users/${id}/progress`), snap = await ref.get();
        if (snap.metadata && snap.metadata.fromCache && !snap.exists) return;
        if (snap.exists) this.s = merge(this.s, clean(snap.data()));
        this.ref = ref; this.cloud = true;
        ls.set(KEY, this.s);
        await this.flush();
        onChange();
      } catch { this.cloud = false; }
    },
    done(kind, id) { if (!this.s[kind][id]) { this.s[kind][id] = Date.now(); this.save(); return true; } return false; },
    /* 答錯放回第 0 盒；答對則往後推 1、3、7 天，連過三關就從複習清單移除 */
    answer(id, ok) {
      const w = this.s.wrong[id], now = Date.now();
      if (!ok) this.s.wrong[id] = { b: 0, t: now, u: now };
      else if (w && w.b < 3 && w.t <= now) this.s.wrong[id] = { b: w.b + 1, t: now + [1, 3, 7][w.b] * DAY, u: now };
      else return;
      this.save();
    },
    due() { const now = Date.now(); return Object.entries(this.s.wrong).filter(([, w]) => w.b < 3 && w.t <= now).map(([k]) => k); },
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
    reset() { const p = this.s.pref; this.s = clean({ reset: Date.now() - 1, pref: { ...p, last: '' } }); for (const l of NL.labs) ls.del('netlab.lab.' + l.id); ls.del('netlab.exam'); this.save(); }
  };
  NL.store = st;
}
