'use strict';
/* 3D 教學舞台：把課程資料（scene、steps）畫成 3D 場景與封包動畫。
   ─ 場景資料 def ─
     nodes：{ 代號: [裝置種類, x, z, '名稱\n說明', { y 高度, scale 縮放, arg 種類參數, port 接線高度, go 點擊後的去處 }] }
     links：'a-b' 網路線、'a~b' 弧形通道（VPN、BGP…）、'a.b' 無線
     zones：{ 代號: [x, z, 寬, 深, 顏色, 文字] }
     steps：[標題, 說明, 狀態, 動畫]
   ─ 步驟狀態 ─ hi 醒目圈、tags 狀態標籤、links 連線顏色、hide 隱藏、off 故障、noz 隱藏區域、tbl 表格
   ─ 動畫 ─ 依序播放的「段」；同一段內的陣列會同時播放。每個封包是 { p 路徑, n 名稱, c 顏色, L 封包組成, drop 丟棄, at 延後秒數, s 到達後的狀態 }
   ─ 對外事件 ─ onTable 表格、onSay 旁白、onHop 封包到站、onCycle 一輪播完、onPick 點選標籤 */
window.NL = window.NL || {};
{
  /* 課程資料用的顏色代號 */
  const COLORS = { o: 0xff7a1a, b: 0x1677c9, g: 0x1f9d6b, r: 0xd92d4a, y: 0xf2b705, p: 0x7a5bd6, w: 0xffffff, k: 0x10223a, s: 0x4fb3e8 };
  /* 封包組成：[方塊顏色, 圖例文字]。由外到內排列，和真實封包的順序相同 */
  const LAYER = {
    DATA: [0xffffff, '資料'], TCP: [0xf2b705, 'TCP 標頭'], UDP: [0xf2b705, 'UDP 標頭'], IP: [0x1f9d6b, 'IP 標頭'], ETH: [0x1677c9, 'MAC 標頭'], ETH2: [0xff7a1a, '新的 MAC 標頭'],
    TAG: [0xff7a1a, 'VLAN 標籤'], GRE: [0x7a5bd6, 'GRE'], ESP: [0xd92d4a, 'ESP 加密'], VXLAN: [0x7a5bd6, 'VXLAN'], MPLS: [0xff7a1a, 'MPLS 外層標籤'], VPN: [0x7a5bd6, 'VPN 內層標籤'], SGT: [0xd92d4a, 'SGT 群組標籤'],
    SSH: [0xd92d4a, 'SSH 加密'], MACSEC: [0xd92d4a, 'MACsec 加密'], IP2: [0x0f6e4a, '外層 IP 標頭']
  };
  /* 連線符號 → 種類 */
  const SEP = { '-': 'cable', '~': 'arc', '.': 'air' };
  /* 動畫節奏（秒；速度為每秒幾個場景單位） */
  const SPEED = 4.6, DWELL = 0.55, HOVER = 2.4, DROP = 0.9;
  const PKT = 1.25; /* 封包方塊的放大倍率 */
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smooth = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  const hex = n => '#' + n.toString(16).padStart(6, '0');

  class Stage {
    /* host：放置畫布的元素。建立失敗（沒有 WebGL）時 ok 為 false，其他方法都會直接返回 */
    constructor(host) {
      this.host = host;
      this.labels = document.createElement('div');
      this.labels.className = 'labels';
      this.speed = 1; this.playing = true; this.visible = true;
      this.nodes = {}; this.links = {}; this.zones = {}; this.flights = []; this.effects = []; this.time = 0;
      this.az = 0; this.el = 0.72; this.zoom = 1;
      this.onCycle = this.onPick = this.onTable = this.onSay = this.onHop = null;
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
      /* 快速捲動或換頁時，一次會收到好幾筆紀錄，最後一筆才是現在的狀態 */
      this.seen = new IntersectionObserver(e => { this.visible = e[e.length - 1].isIntersecting; this.wake(); });
      this.seen.observe(host);
      document.addEventListener('visibilitychange', () => this.wake());
      this.themer = new MutationObserver(() => this.theme());
      this.themer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.theme());
      c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
      c.addEventListener('webglcontextrestored', () => { this.lost = false; this.wake(); });
      /* 字型載入後文字寬度會變，要重新量標籤 */
      if (document.fonts) document.fonts.ready.then(() => this.resize());
      this.theme();
    }
    get ok() { return !!this.renderer; }

    /* 依頁面深淺色調整燈光，並用新顏色重建目前的場景 */
    theme() {
      if (!this.ok) return;
      this.dark = getComputedStyle(this.host).color.match(/\d+/g).slice(0, 3).reduce((a, b) => a + +b, 0) > 380;
      this.hemi.intensity = this.dark ? 0.7 : 0.62;
      this.sun.intensity = this.dark ? 0.8 : 0.72;
      if (this.def) this.load(this.def, true); else this.draw();
    }

    /* ---------- 材質與幾何快取 ---------- */
    /* 取得材質；相同參數共用一份 */
    m(color, opt = {}) {
      const k = color + JSON.stringify(opt);
      if (!this.mat.has(k)) this.mat.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.04, ...opt }));
      return this.mat.get(k);
    }
    /* 取得幾何形狀；key 相同就共用 */
    g(key, make) {
      if (!this.geo.has(key)) this.geo.set(key, make());
      return this.geo.get(key);
    }
    /* 圓角方塊：寬、高、深、顏色、圓角半徑 */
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
    /* 圓柱 */
    cyl(r1, r2, h, color, seg = 32, opt) {
      const mesh = new THREE.Mesh(this.g(`c${r1},${r2},${h},${seg}`, () => new THREE.CylinderGeometry(r1, r2, h, seg)), this.m(color, opt));
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    }
    /* 圓球 */
    ball(r, color, opt) {
      const mesh = new THREE.Mesh(this.g(`s${r}`, () => new THREE.SphereGeometry(r, 20, 14)), this.m(color, opt));
      mesh.castShadow = true;
      return mesh;
    }
    /* 設定位置後回傳同一個物件，方便連著寫 */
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

    /* 依種類組出裝置模型。藍色是 Cisco，橘色是 Aruba；新增裝置種類時加一個 case */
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
    /* 清空場景，只留燈光 */
    clear() {
      if (!this.ok) return;
      this.killFlights(); this.killEffects();
      for (const o of [...this.scene.children]) if (o !== this.sun && o !== this.hemi) {
        this.scene.remove(o);
        o.traverse(x => { if (x.userData.own) x.geometry.dispose(); });
      }
      this.labels.textContent = '';
      this.nodes = {}; this.links = {}; this.zones = {};
    }
    /* 建立浮在畫面上的文字標籤；換行後的內容用較淡的小字 */
    label(text, cls) {
      const d = document.createElement('div');
      d.className = 'lb ' + (cls || '');
      const [a, ...b] = String(text).split('\n');
      const s = document.createElement('b'); s.textContent = a; d.append(s);
      if (b.length) { const i = document.createElement('i'); i.textContent = b.join(' '); d.append(i); }
      this.labels.append(d);
      return d;
    }
    /* 載入場景。keep 為 true 時保留視角與步驟（切換深淺色時使用） */
    load(def, keep) {
      if (!this.ok) return;
      const step = keep && this.step; if (!keep) this.step = this.cur = null;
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
        this.nodes[id] = { g, lb, ring, tag: null, pos: g.position, port: new THREE.Vector3(x, (o.y || 0) + (o.port ?? 0.42), z), top: new THREE.Vector3(x, h + 0.12, z), front: new THREE.Vector3(x, o.y || 0, z + 0.95), type, name: String(text || '').split('\n')[0], size: o.scale || 1, pulse: 0, grow: 1 };
      }
      for (const s of (def.links || '').split(/\s+/).filter(Boolean)) {
        const m = s.match(/^(\w+)([-~.])(\w+)$/);
        if (!m || !this.nodes[m[1]] || !this.nodes[m[3]]) throw new Error('連線定義錯誤：' + s);
        this.addLink(m[1], m[3], SEP[m[2]]);
      }
      if (!keep) { this.home = this.angle(def, x1 - x0, z1 - z0); Object.assign(this, this.home); this.zoom = 1; }
      this.fit();
      if (step) this.go(step.i); else this.draw();
    }
    /* 預設視角。手機畫面窄：只有一排裝置時斜著看，裝置才不會縮得太小；有好幾排時從比較高的角度看，前後排的標籤才不會疊在一起 */
    angle(def, w, d) { const small = this.host.clientWidth < 520 && !def.bare, row = w > d * 3; return { az: def.az ?? (small && row ? 0.55 : 0), el: def.el ?? (small && !row ? 1.05 : 0.72) }; }
    /* 兩個裝置之間的路線：弧形通道往上拱，其餘是直線 */
    curve(a, b, kind) {
      const A = this.nodes[a].port, B = this.nodes[b].port;
      if (kind !== 'arc') return new THREE.LineCurve3(A, B);
      const M = A.clone().add(B).multiplyScalar(0.5); M.y += 1.6 + A.distanceTo(B) * 0.22;
      return new THREE.QuadraticBezierCurve3(A, M, B);
    }
    /* 畫一條連線。網路線另外準備「斷掉」與「封鎖」的樣子，切換狀態時只要顯示或隱藏 */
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
    /* 找出兩台裝置之間的連線，不分方向 */
    findLink(a, b, kind) {
      const hit = this.links[a + '|' + b] || this.links[b + '|' + a];
      return hit && (!kind || hit.kind === kind) ? hit : null;
    }
    /* 依狀態為連線上色：up 正常、hot 使用中、good 正常且強調、block 封鎖、down 斷線、hide 隱藏 */
    paint(L, s) {
      L.state = s;
      L.group.visible = s !== 'hide';
      if (L.kind === 'air') return;
      const down = s === 'down';
      L.whole.visible = !down; L.cut.forEach(x => { x.visible = down; });
      const base = L.kind === 'arc' ? 0x7a5bd6 : (this.dark ? 0x7fa3c4 : 0x5b7c99);
      const mat = L.mat = this.m({ hot: 0xff7a1a, good: 0x1f9d6b, block: 0x9fb0c0, down: 0xd92d4a }[s] || base);
      L.whole.material = mat; L.cut.forEach(x => { x.material = mat; });
      L.no.visible = s === 'block';
    }

    /* ---------- 步驟狀態 ---------- */
    /* 合併兩份狀態；tags 與 links 逐項合併，其他欄位直接取代 */
    merge(base, add) {
      const o = { ...base, ...add };
      for (const k of ['tags', 'links']) o[k] = { ...(base[k] || {}), ...((add || {})[k] || {}) };
      return o;
    }
    /* 算出第 i 步開始時的完整狀態：前面每一步的狀態與動畫結果會累加 */
    stateAt(i) {
      let s = { tags: {}, links: {} };
      for (let k = 0; k <= i; k++) { s = this.merge(s, this.def.steps[k][2] || {}); if (k < i) for (const f of (this.def.steps[k][3] || []).flat()) if (f.s) s = this.merge(s, f.s); }
      s.hi = (this.def.steps[i][2] || {}).hi || [];
      return s;
    }
    /* 把狀態套用到場景。原本隱藏的裝置出現時，會由小變大彈出來 */
    apply(s) {
      const first = !this.cur; this.cur = s; let nth = 0;
      const hide = new Set(s.hide || []), off = new Set(s.off || []);
      for (const [id, n] of Object.entries(this.nodes)) {
        const show = !hide.has(id);
        if (show && !n.g.visible && !first && this.playing) n.grow = -0.12 * nth++;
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
    /* 跳到第 i 步並從頭播放 */
    go(i) {
      if (!this.ok || !this.def || !this.def.steps) return;
      this.killFlights(); this.killEffects();
      for (const n of Object.values(this.nodes)) { n.grow = 1; n.pulse = 0; }
      this.step = { i, fx: this.def.steps[i][3] || [], k: 0, wait: 0.25 };
      this.apply(this.stateAt(i));
      this.say(this.step.fx.length ? [this.step.fx[0]].flat() : [], 'ready');
      this.pose(); this.wake(); this.draw();
    }
    killFlights() { for (const F of this.flights) { this.scene.remove(F.g, ...F.trail); F.lb.remove(); } this.flights = []; this.glow(); }
    killEffects() { for (const e of this.effects) { this.scene.remove(e.o); if (e.mat) e.mat.dispose(); } this.effects = []; }

    /* ---------- 封包 ---------- */
    /* 放出一個封包：先把路徑拆成一段一段，再排出「移動、停留」的時間表 */
    launch(f) {
      const plan = [], re = /([>~])(\w+)/g; let from = f.p.match(/^\w+/)[0], t = 0, m;
      while ((m = re.exec(f.p))) {
        const to = m[2];
        if (to === from) plan.push({ from, to, t0: t, t1: t += HOVER });
        else {
          const L = this.findLink(from, to, m[1] === '~' ? 'arc' : null), own = L && (L.kind !== 'arc' || m[1] === '~');
          const c = own ? L.c : this.curve(from, to, m[1] === '~' ? 'arc' : 'cable'), len = c.getLength();
          plan.push({ from, to, c, len, rev: own && L.a !== from, L: own ? L : null, t0: t, t1: t += len / SPEED });
        }
        t += DWELL; from = to; /* 每到一台裝置都停一下，讓人看清楚是誰在處理 */
      }
      const color = COLORS[f.c || 'o'], g = new THREE.Group(), parts = [];
      if (f.L) {
        const w = 0.26; f.L.forEach((k, i) => { const b = this.at(this.rbox(w, 0.5, 0.5, LAYER[k] ? LAYER[k][0] : color, 0.05), (i - (f.L.length - 1) / 2) * (w + 0.02), -0.25, 0); parts.push(b); g.add(b); });
      } else g.add(this.at(this.rbox(0.5, 0.5, 0.5, color, 0.08, { emissive: color, emissiveIntensity: 0.25 }), 0, -0.25, 0));
      g.scale.setScalar(PKT);
      const trail = [0.2, 0.15, 0.1].map(r => { const b = this.ball(r, color, { transparent: true, opacity: 0.45 }); b.castShadow = false; b.visible = false; return b; });
      this.scene.add(g, ...trail);
      const lb = this.label(f.n || '', 'pkt c-' + (f.c || 'o')), name = lb.firstChild; if (!f.n) lb.hidden = true;
      const F = { f, g, lb, name, parts, trail, plan, color, end: plan[plan.length - 1].t1, t: -(f.at || 0), k: -1, pos: new THREE.Vector3() };
      this.flights.push(F); this.place(F);
    }
    /* 封包在時間 t 的位置（寫入 out），回傳目前在時間表的哪一段。
       靠近裝置時升到頂部上方，封包才不會被機身擋住 */
    where(F, t, out) {
      let k = 0; while (k < F.plan.length - 1 && t >= F.plan[k + 1].t0) k++;
      const s = F.plan[k], A = this.nodes[s.from], B = this.nodes[s.to];
      if (!s.c) { out.copy(A.top); out.y += 0.75 + Math.sin(this.time * 3) * 0.05; return k; }
      const d = clamp((t - s.t0) * SPEED, 0, s.len), u = d / (s.len || 1);
      s.c.getPoint(s.rev ? 1 - u : u, out);
      const near = Math.min(1.5, s.len / 2), up = n => n.top.y + 0.42 - n.port.y;
      out.y += 0.45 + Math.max((up(A) - 0.45) * smooth(1 - d / near), (up(B) - 0.45) * smooth(1 - (s.len - d) / near));
      return k;
    }
    /* 更新封包的位置、尾跡與到站效果 */
    place(F) {
      const show = F.t >= 0, k = this.where(F, F.t, F.pos), s = F.plan[k], t = Math.max(0, F.t);
      F.g.position.copy(F.pos); F.g.visible = show; F.lb.hidden = !F.f.n || !show;
      F.trail.forEach((b, i) => { b.visible = show && !!s.c && F.t < s.t1; if (b.visible) this.where(F, Math.max(s.t0, F.t - 0.07 * (i + 1)), b.position); });
      if (!show) return;
      /* 停在原地的封包：由內到外一層一層包上去，看得出封裝的順序 */
      if (!s.c) F.parts.forEach((b, i) => { const a = smooth((t - 0.22 * (F.parts.length - 1 - i)) / 0.35); b.visible = a > 0; b.position.y = -0.25 + (1 - a) * 0.6; });
      if (k !== F.k) { F.k = k; if (s.L && s.L.kind === 'air') this.wave(this.nodes[s.from], F.color); this.talk(); }
      if (t >= s.t1 && F.hit !== k) { F.hit = k; this.arrive(F, s, k === F.plan.length - 1); }
      if (F.f.drop && t > F.end) { const x = Math.min(1, (t - F.end) / DROP); F.g.scale.setScalar(Math.max(0.01, PKT * (1 - x))); F.g.position.y -= x * 0.3; F.gone = x >= 1; } else F.gone = t >= F.end + (s.c ? DWELL : 0);
    }
    /* 封包到站：中途是裝置跳一下，終點是綠圈，被丟棄則出現紅色叉叉 */
    arrive(F, s, last) {
      const n = this.nodes[s.to]; if (!s.c && !F.f.drop) return;
      if (last && F.f.drop) { F.lb.classList.add('bad'); F.name.textContent = '✕ ' + (F.f.n || '丟棄'); F.lb.w = 0; this.cross(F.pos); } else { n.pulse = 1; if (last) this.ripple(n, 0x1f9d6b, 0.7, 2); }
      if (this.onHop && !last) this.onHop(n.name);
    }

    /* ---------- 短暫的特效 ---------- */
    /* 加入一個特效；run(進度 0–1, 物件, 材質) 每格呼叫，時間到自動移除 */
    effect(o, sec, run, mat, delay = 0) { o.visible = false; this.scene.add(o); this.effects.push({ o, sec, run, mat, t: -delay }); }
    /* 從裝置往外擴散並淡出的圓圈 */
    ripple(n, color, sec, size, y = 0.12, delay = 0) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });
      const o = new THREE.Mesh(this.g('rip', () => { const t = new THREE.TorusGeometry(1, 0.05, 8, 40); t.rotateX(Math.PI / 2); return t; }), mat);
      o.position.set(n.pos.x, n.pos.y + y, n.pos.z);
      this.effect(o, sec, (a, x, q) => { x.scale.setScalar(0.4 + a * size); q.opacity = 1 - a; }, mat, delay);
    }
    /* 無線電波：從天線高度連續送出三圈 */
    wave(n, color) { for (let i = 0; i < 3; i++) this.ripple(n, color, 1.1, 2.4, n.top.y - n.pos.y - 0.1, i * 0.28); }
    /* 丟棄時的紅色叉叉 */
    cross(p) {
      const g = new THREE.Group(); for (const r of [1, -1]) { const b = this.rbox(0.95, 0.2, 0.2, 0xd92d4a, 0.05, { emissive: 0xd92d4a, emissiveIntensity: 0.5 }); b.rotation.z = r * Math.PI / 4; g.add(b); }
      g.position.copy(p); this.effect(g, DROP, (a, x) => x.scale.setScalar(a < 0.25 ? a * 5 : a > 0.8 ? Math.max(0.01, (1 - a) * 6) : 1.2));
    }
    /* 封包正在走的連線用封包的顏色發亮，其餘回到原本的顏色 */
    glow() {
      const on = new Map(); for (const F of this.flights) { const s = F.plan[Math.max(0, F.k)]; if (s.L && s.L.whole && F.t >= s.t0 && F.t < s.t1) on.set(s.L, F.color); }
      for (const L of Object.values(this.links)) if (L.whole) L.whole.material = on.has(L) ? this.m(on.get(L), { emissive: on.get(L), emissiveIntensity: 0.55 }) : L.mat;
    }
    /* 裝置的小動作：到站跳動、彈出、醒目圈呼吸、燈號閃爍 */
    pose() {
      for (const n of Object.values(this.nodes)) {
        const a = clamp(n.grow, 0, 1), pop = a < 1 ? Math.max(0.01, smooth(a) * (1 + 0.25 * Math.sin(a * Math.PI))) : 1;
        n.g.scale.setScalar(n.size * pop * (1 + 0.12 * Math.sin(n.pulse * Math.PI)));
        if (n.ring.visible) n.ring.scale.setScalar(1 + 0.05 * Math.sin(this.time * 3));
      }
    }

    /* ---------- 旁白 ---------- */
    /* 告訴介面現在發生什麼事。list：這一段的動畫；phase：ready 準備播放、run 播放中、idle 沒有動畫 */
    say(list, phase, hops) {
      if (!this.onSay || !this.step) return;
      const names = p => p.match(/\w+/g).map(x => this.nodes[x] ? this.nodes[x].name : x), first = list.find(f => f.L);
      this.onSay({
        phase: list.length ? phase : 'idle', no: this.step.k + 1, of: this.step.fx.length,
        items: (hops || list.map(f => { const n = names(f.p); return [n[0], n[n.length - 1], f]; })).map(([a, b, f]) => ({ from: a, to: b, text: f.n || '', drop: !!f.drop, color: hex(COLORS[f.c || 'o']) })),
        layers: first ? first.L.map(k => ({ text: LAYER[k] ? LAYER[k][1] : k, color: hex(LAYER[k] ? LAYER[k][0] : COLORS.o) })) : []
      });
    }
    /* 依封包目前走到哪一段更新旁白 */
    talk() { const on = this.flights.filter(F => F.t >= 0); if (on.length) this.say(on.map(F => F.f), 'run', on.map(F => { const s = F.plan[Math.max(0, F.k)]; return [this.nodes[s.from].name, this.nodes[s.to].name, F.f]; })); }

    /* ---------- 播放 ---------- */
    /* 以秒為單位推進動畫；測試可直接呼叫 */
    tick(dt) {
      const S = this.step;
      if (!S) return;
      this.time += dt;
      for (const n of Object.values(this.nodes)) { n.pulse = Math.max(0, n.pulse - dt * 2.6); if (n.grow < 1) n.grow += dt * 2.4; }
      for (const e of this.effects) { e.t += dt; e.o.visible = e.t >= 0; if (e.t >= 0) e.run(Math.min(1, e.t / e.sec), e.o, e.mat); }
      if (this.effects.some(e => e.t >= e.sec)) this.effects = this.effects.filter(e => { if (e.t < e.sec) return true; this.scene.remove(e.o); if (e.mat) e.mat.dispose(); return false; });
      this.pose();
      if (this.flights.length) {
        for (const F of this.flights) { F.t += dt; this.place(F); }
        if (this.flights.every(F => F.gone)) this.landed(S); else this.glow();
        return;
      }
      S.wait -= dt;
      if (S.wait > 0) return;
      if (S.k < S.fx.length) { for (const f of [S.fx[S.k]].flat()) this.launch(f); return; }
      if (this.onCycle && this.onCycle(S.i)) return;
      if (!S.fx.length) { S.wait = 5; return; }
      if (S.once) { this.step = { ...S, fx: [], wait: 1e9 }; return; }
      S.k = 0; S.wait = 0.4; this.apply(this.stateAt(S.i)); /* 重播同一步 */
    }
    /* 同一段的封包全部到達：套用結果（例如 MAC 表多一筆），再準備下一段 */
    landed(S) {
      const patches = this.flights.map(F => F.f.s).filter(Boolean);
      this.killFlights();
      if (patches.length) { let s = this.cur; for (const p of patches) s = this.merge(s, p); s.hi = patches[patches.length - 1].hi || this.cur.hi; this.apply(s); }
      S.k++; S.wait = S.k >= S.fx.length ? 2.2 : 0.3;
    }
    /* 實驗室用：單次播放指定路徑 */
    shoot(fx) { if (!this.ok || !this.def) return; this.killFlights(); this.killEffects(); this.step = { i: 0, fx, k: 0, wait: 0, once: true }; this.playing = true; this.wake(); }

    /* ---------- 鏡頭與繪製 ---------- */
    /* 畫布跟著容器大小調整 */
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
    /* 把鏡頭放在距離場景中心 dist 的位置 */
    aim(dist) {
      const d = new THREE.Vector3(Math.sin(this.az) * Math.cos(this.el), Math.sin(this.el), Math.cos(this.az) * Math.cos(this.el));
      this.cam.position.copy(this.mid).addScaledVector(d, dist);
      this.cam.lookAt(this.mid); this.cam.updateMatrixWorld();
    }
    /* 找出剛好能看到所有裝置與標籤的距離 */
    fit() {
      if (!this.def || !this.w) return;
      const N = Object.values(this.nodes), pts = N.flatMap(n => [-1, 1].map(x => new THREE.Vector3(n.pos.x + x, n.top.y + 0.5, n.pos.z))), v = new THREE.Vector3();
      const padX = Math.min(0.9, 1 - 96 / this.w), padY = 1 - 60 / this.h, low = 1 - 2 * (this.def.bare ? 12 : 64) / this.h; /* 下方要留兩行名稱加一行狀態的高度 */
      let d = 8;
      for (; d < 90; d *= 1.05) { this.aim(d); if (pts.every(p => { v.copy(p).project(this.cam); return Math.abs(v.x) < padX && v.y < padY; }) && N.every(n => { v.copy(n.front).project(this.cam); return Math.abs(v.x) < padX && v.y > -low; })) break; }
      this.dist = d;
    }
    /* 拖曳旋轉視角；觸控只能左右轉，上下滑動留給頁面捲動 */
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
    /* 視角按鈕：left、right、in、out、reset */
    view(k) {
      if (!this.ok) return;
      if (k === 'reset') { Object.assign(this, this.home); this.zoom = 1; this.fit(); }
      else if (k === 'left') this.az -= 0.4; else if (k === 'right') this.az += 0.4;
      else this.zoom = Math.max(0.5, Math.min(1.8, this.zoom * (k === 'in' ? 0.85 : 1.18)));
      this.draw();
    }
    /* 把標籤放到 3D 位置 p 的上方（below 為 true 時放下方），遇到其他標籤就讓開 */
    put(lb, p, dy, boxes, below) {
      if (!lb || lb.hidden) return;
      const v = this._v || (this._v = new THREE.Vector3());
      v.copy(p).project(this.cam);
      if (!lb.w) { lb.w = lb.offsetWidth; lb.hh = lb.offsetHeight; }
      let x = (v.x + 1) / 2 * this.w, y = (1 - v.y) / 2 * this.h - (below ? 0 : lb.hh) + dy;
      x = Math.max(lb.w / 2 + 4, Math.min(this.w - lb.w / 2 - 4, x));
      const y0 = y, hit = () => boxes.find(b => Math.abs(b.x - x) < (b.w + lb.w) / 2 && y < b.y + b.h && b.y < y + lb.hh);
      /* 往上、往下各找一次空位，選離原本位置比較近、又沒有超出畫面的 */
      const seek = up => { let h, t = 0; y = y0; while (t++ < 8 && (h = hit())) y = up ? h.y - lb.hh - 2 : h.y + h.h + 2; return y < 2 || y > this.h - lb.hh - 2 ? null : y; };
      const a = seek(!below), b = seek(below); y = a === null ? b ?? y0 : b === null || Math.abs(a - y0) <= Math.abs(b - y0) + 1 ? a : b;
      y = Math.max(2, Math.min(this.h - lb.hh - 2, y));
      boxes.push({ x, y, w: lb.w, h: lb.hh });
      lb.style.transform = `translate(${(x - lb.w / 2).toFixed(1)}px,${y.toFixed(1)}px)`;
    }
    /* 畫一格：3D 場景加上所有標籤 */
    draw() {
      if (!this.ok || !this.def || !this.w || this.lost) return;
      this.aim(this.dist * this.zoom);
      this.renderer.render(this.scene, this.cam);
      const boxes = [];
      /* 由近到遠放標籤，讓前方物件的標籤留在原位。名稱與狀態放在裝置下方，上方留給封包 */
      const near = n => n.top.distanceTo(this.cam.position);
      for (const n of Object.values(this.nodes).sort((a, b) => near(a) - near(b))) { if (this.def.bare) this.put(n.lb, n.top, -3, boxes); else { this.put(n.lb, n.front, 2, boxes, true); this.put(n.tag, n.front, 4, boxes, true); } }
      for (const z of Object.values(this.zones)) this.put(z.lb, z.pos, 8, boxes);
      for (const F of this.flights) this.put(F.lb, F.pos, -20, boxes);
    }
    /* 啟動動畫迴圈。看不到、切到背景或暫停時自動停下，避免耗電 */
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
    /* 播放或暫停 */
    play(on) { this.playing = on; this.wake(); }
    /* 換頁時把同一個畫布搬到新的容器 */
    move(host) { if (!this.ok) return; this.sizer.disconnect(); this.seen.disconnect(); this.host = host; host.append(this.renderer.domElement, this.labels); this.sizer.observe(host); this.seen.observe(host); this.visible = true; this.w = 0; this.resize(); }
    /* 離開頁面：清空場景與事件 */
    unload() { if (!this.ok) return; this.step = this.cur = null; this.clear(); this.def = null; this.onCycle = this.onPick = this.onTable = this.onSay = this.onHop = null; }
  }
  NL.Stage = Stage;
  NL.reduced = reduced;
}
