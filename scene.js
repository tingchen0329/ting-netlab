'use strict';
/* 3D 教學舞台：以宣告式資料描述拓樸與步驟，負責繪製裝置、連線、區域與封包動畫。 */
window.NL = window.NL || {};
{
  const COLORS = { o: 0xff7a1a, b: 0x1677c9, g: 0x1f9d6b, r: 0xd92d4a, y: 0xf2b705, p: 0x7a5bd6, w: 0xffffff, k: 0x10223a, s: 0x4fb3e8 };
  const LAYER = { DATA: 0xffffff, TCP: 0xf2b705, UDP: 0xf2b705, IP: 0x1f9d6b, ETH: 0x1677c9, TAG: 0xff7a1a, GRE: 0x7a5bd6, ESP: 0xd92d4a, VXLAN: 0x7a5bd6, MPLS: 0xff7a1a, SGT: 0xd92d4a, WIFI: 0x4fb3e8, 'IP2': 0x0f6e4a };
  const SEP = { '-': 'cable', '~': 'arc', '.': 'air' };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  class Stage {
    constructor(host) {
      this.host = host;
      this.labels = document.createElement('div');
      this.labels.className = 'labels';
      this.speed = 1; this.playing = true; this.visible = true;
      this.nodes = {}; this.links = {}; this.zones = {}; this.flights = [];
      this.az = 0; this.el = 0.72; this.zoom = 1;
      this.onCycle = null; this.onPick = null;
      THREE.ColorManagement.legacyMode = false; /* r149 以此開啟正確的 sRGB 色彩 */
      try {
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      } catch { this.renderer = null; return; }
      this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.scene = new THREE.Scene();
      this.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 300);
      this.hemi = new THREE.HemisphereLight(0xffffff, 0x8fb8d4, 0.62);
      this.sun = new THREE.DirectionalLight(0xffffff, 0.72);
      this.sun.position.set(-9, 18, 10);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(1024, 1024);
      Object.assign(this.sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 60 });
      this.sun.shadow.bias = -0.0008;
      this.scene.add(this.hemi, this.sun);
      this.geo = new Map(); this.mat = new Map();
      const c = this.renderer.domElement;
      c.setAttribute('aria-hidden', 'true');
      host.append(c, this.labels);
      this.bindPointer(c);
      this.sizer = new ResizeObserver(() => this.resize());
      this.sizer.observe(host);
      this.seen = new IntersectionObserver(e => { this.visible = e[0].isIntersecting; this.wake(); });
      this.seen.observe(host);
      document.addEventListener('visibilitychange', () => this.wake());
      this.themer = new MutationObserver(() => this.theme());
      this.themer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.theme());
      c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
      c.addEventListener('webglcontextrestored', () => { this.lost = false; this.wake(); });
      this.theme();
    }
    get ok() { return !!this.renderer; }

    theme() {
      if (!this.ok) return;
      this.dark = getComputedStyle(this.host).color.match(/\d+/g).slice(0, 3).reduce((a, b) => a + +b, 0) > 380;
      this.hemi.intensity = this.dark ? 0.7 : 0.62;
      this.sun.intensity = this.dark ? 0.8 : 0.72;
      if (this.def) this.load(this.def, true); else this.draw();
    }

    /* ---------- 材質與幾何快取 ---------- */
    m(color, opt = {}) {
      const k = color + JSON.stringify(opt);
      if (!this.mat.has(k)) this.mat.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.04, ...opt }));
      return this.mat.get(k);
    }
    g(key, make) {
      if (!this.geo.has(key)) this.geo.set(key, make());
      return this.geo.get(key);
    }
    rbox(w, h, d, color, r = 0.12, opt) {
      const geo = this.g(`r${w},${h},${d},${r}`, () => {
        const b = Math.min(0.05, h / 4), x = w / 2 - b, z = d / 2 - b, s = new THREE.Shape();
        r = Math.min(r, x, z);
        s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r);
        s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z);
        s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r);
        s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
        const e = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 5 });
        e.rotateX(-Math.PI / 2); e.translate(0, b, 0);
        return e;
      });
      const mesh = new THREE.Mesh(geo, this.m(color, opt));
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    }
    cyl(r1, r2, h, color, seg = 32, opt) {
      const mesh = new THREE.Mesh(this.g(`c${r1},${r2},${h},${seg}`, () => new THREE.CylinderGeometry(r1, r2, h, seg)), this.m(color, opt));
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    }
    ball(r, color, opt) {
      const mesh = new THREE.Mesh(this.g(`s${r}`, () => new THREE.SphereGeometry(r, 20, 14)), this.m(color, opt));
      mesh.castShadow = true;
      return mesh;
    }
    at(mesh, x, y, z) { mesh.position.set(x, y, z); return mesh; }

    /* 裝置頂面的方向箭頭，用來辨識交換器與路由器 */
    arrows(kind, y, size) {
      const g = new THREE.Group(), white = this.m(0xffffff, { roughness: 0.9 });
      const arrow = (x, z, rot) => {
        const a = new THREE.Group();
        const bar = new THREE.Mesh(this.g('abar', () => new THREE.BoxGeometry(0.42, 0.03, 0.09)), white);
        const tip = new THREE.Mesh(this.g('atip', () => { const c = new THREE.ConeGeometry(0.13, 0.2, 3); c.rotateZ(-Math.PI / 2); c.scale(1, 0.15, 1); return c; }), white);
        tip.position.x = 0.27; a.add(bar, tip); a.position.set(x, y, z); a.rotation.y = rot; g.add(a);
      };
      if (kind === 'switch') { arrow(0.35, -0.24, 0); arrow(-0.35, -0.08, Math.PI); arrow(0.35, 0.1, 0); arrow(-0.35, 0.26, Math.PI); }
      else for (let i = 0; i < 4; i++) { const r = i * Math.PI / 2 + Math.PI / 4; arrow(Math.cos(r) * 0.42, -Math.sin(r) * 0.42, i % 2 ? r : r + Math.PI); }
      g.scale.setScalar(size);
      g.position.y = y * (1 - size);
      return g;
    }

    device(type, arg) {
      const g = new THREE.Group(), blue = 0x1677c9, deep = 0x10223a, grey = this.dark ? 0x9fb6cc : 0xdfeaf2, orange = 0xff7a1a;
      const leds = (n, x0, dx, y, z) => { for (let i = 0; i < n; i++) g.add(this.at(new THREE.Mesh(this.g('led', () => new THREE.BoxGeometry(0.13, 0.12, 0.03)), this.m(i % 4 === 3 ? 0xf2b705 : 0x5be3a4, { emissive: i % 4 === 3 ? 0x806000 : 0x1d7a50 })), x0 + i * dx, y, z)); };
      switch (type) {
        case 'pc':
          g.add(this.rbox(0.9, 0.08, 0.55, grey), this.at(this.rbox(0.14, 0.4, 0.1, grey, 0.03), 0, 0.06, 0));
          g.add(this.at(this.rbox(1.5, 0.95, 0.12, deep, 0.05), 0, 0.42, 0), this.at(this.rbox(1.34, 0.79, 0.04, 0x8fd3ff, 0.01, { emissive: 0x2a7fb5, emissiveIntensity: 0.4 }), 0, 0.5, 0.06));
          break;
        case 'laptop': {
          g.add(this.rbox(1.3, 0.08, 0.85, grey));
          const s = this.at(this.rbox(1.3, 0.85, 0.07, deep, 0.03), 0, 0.06, -0.4); s.rotation.x = -0.25;
          const f = this.at(this.rbox(1.14, 0.69, 0.03, 0x8fd3ff, 0.01, { emissive: 0x2a7fb5, emissiveIntensity: 0.4 }), 0, 0.14, -0.36); f.rotation.x = -0.25;
          g.add(s, f); break;
        }
        case 'phone': g.add(this.rbox(0.55, 1, 0.14, deep, 0.05), this.at(this.rbox(0.45, 0.82, 0.04, 0x8fd3ff, 0.01, { emissive: 0x2a7fb5, emissiveIntensity: 0.4 }), 0, 0.09, 0.07)); break;
        case 'server':
          g.add(this.rbox(1, 1.8, 0.95, deep));
          for (let i = 0; i < 4; i++) g.add(this.at(this.rbox(0.84, 0.3, 0.06, 0x2c4a6b, 0.02), 0, 0.16 + i * 0.4, 0.46));
          for (let i = 0; i < 4; i++) leds(2, 0.12, 0.18, 0.31 + i * 0.4, 0.51);
          break;
        case 'switch': g.add(this.rbox(2, 0.42, 1.2, blue)); leds(8, -0.77, 0.22, 0.2, 0.61); g.add(this.arrows('switch', 0.44, 1)); break;
        case 'core': g.add(this.rbox(2.1, 0.85, 1.3, 0x0f5c9e)); leds(8, -0.77, 0.22, 0.24, 0.66); leds(8, -0.77, 0.22, 0.58, 0.66); g.add(this.arrows('router', 0.88, 0.9)); break;
        case 'cx': g.add(this.rbox(2, 0.42, 1.2, orange)); leds(8, -0.77, 0.22, 0.2, 0.61); g.add(this.arrows('switch', 0.44, 1)); break;
        case 'router': g.add(this.at(this.cyl(0.85, 0.85, 0.55, blue), 0, 0.28, 0), this.at(this.cyl(0.79, 0.85, 0.06, 0x3f9be0), 0, 0.58, 0), this.arrows('router', 0.63, 1)); break;
        case 'fw':
          for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) g.add(this.at(this.rbox(r % 2 ? 0.58 : 0.6, 0.3, 0.55, (r + c) % 2 ? 0xd9552f : 0xe8703f, 0.03), (c - 1) * 0.63 + (r % 2 ? 0.14 : -0.08), r * 0.33, 0));
          break;
        case 'ap': g.add(this.at(this.cyl(0.62, 0.74, 0.2, 0xffffff), 0, 1.35, 0), this.at(this.cyl(0.07, 0.07, 1.3, grey, 12), 0, 0.65, 0), this.at(this.cyl(0.4, 0.45, 0.08, grey), 0, 0.04, 0), this.at(this.ball(0.08, orange, { emissive: orange, emissiveIntensity: 0.6 }), 0, 1.48, 0)); break;
        case 'gw': g.add(this.rbox(1.9, 0.6, 1.2, 0xffffff), this.at(this.rbox(1.92, 0.12, 1.22, orange), 0, 0.24, 0)); leds(6, -0.6, 0.24, 0.48, 0.61); break;
        case 'wlc': g.add(this.rbox(1.9, 0.6, 1.2, 0xffffff), this.at(this.rbox(1.92, 0.12, 1.22, blue), 0, 0.24, 0)); leds(6, -0.6, 0.24, 0.48, 0.61); break;
        case 'cloud': [[0, 0.75, 0, 0.8], [-0.85, 0.55, 0.05, 0.56], [0.85, 0.58, 0, 0.6], [0.35, 0.5, 0.45, 0.52], [-0.4, 0.5, 0.4, 0.5]].forEach(([x, y, z, r]) => g.add(this.at(this.ball(r, this.dark ? 0xbcd6ea : 0xffffff), x, y, z))); break;
        case 'brain': g.add(this.at(this.cyl(0.75, 0.75, 0.16, deep), 0, 0.08, 0)); for (let i = 0; i < 3; i++) g.add(this.at(this.cyl(0.62, 0.62, 0.3, i === 1 ? 0x4fb3e8 : 0x7a5bd6), 0, 0.36 + i * 0.4, 0)); break;
        case 'bar': { const [w, col] = arg; g.add(this.rbox(w, 0.9, 1.5, COLORS[col], 0.1)); break; }
        case 'step': { const [h, col] = arg; g.add(this.rbox(4.3, h, 4.3, COLORS[col], 0.5)); g.userData.top = h; break; }
        default: g.add(this.rbox(1, 0.6, 1, grey));
      }
      return g;
    }

    /* ---------- 載入場景 ---------- */
    clear() {
      if (!this.ok) return;
      this.killFlights();
      for (const o of [...this.scene.children]) if (o !== this.sun && o !== this.hemi) {
        this.scene.remove(o);
        o.traverse(x => { if (x.userData.own) x.geometry.dispose(); });
      }
      this.labels.textContent = '';
      this.nodes = {}; this.links = {}; this.zones = {};
    }
    label(text, cls) {
      const d = document.createElement('div');
      d.className = 'lb ' + (cls || '');
      const [a, ...b] = String(text).split('\n');
      const s = document.createElement('b'); s.textContent = a; d.append(s);
      if (b.length) { const i = document.createElement('i'); i.textContent = b.join(' '); d.append(i); }
      this.labels.append(d);
      return d;
    }
    load(def, keep) {
      if (!this.ok) return;
      const step = this.step;
      this.clear();
      for (const m of this.mat.values()) m.dispose();
      this.mat.clear();
      this.def = def;
      const P = Object.values(def.nodes).map(n => [n[1], n[2]]);
      let x0 = Math.min(...P.map(p => p[0])) - 1.7, x1 = Math.max(...P.map(p => p[0])) + 1.7, z0 = Math.min(...P.map(p => p[1])) - 1.6, z1 = Math.max(...P.map(p => p[1])) + 1.6;
      for (const z of Object.values(def.zones || {})) { x0 = Math.min(x0, z[0] - z[2] / 2 - 0.3); x1 = Math.max(x1, z[0] + z[2] / 2 + 0.3); z0 = Math.min(z0, z[1] - z[3] / 2 - 0.3); z1 = Math.max(z1, z[1] + z[3] / 2 + 0.3); }
      this.mid = new THREE.Vector3((x0 + x1) / 2, 0.4, (z0 + z1) / 2);
      if (!def.bare) {
        const base = this.at(this.rbox(x1 - x0, 0.4, z1 - z0, this.dark ? 0x17334d : 0xffffff, 0.7), this.mid.x, -0.42, this.mid.z);
        this.scene.add(base);
      }
      for (const [id, z] of Object.entries(def.zones || {})) {
        const [x, zz, w, d, col, text] = z;
        const mesh = this.at(this.rbox(w, 0.06, d, COLORS[col], 0.4, { transparent: true, opacity: this.dark ? 0.42 : 0.3 }), x, 0, zz);
        mesh.castShadow = false;
        this.scene.add(mesh);
        this.zones[id] = { mesh, lb: this.label(text, 'zone z-' + col), pos: new THREE.Vector3(x, 0.05, zz + d / 2 - 0.25) };
      }
      for (const [id, n] of Object.entries(def.nodes)) {
        const [type, x, z, text, o = {}] = n, g = this.device(type, o.arg);
        g.position.set(x, o.y || 0, z);
        if (o.scale) g.scale.setScalar(o.scale);
        this.scene.add(g);
        const h = new THREE.Box3().setFromObject(g).max.y, lb = text ? this.label(text, o.go ? 'go' : '') : null;
        if (lb && o.go) { lb.setAttribute('role', 'button'); lb.tabIndex = 0; lb.onclick = () => this.onPick && this.onPick(o.go); lb.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lb.onclick(); } }; }
        const ring = new THREE.Mesh(this.g('ring', () => { const t = new THREE.TorusGeometry(1.35, 0.07, 8, 48); t.rotateX(Math.PI / 2); return t; }), this.m(0xff7a1a, { emissive: 0xff7a1a, emissiveIntensity: 0.35 }));
        ring.position.set(x, (o.y || 0) + 0.1, z); ring.visible = false; this.scene.add(ring);
        this.nodes[id] = { g, lb, ring, tag: null, pos: g.position, port: new THREE.Vector3(x, (o.y || 0) + (o.port ?? 0.42), z), top: new THREE.Vector3(x, h + 0.12, z), type };
      }
      for (const s of (def.links || '').split(/\s+/).filter(Boolean)) {
        const m = s.match(/^(\w+)([-~.])(\w+)$/);
        if (!m || !this.nodes[m[1]] || !this.nodes[m[3]]) throw new Error('連線定義錯誤：' + s);
        this.addLink(m[1], m[3], SEP[m[2]]);
      }
      if (!keep) { this.az = def.az || 0; this.el = def.el || 0.72; this.zoom = 1; }
      this.fit();
      if (step) this.go(step.i); else this.draw();
    }
    curve(a, b, kind) {
      const A = this.nodes[a].port, B = this.nodes[b].port;
      if (kind !== 'arc') return new THREE.LineCurve3(A, B);
      const M = A.clone().add(B).multiplyScalar(0.5); M.y += 1.6 + A.distanceTo(B) * 0.22;
      return new THREE.QuadraticBezierCurve3(A, M, B);
    }
    addLink(a, b, kind) {
      const c = this.curve(a, b, kind), group = new THREE.Group(), L = { a, b, kind, c, group, state: '' };
      if (kind === 'air') {
        const n = Math.max(4, Math.round(c.getLength() / 0.45));
        for (let i = 1; i < n; i++) { const s = this.ball(0.06, 0x4fb3e8); s.castShadow = false; s.position.copy(c.getPoint(i / n)); group.add(s); }
      } else {
        const tube = (from, to, r) => {
          const sub = new THREE.CatmullRomCurve3(Array.from({ length: kind === 'arc' ? 14 : 2 }, (_, i, n = kind === 'arc' ? 13 : 1) => c.getPoint(from + (to - from) * i / n)));
          const t = new THREE.Mesh(new THREE.TubeGeometry(sub, kind === 'arc' ? 26 : 1, r, 8), this.m(0x5b7c99));
          t.userData.own = true; t.castShadow = kind !== 'arc'; return t;
        };
        const r = kind === 'arc' ? 0.05 : 0.065;
        L.whole = tube(0, 1, r); L.cut = [tube(0, 0.36, r), tube(0.64, 1, r)];
        group.add(L.whole, ...L.cut);
        const no = new THREE.Group();
        const disc = this.cyl(0.32, 0.32, 0.1, 0xd92d4a, 24); disc.rotation.x = Math.PI / 2;
        no.add(disc, this.at(this.rbox(0.4, 0.1, 0.14, 0xffffff, 0.02), 0, -0.05, 0));
        no.position.copy(c.getPoint(0.5)); no.position.y += 0.42; L.no = no; group.add(no);
      }
      this.scene.add(group);
      this.links[a + '|' + b] = L;
      this.paint(L, 'up');
    }
    findLink(a, b, kind) {
      const hit = this.links[a + '|' + b] || this.links[b + '|' + a];
      return hit && (!kind || hit.kind === kind) ? hit : null;
    }
    paint(L, s) {
      L.state = s;
      L.group.visible = s !== 'hide';
      if (L.kind === 'air') return;
      const down = s === 'down';
      L.whole.visible = !down; L.cut.forEach(x => { x.visible = down; });
      const base = L.kind === 'arc' ? 0x7a5bd6 : (this.dark ? 0x7fa3c4 : 0x5b7c99);
      const mat = this.m({ hot: 0xff7a1a, good: 0x1f9d6b, block: 0x9fb0c0, down: 0xd92d4a }[s] || base);
      L.whole.material = mat; L.cut.forEach(x => { x.material = mat; });
      L.no.visible = s === 'block';
    }

    /* ---------- 步驟狀態 ---------- */
    merge(base, add) {
      const o = { ...base, ...add };
      for (const k of ['tags', 'links']) o[k] = { ...(base[k] || {}), ...((add || {})[k] || {}) };
      return o;
    }
    stateAt(i) {
      let s = { tags: {}, links: {} };
      for (let k = 0; k <= i; k++) { s = this.merge(s, this.def.steps[k][2] || {}); if (k < i) for (const f of (this.def.steps[k][3] || []).flat()) if (f.s) s = this.merge(s, f.s); }
      s.hi = (this.def.steps[i][2] || {}).hi || [];
      return s;
    }
    apply(s) {
      this.cur = s;
      const hide = new Set(s.hide || []), off = new Set(s.off || []);
      for (const [id, n] of Object.entries(this.nodes)) {
        const show = !hide.has(id);
        n.g.visible = show; if (n.lb) n.lb.hidden = !show;
        n.ring.visible = show && n.type !== 'bar' && s.hi.includes(id);
        n.g.rotation.z = off.has(id) ? 0.35 : 0;
        const t = off.has(id) ? '故障' : s.tags[id];
        if (!show || !t) { if (n.tag) { n.tag.remove(); n.tag = null; } } else {
          if (!n.tag) { n.tag = this.label('', 'tag'); }
          n.tag.firstChild.textContent = t; n.tag.classList.toggle('bad', off.has(id)); n.tag.w = 0;
        }
      }
      for (const L of Object.values(this.links)) {
        const st = s.links[L.a + '-' + L.b] || s.links[L.b + '-' + L.a] || (s.links['*' + L.kind]) || 'up';
        this.paint(L, hide.has(L.a) || hide.has(L.b) ? 'hide' : st);
      }
      for (const [id, z] of Object.entries(this.zones)) { const v = !(s.noz || []).includes(id); z.mesh.visible = v; z.lb.hidden = !v; }
      if (this.onTable) this.onTable(s.tbl || null);
    }
    go(i) {
      if (!this.ok || !this.def || !this.def.steps) return;
      this.killFlights();
      this.step = { i, fx: this.def.steps[i][3] || [], k: 0, wait: 0.25 };
      this.apply(this.stateAt(i));
      this.wake(); this.draw();
    }
    killFlights() { for (const f of this.flights) { this.scene.remove(f.g); f.lb.remove(); } this.flights = []; }

    launch(f) {
      const segs = [], re = /([>~])(\w+)/g; let from = f.p.match(/^\w+/)[0], m;
      while ((m = re.exec(f.p))) {
        const L = this.findLink(from, m[2], m[1] === '~' ? 'arc' : null);
        let c = L && L.kind !== 'arc' || L && m[1] === '~' ? L.c : this.curve(from, m[2], m[1] === '~' ? 'arc' : 'cable');
        const rev = L && L.a !== from; segs.push({ c, rev, len: c.getLength() }); from = m[2];
      }
      const g = new THREE.Group(), layers = f.L || null;
      if (layers) {
        const w = 0.26; layers.forEach((k, i) => g.add(this.at(this.rbox(w, 0.5, 0.5, LAYER[k] ?? COLORS[f.c || 'o'], 0.05), (i - (layers.length - 1) / 2) * (w + 0.02), -0.25, 0)));
      } else g.add(this.at(this.rbox(0.5, 0.5, 0.5, COLORS[f.c || 'o'], 0.08, { emissive: COLORS[f.c || 'o'], emissiveIntensity: 0.25 }), 0, -0.25, 0));
      g.scale.setScalar(1.25);
      this.scene.add(g);
      const lb = this.label(f.n || '', 'pkt c-' + (f.c || 'o'));
      if (!f.n) lb.hidden = true;
      const F = { f, g, lb, segs, len: segs.reduce((a, s) => a + s.len, 0), t: -(f.at || 0), pos: new THREE.Vector3() };
      this.flights.push(F); this.place(F);
    }
    place(F) {
      const v = 4.6, d = Math.max(0, F.t) * v, end = F.len || 2.4 * v; let r = Math.min(d, F.len), s = F.segs[0];
      for (const x of F.segs) { s = x; if (r <= x.len) break; r -= x.len; }
      const u = Math.min(1, r / (s.len || 1));
      s.c.getPoint(s.rev ? 1 - u : u, F.pos); F.pos.y += F.len ? 0.5 : 1.7;
      F.g.position.copy(F.pos);
      F.g.visible = F.t >= 0; F.lb.hidden = !F.f.n || F.t < 0;
      const done = d >= end;
      if (done && F.f.drop) { const k = Math.min(1, (F.t - end / v) / 0.5); F.g.scale.setScalar(Math.max(0.01, 1.25 * (1 - k))); F.g.position.y -= k * 0.3; F.lb.classList.add('bad'); F.gone = k >= 1; } else F.gone = done;
    }
    /* 以秒為單位推進動畫；測試可直接呼叫 */
    tick(dt) {
      const S = this.step;
      if (!S) return;
      if (this.flights.length) {
        for (const F of this.flights) { F.t += dt; this.place(F); }
        if (this.flights.every(F => F.gone)) {
          const patches = this.flights.map(F => F.f.s).filter(Boolean);
          this.killFlights();
          if (patches.length) { let s = this.cur; for (const p of patches) s = this.merge(s, p); s.hi = patches[patches.length - 1].hi || this.cur.hi; this.apply(s); }
          S.k++; S.wait = 0.3;
          if (S.k >= S.fx.length) S.wait = 2.2;
        }
        return;
      }
      S.wait -= dt;
      if (S.wait > 0) return;
      if (S.k < S.fx.length) { for (const f of [S.fx[S.k]].flat()) this.launch(f); return; }
      if (this.onCycle && this.onCycle(S.i)) return;
      if (S.fx.length) { S.k = 0; S.wait = 0.4; if (S.once) { this.step = { ...S, fx: [], wait: 1e9 }; } else this.apply(this.stateAt(S.i)); } else S.wait = 5;
    }
    /* 實驗室用：單次播放指定路徑 */
    shoot(fx) { if (!this.ok || !this.def) return; this.killFlights(); this.step = { i: 0, fx, k: 0, wait: 0, once: true }; this.playing = true; this.wake(); }

    /* ---------- 鏡頭與繪製 ---------- */
    resize() {
      if (!this.ok) return;
      const w = this.host.clientWidth, h = this.host.clientHeight;
      if (!w || !h) return;
      this.w = w; this.h = h;
      this.renderer.setSize(w, h, false);
      this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
      for (const l of this.labels.children) l.w = 0;
      this.fit(); this.draw();
    }
    aim(dist) {
      const d = new THREE.Vector3(Math.sin(this.az) * Math.cos(this.el), Math.sin(this.el), Math.cos(this.az) * Math.cos(this.el));
      this.cam.position.copy(this.mid).addScaledVector(d, dist);
      this.cam.lookAt(this.mid); this.cam.updateMatrixWorld();
    }
    fit() {
      if (!this.def || !this.w) return;
      const pts = Object.values(this.nodes).flatMap(n => [[-1, 0.3, 0], [1, 0.3, 0], [0, 0, 1.2]].map(([x, y, z]) => new THREE.Vector3(n.pos.x + x, y ? n.top.y + y : n.pos.y, n.pos.z + z))), v = new THREE.Vector3();
      const padX = Math.min(0.9, 1 - 96 / this.w), padY = 1 - 60 / this.h;
      let d = 8;
      for (; d < 90; d *= 1.05) { this.aim(d); if (pts.every(p => { v.copy(p).project(this.cam); return Math.abs(v.x) < padX && Math.abs(v.y) < padY; })) break; }
      this.dist = d;
    }
    bindPointer(c) {
      let last = null;
      c.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; try { c.setPointerCapture(e.pointerId); } catch { /* 指標已釋放 */ } });
      c.addEventListener('pointermove', e => {
        if (!last) return;
        this.az -= (e.clientX - last[0]) * 0.008;
        if (e.pointerType === 'mouse') this.el = Math.max(0.2, Math.min(1.4, this.el + (e.clientY - last[1]) * 0.006));
        last = [e.clientX, e.clientY]; this.draw();
      });
      const end = () => { last = null; };
      c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    }
    view(k) {
      if (!this.ok) return;
      if (k === 'reset') { this.az = this.def.az || 0; this.el = this.def.el || 0.72; this.zoom = 1; this.fit(); }
      else if (k === 'left') this.az -= 0.4; else if (k === 'right') this.az += 0.4;
      else this.zoom = Math.max(0.5, Math.min(1.8, this.zoom * (k === 'in' ? 0.85 : 1.18)));
      this.draw();
    }
    put(lb, p, dy, boxes) {
      if (!lb || lb.hidden) return;
      const v = this._v || (this._v = new THREE.Vector3());
      v.copy(p).project(this.cam);
      if (!lb.w) { lb.w = lb.offsetWidth; lb.hh = lb.offsetHeight; }
      let x = (v.x + 1) / 2 * this.w, y = (1 - v.y) / 2 * this.h - lb.hh + dy;
      x = Math.max(lb.w / 2 + 4, Math.min(this.w - lb.w / 2 - 4, x));
      const y0 = y, hit = () => boxes.find(b => Math.abs(b.x - x) < (b.w + lb.w) / 2 && y < b.y + b.h && b.y < y + lb.hh);
      let h, t = 0;
      /* 先往上找空位；頂到邊界就改往下找 */
      while (t++ < 8 && (h = hit())) y = h.y - lb.hh - 2;
      if (y < 2) { y = Math.max(2, y0); t = 0; while (t++ < 8 && (h = hit())) y = h.y + h.h + 2; }
      y = Math.max(2, Math.min(this.h - lb.hh - 2, y));
      boxes.push({ x, y, w: lb.w, h: lb.hh });
      lb.style.transform = `translate(${(x - lb.w / 2).toFixed(1)}px,${y.toFixed(1)}px)`;
    }
    draw() {
      if (!this.ok || !this.def || !this.w || this.lost) return;
      this.aim(this.dist * this.zoom);
      this.renderer.render(this.scene, this.cam);
      const boxes = [];
      /* 由近到遠放標籤，讓前方物件的標籤留在原位 */
      const near = n => n.top.distanceTo(this.cam.position);
      for (const n of Object.values(this.nodes).sort((a, b) => near(a) - near(b))) { this.put(n.lb, n.top, -3, boxes); this.put(n.tag, n.top, 0, boxes); }
      for (const z of Object.values(this.zones)) this.put(z.lb, z.pos, 8, boxes);
      for (const F of this.flights) this.put(F.lb, F.pos, -14, boxes);
    }
    wake() {
      if (!this.ok || this.raf) return;
      let prev = 0;
      const loop = now => {
        this.raf = 0;
        if (!this.visible || document.hidden || !this.def || this.manual) return;
        const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0; prev = now;
        if (this.playing && this.step) { this.tick(dt * this.speed); this.draw(); }
        if (this.playing && this.step) this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    }
    play(on) { this.playing = on; this.wake(); }
    move(host) { if (!this.ok) return; this.sizer.disconnect(); this.seen.disconnect(); this.host = host; host.append(this.renderer.domElement, this.labels); this.sizer.observe(host); this.seen.observe(host); this.visible = true; this.w = 0; this.resize(); }
    unload() { if (!this.ok) return; this.step = null; this.clear(); this.def = null; this.onCycle = this.onPick = this.onTable = null; }
  }
  NL.Stage = Stage;
  NL.reduced = reduced;
}
