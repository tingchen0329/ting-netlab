'use strict';
/* 網路模擬器：解析 Cisco IOS／Aruba AOS-CX 指令，並由設定推算 L2、L3、OSPF、BGP、HSRP 與 ACL 的結果。 */
window.NL = window.NL || {};
{
  /* ---------- 位址工具 ----------
     位址在內部一律用整數計算：ip2n 文字轉整數（格式錯誤回傳 null）、n2ip 整數轉文字、maskLen 遮罩轉長度、lenMask 長度轉遮罩、
     net 取網段起點、inWild 反向遮罩比對、vlans「10,20-30」轉集合、vtext 集合轉回文字 */
  const ip2n = s => { const p = String(s).split('.'); if (p.length !== 4 || !p.every(x => /^\d{1,3}$/.test(x) && +x < 256)) return null; return p.reduce((a, x) => a * 256 + +x, 0); };
  const n2ip = n => [24, 16, 8, 0].map(b => Math.floor(n / 2 ** b) % 256).join('.');
  const maskLen = s => { const n = ip2n(s); if (n === null) return null; const b = n.toString(2).padStart(32, '0'); return /^1*0*$/.test(b) ? b.replace(/0/g, '').length : null; };
  const lenMask = l => n2ip(l ? 2 ** 32 - 2 ** (32 - l) : 0);
  const net = (n, l) => { const s = 2 ** (32 - l); return Math.floor(n / s) * s; };
  const inWild = (n, base, wild) => { for (let i = 0; i < 32; i++) { const p = 2 ** i; if (Math.floor(wild / p) % 2 === 0 && Math.floor(n / p) % 2 !== Math.floor(base / p) % 2) return false; } return true; };
  const vlans = s => { const out = new Set(); for (const p of s.split(',')) { const m = p.match(/^(\d+)(?:-(\d+))?$/); if (!m) return null; const a = +m[1], b = +(m[2] || a); if (a < 1 || b > 4094 || a > b) return null; for (let i = a; i <= b; i++) out.add(i); } return out; };
  const vtext = set => { const a = [...set].sort((x, y) => x - y), o = []; for (let i = 0; i < a.length; i++) { let j = i; while (a[j + 1] === a[j] + 1) j++; o.push(j > i ? (j > i + 1 ? a[i] + '-' + a[j] : a[i] + ',' + a[j]) : '' + a[i]); i = j; } return o.join(','); };

  /* ---------- 介面名稱 ----------
     ifName：把縮寫（g0/1、po1、vlan 10）換成完整名稱，不合法時回傳 null */
  const IOS_IF = [['GigabitEthernet', 'Gi'], ['Vlan', 'Vl'], ['Loopback', 'Lo'], ['Port-channel', 'Po']];
  const CX_IF = ['vlan', 'lag', 'loopback'];
  const ifName = (os, word, num) => {
    if (os === 'cx') {
      if (num === undefined && /^1\/1\/\d+$/.test(word)) return word;
      const k = CX_IF.find(x => x.startsWith(word.toLowerCase()));
      return k && /^\d+$/.test(num || '') ? k + num : null;
    }
    const k = IOS_IF.find(x => x[0].toLowerCase().startsWith(word.toLowerCase()));
    if (!k || !/^\d+(\/\d+)*(\.\d+)?$/.test(num || '')) return null;
    if (k[0] === 'GigabitEthernet' ? !/^\d+\/\d+(\/\d+)?(\.\d+)?$/.test(num) : !/^\d+$/.test(num)) return null;
    return k[0] + num;
  };
  /* MAC 的顯示格式：Cisco 用點、Aruba 用冒號、Windows 用減號 */
  const macText = (m, os) => (os === 'cx' || os === 'pc' ? m.replace(/\./g, '').match(/../g).join(os === 'cx' ? ':' : '-') : m);
  /* 介面簡稱，例如 GigabitEthernet0/1 → Gi0/1 */
  const shortIf = n => { const k = IOS_IF.find(x => n.startsWith(x[0])); return k ? k[1] + n.slice(k[0].length) : n; };

  /* ---------- 指令文法 ----------
     | 之前是識別鍵（同鍵會覆蓋）；結尾 ! 表示「no」形式也要寫進設定。 */
  const IF_IOS = [
    'description | <line>', 'ip address | <ip> <mask>', 'shutdown |', 'switchport |!', 'switchport mode | access', 'switchport mode | trunk', 'switchport access vlan | <vlan>',
    'switchport trunk encapsulation | dot1q', 'switchport trunk native vlan | <vlan>', 'switchport trunk allowed vlan | <vlans>', 'switchport trunk allowed vlan add <vlans> |', 'switchport trunk allowed vlan remove <vlans> |', 'switchport nonegotiate |',
    'channel-group | <1-48> mode active', 'channel-group | <1-48> mode passive', 'channel-group | <1-48> mode on', 'channel-group | <1-48> mode desirable', 'channel-group | <1-48> mode auto',
    'encapsulation dot1Q | <vlan>', 'ip ospf <1-65535> area | <area>', 'ip ospf cost | <1-65535>', 'ip ospf priority | <0-255>', 'ip ospf hello-interval | <1-65535>', 'ip ospf network | point-to-point', 'ip ospf network | broadcast',
    'standby version | <1-2>', 'standby <0-4095> ip | <ip>', 'standby <0-4095> priority | <0-255>', 'standby <0-4095> preempt |', 'ip access-group <word> in |', 'ip access-group <word> out |', 'ip helper-address <ip> |', 'ip nat | inside', 'ip nat | outside', 'spanning-tree portfast |', 'spanning-tree bpduguard | enable',
    'switchport port-security |', 'switchport port-security maximum | <1-8192>', 'switchport port-security violation | restrict', 'switchport port-security violation | shutdown', 'switchport port-security violation | protect', 'switchport port-security mac-address | sticky',
    'ip dhcp snooping trust |', 'ip dhcp snooping limit rate | <1-2048>', 'ip arp inspection trust |', 'ip verify source |', 'storm-control broadcast level | <0-100>',
    'authentication port-control | auto', 'authentication host-mode | single-host', 'authentication host-mode | multi-host', 'authentication host-mode | multi-domain', 'authentication host-mode | multi-auth', 'authentication order | dot1x mab', 'authentication priority | dot1x mab', 'authentication open |', 'authentication periodic |', 'mab |', 'dot1x pae | authenticator', 'dot1x timeout tx-period | <1-65535>', 'authentication event server dead action authorize vlan | <vlan>'
  ];
  const IF_CX = [
    'description | <line>', 'ip address | <cidr>', 'shutdown |', 'routing |!', 'vlan access | <vlan>', 'vlan trunk native | <vlan>', 'vlan trunk allowed | <vlans>', 'vlan trunk allowed | all', 'lag | <1-256>', 'lacp mode | active', 'lacp mode | passive',
    'ip ospf <1-63> area | <area>', 'ip ospf cost | <1-65535>', 'ip ospf hello-interval | <1-65535>', 'ip ospf network | point-to-point', 'ip ospf passive |', 'ip helper-address <ip> |', 'spanning-tree bpdu-guard |', 'spanning-tree port-type | admin-edge',
    'dhcpv4-snooping trust |', 'arp inspection trust |', 'port-access port-security | enable', 'port-access port-security client-limit | <1-64>', 'loop-protect |'
  ];
  const ACE = [];
  for (const a of ['permit', 'deny']) for (const p of ['ip', 'icmp', 'tcp', 'udp']) for (const s of ['any', 'host <ip>', '<ip> <wild>']) for (const d of ['any', 'host <ip>', '<ip> <wild>']) { ACE.push(`${a} ${p} ${s} ${d} |`); if (p === 'tcp' || p === 'udp') ACE.push(`${a} ${p} ${s} ${d} eq <port> |`); }
  const SHOW = ['show running-config', 'show running-config interface <if>', 'show ip interface brief', 'show interfaces status', 'show ip route', 'show version'];
  const G = {
    ios: {
      exec: ['enable', 'disable', 'configure terminal', 'exit', 'ping <ip>', 'ping <ip> source <if>', 'traceroute <ip>', 'write', 'write memory', 'copy running-config startup-config', 'terminal length <0-512>', ...SHOW, 'show interfaces <if>', 'show ip arp', 'show arp', 'show mac address-table', 'show mac address-table dynamic', 'clear mac address-table dynamic', 'show vlan', 'show vlan brief', 'show interfaces trunk', 'show ip ospf neighbor', 'show ip protocols', 'show etherchannel summary', 'show standby brief', 'show ip bgp summary', 'show ip bgp', 'show ip access-lists', 'show ip ssh', 'show spanning-tree summary', 'show port-security', 'show ip dhcp snooping', 'show access-session', 'show ip nat translations', 'clear ip nat translation *', 'show tacacs'],
      config: ['hostname | <word>', 'enable secret | <word>', 'username <word> privilege <0-15> secret | <word>', 'username <word> secret | <word>', 'ip domain name | <word>', 'ip domain-name | <word>', 'ip domain lookup |!', 'crypto key generate rsa modulus <512-4096>', 'ip ssh version | <1-2>', 'service password-encryption |', 'ip routing |', 'aaa new-model |', 'banner motd | <line>', 'spanning-tree mode | rapid-pvst', 'spanning-tree mode | pvst', 'spanning-tree mode | mst', 'spanning-tree vlan <vlans> priority | <0-61440>', 'spanning-tree vlan <vlans> root | primary', 'ip dhcp snooping |', 'ip dhcp snooping vlan | <vlans>', 'ip arp inspection vlan | <vlans>', 'aaa authentication dot1x default | group radius', 'aaa authorization network default | group radius', 'aaa accounting dot1x default | start-stop group radius', 'dot1x system-auth-control |', 'radius server <word>', 'tacacs server <word>', 'aaa authentication login default | group tacacs+ local', 'aaa authentication login default | local', 'aaa authorization exec default | group tacacs+ local', 'aaa authorization exec default | local', 'aaa accounting exec default | start-stop group tacacs+', 'ip scp server enable |',
        'access-list <1-99> permit <ip> <wild> |', 'access-list <1-99> permit any |', 'access-list <1-99> permit host <ip> |', 'access-list <1-99> deny <ip> <wild> |', 'access-list <1-99> deny any |', 'access-list <1-99> deny host <ip> |', 'ip nat inside source list <word> interface <if> overload |', 'ip nat inside source static <ip> <ip> |',
        'ip route <ip> <mask> <ip> |', 'ip route <ip> <mask> <ip> | <1-255>', 'vlan <vlan>', 'interface <if>', 'interface range <ifrange>', 'router ospf <1-65535>', 'router bgp <1-4294967295>', 'ip access-list extended <word>', 'line vty <0-15> <0-15>', 'line console <0-0>', 'exit', 'end'],
      if: IF_IOS, vlan: ['name | <word>'],
      ospf: ['router-id | <ip>', 'network <ip> <wild> area <area> |', 'area <area> stub |', 'area <area> stub no-summary |', 'passive-interface default |', 'passive-interface <if> |!', 'default-information originate |', 'auto-cost reference-bandwidth | <1-4294967>'],
      bgp: ['bgp router-id | <ip>', 'bgp log-neighbor-changes |', 'neighbor <ip> remote-as | <1-4294967295>', 'neighbor <ip> description | <line>', 'neighbor <ip> next-hop-self |', 'network <ip> mask <mask> |'],
      acl: [...ACE, 'remark <line> |'], line: ['login local |', 'login |', 'transport input | ssh', 'transport input | telnet', 'transport input | all', 'transport input | none', 'exec-timeout | <0-35791> <0-2147483>', 'logging synchronous |', 'password | <word>'], rad: ['address ipv4 | <ip> auth-port <1-65535> acct-port <1-65535>', 'key | <word>'], tac: ['address ipv4 | <ip>', 'key | <word>', 'timeout | <1-1000>', 'single-connection |']
    },
    cx: {
      exec: ['enable', 'configure terminal', 'exit', 'ping <ip>', 'traceroute <ip>', 'write memory', 'copy running-config startup-config', 'show running-config', 'show running-config interface <if>', 'show ip interface brief', 'show interface brief', 'show interface <if>', 'show arp', 'show mac-address-table', 'show ip route', 'show version', 'show vlan', 'show ip ospf neighbors', 'show lacp interfaces', 'show vsf'],
      config: ['hostname | <word>', 'dhcpv4-snooping |', 'vsf member <1-10>', 'vsf secondary-member | <2-10>', 'vsf split-detect | mgmt', 'vlan <vlan>', 'interface <if>', 'router ospf <1-63>', 'ip route <cidr> <ip> |', 'ip route <cidr> <ip> distance | <1-255>', 'exit', 'end'],
      if: IF_CX, vlan: ['name | <word>', 'dhcpv4-snooping |', 'arp inspection |'], ospf: ['router-id | <ip>', 'area <area> |', 'default-information originate |', 'passive-interface default |'], vsf: ['link 1 | <cxport>', 'link 2 | <cxport>']
    }
  };
  /* Catalyst 9800 WLC：沿用 IOS XE 文法，加上 WLAN、Policy、Tag 等模式 */
  G.wlc = {
    ...G.ios,
    exec: [...G.ios.exec, 'show wlan summary', 'show ap tag summary', 'show wireless profile policy summary', 'show wireless tag policy summary', 'show wireless tag site summary'],
    config: [...G.ios.config, 'wlan <word> <1-4096> <word>', 'wireless profile policy <word>', 'wireless profile flex <word>', 'wireless tag policy <word>', 'wireless tag site <word>', 'ap <mac>', 'wireless management interface | <if>', 'wireless country | <word>'],
    wlan: ['shutdown |', 'security wpa wpa2 |', 'security wpa wpa3 |', 'security wpa akm dot1x |', 'security wpa akm dot1x-sha256 |', 'security wpa akm sae |', 'security wpa akm psk |', 'security wpa psk set-key ascii 0 | <word>', 'security pmf | mandatory', 'security pmf | optional', 'security dot1x authentication-list | <word>', 'band-select |', 'mac-filtering | <word>'],
    wpol: ['shutdown |', 'vlan | <word>', 'central switching |!', 'central association |!', 'central dhcp |!', 'aaa-override |', 'nac |', 'description | <line>'],
    wflex: ['native-vlan-id | <vlan>', 'vlan-name <word> vlan-id | <vlan>', 'description | <line>'],
    wtag: ['wlan <word> policy | <word>', 'description | <line>'],
    wsite: ['ap-profile | <word>', 'flex-profile | <word>', 'local-site |!', 'description | <line>'],
    wap: ['policy-tag | <word>', 'site-tag | <word>', 'rf-tag | <word>']
  };
  const WMODE = [[/^wlan /, 'wlan', ['security wpa wpa2', 'security wpa akm dot1x', 'shutdown']], [/^wireless profile policy /, 'wpol', ['shutdown']], [/^wireless profile flex /, 'wflex', []], [/^wireless tag policy /, 'wtag', []], [/^wireless tag site /, 'wsite', []], [/^ap /, 'wap', []], [/^radius server /, 'rad', []], [/^tacacs server /, 'tac', []], [/^vsf member /, 'vsf', []]];
  const PROMPT = { if: '-if', vlan: '-vlan', ospf: '-router', bgp: '-router', acl: '-ext-nacl', line: '-line', wlan: '-wlan', wpol: '-wireless-policy', wflex: '-wireless-flex-profile', wtag: '-policy-tag', wsite: '-site-tag', wap: '-ap-tag', rad: '-radius-server', tac: '-server-tacacs' };
  const ARGHELP = { ip: 'IP 位址 A.B.C.D', mask: '子網路遮罩，例如 255.255.255.0', wild: '反向遮罩，例如 0.0.0.255', cidr: 'IP／長度，例如 10.1.1.1/24', vlan: 'VLAN 1–4094', vlans: 'VLAN 清單，例如 10,20 或 10-20', word: '名稱', line: '文字', if: '介面名稱，例如 g0/1', ifrange: '介面範圍，例如 g0/1 - 2', mac: 'MAC 位址 H.H.H', area: 'Area 編號', cxport: '實體埠，例如 1/1/25', port: '連接埠編號' };
  const area = s => (/^\d+$/.test(s) ? s : ip2n(s) !== null ? '' + ip2n(s) : null);
  const compiled = {};
  const specs = (os, mode) => (compiled[os + mode] ||= G[os][mode].map(s => {
    const keep = s.endsWith('!'), raw = (keep ? s.slice(0, -1) : s).trim().split(/\s+/), k = raw.indexOf('|');
    const tok = raw.filter(x => x !== '|');
    return { tok, key: k < 0 ? -1 : k, keep, src: s };
  }));

  /* ================= 單一設備 =================
     設定存在 cfg：區段名稱 → 設定行，例如 'interface Vlan10' → ['ip address …']，空字串是全域設定。
     其他狀態（介面通斷、路由、鄰居）都由設定即時推算，不另外保存。 */
  class Device {
    constructor(name, def, lab) {
      this.name = name; this.lab = lab; this.os = def.os || 'ios'; this.kind = def.kind; this.host = name;
      this.arp = new Map(); /* 學到的鄰居：IP → MAC */
      this.cfg = new Map([['', []]]); this.ports = [...(def.ports || [])]; this.flags = {}; this.saved = null; this.xlate = [];
      this.mode = 'user'; this.sect = ''; this.many = null;
      if (def.kind === 'pc') { this.ip = def.ip; this.gw = def.gw; this.mode = 'pc'; return; }
      for (const p of this.ports) this.cfg.set('interface ' + p, def.kind === 'rt' ? ['shutdown'] : []);
      if (def.kind === 'sw') this.cfg.set('vlan 1', []);
    }
    /* 套用實驗的初始設定，然後回到登入前的狀態 */
    boot(init) {
      if (init) { this.mode = 'config'; for (const l of init.trim().split('\n')) { const r = this.exec(l.trim(), true); if (r.err) throw new Error(`${this.lab.id} ${this.name} 初始設定錯誤：${l} → ${r.out}`); } }
      if (this.kind !== 'pc') this.mode = 'user';
      this.sect = ''; this.many = null;
    }
    /* 讀設定：lines 整個區段、val 某個前綴後面的值、has 是否有完全相同的一行 */
    lines(sect) { return this.cfg.get(sect) || []; }
    val(sect, prefix) { const l = this.lines(sect).find(x => x === prefix || x.startsWith(prefix + ' ')); return l === undefined ? null : l.slice(prefix.length).trim(); }
    has(sect, line) { return this.lines(sect).includes(line); }
    /* 提示字元，依廠牌與模式變化 */
    prompt() {
      if (this.mode === 'pc') return 'C:\\>';
      const cx = this.os === 'cx';
      if (this.mode === 'user') return this.host + (cx ? '#' : '>');
      if (this.mode === 'exec') return this.host + '#';
      if (this.mode === 'config') return this.host + '(config)#';
      if (cx) return this.host + (this.mode === 'vsf' ? `(vsf-member-${this.sect.split(' ')[2]})#` : this.mode === 'vlan' ? `(config-vlan-${this.sect.split(' ')[1]})#` : this.mode === 'if' ? (this.sect.includes('vlan') ? '(config-if-vlan)#' : this.sect.includes('lag') ? '(config-lag-if)#' : '(config-if)#') : '(config-ospf-1)#');
      return this.host + '(config' + (this.many ? '-if-range' : PROMPT[this.mode] || '') + ')#';
    }

    /* 解析：回傳 {spec, args, canon} 或 {err}；neg 代表 no 開頭，可只輸入到識別鍵 */
    parse(words, mode, neg) {
      let pool = specs(this.os, mode).map(s => ({ s, out: [], args: [] })), i = 0, k = 0;
      while (i < words.length) {
        const w = words[i], lw = w.toLowerCase();
        const lits = pool.filter(p => p.s.tok[k] && p.s.tok[k][0] !== '<' && p.s.tok[k].toLowerCase().startsWith(lw));
        const exact = lits.filter(p => p.s.tok[k].toLowerCase() === lw);
        const names = new Set((exact.length ? exact : lits).map(p => p.s.tok[k]));
        if (names.size > 1) return { err: 'ambiguous', at: i };
        if (names.size === 1) { pool = exact.length ? exact : lits; for (const p of pool) p.out.push(p.s.tok[k]); i++; k++; continue; }
        const next = []; let used = 1;
        for (const p of pool) {
          const t = p.s.tok[k]; if (!t || t[0] !== '<') continue;
          const r = this.arg(t.slice(1, -1), words, i);
          if (r) { p.out.push(r.v); p.args.push(r.v); next.push(p); used = Math.max(used, r.n); }
        }
        if (!next.length) return { err: 'invalid', at: i };
        pool = next; i += used; k++;
      }
      const full = pool.filter(p => p.s.tok.length === k);
      if (full.length) return { spec: full[0].s, args: full[0].args, out: full[0].out };
      if (neg) { const p = pool.find(x => x.s.key >= 0 && k >= x.s.key); if (p) return { spec: p.s, args: p.args, out: p.out };
        /* 沒打到識別鍵，但已經指定對象時，刪除該對象的所有設定，例如 no access-list 1、no username admin */
        const q = pool.find(x => x.s.key >= 0 && x.args.length); if (q) return { spec: q.s, args: q.args, out: q.out }; }
      return { err: 'incomplete' };
    }
    /* 檢查第 i 個字是否符合參數種類 t；回傳 {v 值, n 用掉幾個字} 或 null */
    arg(t, w, i) {
      const x = w[i], one = v => (v === null || v === undefined ? null : { v, n: 1 });
      const r = t.match(/^(\d+)-(\d+)$/);
      if (r) return /^\d{1,10}$/.test(x) && +x >= +r[1] && +x <= +r[2] ? one('' + +x) : null;
      switch (t) {
        case 'ip': return one(ip2n(x) === null ? null : n2ip(ip2n(x)));
        case 'mask': return one(maskLen(x) === null ? null : x);
        case 'wild': return one(ip2n(x) === null ? null : x);
        case 'cidr': { const m = x.match(/^([\d.]+)\/(\d{1,2})$/); return m && ip2n(m[1]) !== null && +m[2] <= 32 ? one(x) : null; }
        case 'vlan': return /^\d{1,4}$/.test(x) && +x >= 1 && +x <= 4094 ? one('' + +x) : null;
        case 'vlans': { const v = vlans(x); return v ? one(vtext(v)) : null; }
        case 'word': return /^[\w.\-@$!#%^&*+=]{1,63}$/.test(x) ? one(x) : null;
        case 'port': { const n = { ssh: '22', telnet: '23', www: '80', https: '443', domain: '53' }[x.toLowerCase()]; return n ? one(n) : /^\d{1,5}$/.test(x) && +x < 65536 ? one(x) : null; }
        case 'area': return one(area(x));
        case 'mac': return one(/^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/i.test(x) ? x.toLowerCase() : null);
        case 'cxport': return one(/^([1-9]|10)\/1\/\d{1,2}$/.test(x) ? x : null);
        case 'line': return { v: w.slice(i).join(' ').slice(0, 200), n: w.length - i };
        case 'if': {
          const m = x.match(/^([A-Za-z-]+)([\d/.]+)$/);
          if (m) return one(ifName(this.os, m[1], m[2]));
          if (this.os === 'cx' && ifName('cx', x)) return one(x);
          const v = w[i + 1] !== undefined && ifName(this.os, x, w[i + 1]);
          return v ? { v, n: 2 } : null;
        }
        case 'ifrange': {
          const m = w.slice(i).join('').match(/^([A-Za-z-]+)(\d+\/(?:\d+\/)?)(\d+)-(\d+)$/);
          if (!m || +m[3] > +m[4] || +m[4] - +m[3] > 47) return null;
          const list = []; for (let n = +m[3]; n <= +m[4]; n++) { const v = ifName(this.os, m[1], m[2] + n); if (!v) return null; list.push(v); }
          return { v: list.join(','), n: w.length - i };
        }
        default: return null;
      }
    }

    /* 按 ? 的結果：[關鍵字, 說明] 清單 */
    help(text) {
      const w = text.trimStart().split(/\s+/); let last = '';
      if (!/\s$/.test(text)) last = w.pop() || ''; else w.pop();
      let mode = this.mode === 'user' ? 'exec' : this.mode, neg = false;
      if (mode === 'pc') return [['ping', '測試連線'], ['tracert', '追蹤路徑'], ['ipconfig', '顯示 IP 設定'], ['arp', '輸入 arp -a 顯示 ARP 表']].filter(x => x[0].startsWith(last.toLowerCase()));
      if (w[0] === 'do' && mode !== 'exec') { w.shift(); mode = 'exec'; } else if (w[0] === 'no' && mode !== 'exec') { w.shift(); neg = true; }
      const found = new Map();
      const scan = m => { for (const s of specs(this.os, m)) {
        let i = 0, k = 0, ok = true;
        while (i < w.length) {
          const t = s.tok[k]; if (!t) { ok = false; break; }
          if (t[0] === '<') { const r = this.arg(t.slice(1, -1), w, i); if (!r) { ok = false; break; } i += r.n; } else { if (!t.toLowerCase().startsWith(w[i].toLowerCase())) { ok = false; break; } i++; }
          k++;
        }
        if (!ok) continue;
        const t = s.tok[k];
        if (!t) { if (!last) found.set('<cr>', ''); continue; }
        if (t[0] === '<') { if (!last) { const a = t.slice(1, -1); found.set(/^\d/.test(a) ? t : a.toUpperCase(), ARGHELP[a] || '數字'); } } else if (t.toLowerCase().startsWith(last.toLowerCase())) found.set(t, '');
      } };
      scan(mode);
      if (mode !== 'exec' && !w.length && !neg) for (const x of ['no', 'do', 'exit', 'end']) if (x.startsWith(last)) found.set(x, '');
      return [...found].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    }
    /* 按 Tab 補齊；只有一個可能時才補 */
    complete(text) {
      if (/\s$/.test(text) || !text) return text;
      const o = this.help(text).filter(x => /^[a-z]/.test(x[0]));
      return o.length === 1 ? text.replace(/\S+$/, o[0][0]) + ' ' : text;
    }

    /* 執行一行指令。回傳 { out 輸出, err 是否錯誤, said 補齊縮寫後的完整指令 }；ping 與 traceroute 另有 net、ok、path */
    exec(raw, quiet) { this.said = ''; const r = this.dispatch(raw, quiet); return r.err || !this.said ? r : { ...r, said: this.said }; }
    /* 依目前模式決定指令交給誰處理。子模式不認得的指令，會再用全域設定模式試一次（和真實設備相同） */
    dispatch(raw, quiet) {
      const line = raw.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 300);
      if (!line || line[0] === '!') return { out: '' };
      const words = line.split(/\s+/);
      if (this.mode === 'pc') return this.pc(words);
      if (words[0].toLowerCase() === 'do' && this.mode !== 'user' && this.mode !== 'exec') { const { mode, sect, many } = this; this.mode = 'exec'; const r = this.run(words.slice(1), 'exec'); Object.assign(this, { mode, sect, many }); /* do configure terminal 也不可離開目前的介面 */ return r; }
      if (this.mode === 'user' || this.mode === 'exec') return this.run(words, 'exec');
      const neg = words[0].toLowerCase() === 'no', body = neg ? words.slice(1) : words;
      if (this.mode !== 'config') {
        const first = (body[0] || '').toLowerCase(), full = m => specs(this.os, m).some(s => s.tok[0].toLowerCase() === first);
        /* 子模式只是縮寫相符、但全域有完全相同的指令時，以全域指令為準（例如 ap 與 ap-profile） */
        const p = !full(this.mode) && full('config') && !this.parse(body, 'config', neg).err ? { err: 'invalid', at: 0 } : this.parse(body, this.mode, neg);
        if (!p.err) return this.write(p, neg, quiet);
        if (!neg && /^exi?t?$/i.test(line)) { this.mode = 'config'; this.many = null; this.sect = ''; return { out: '' }; }
        const g = this.parse(body, 'config', neg);
        if (g.err) return this.fail(p, words, neg);
        this.many = null; this.sect = ''; this.mode = 'config';
        return this.global(g, neg, quiet);
      }
      const g = this.parse(body, 'config', neg);
      return g.err ? this.fail(g, words, neg) : this.global(g, neg, quiet);
    }
    /* 產生和真實設備相同的錯誤訊息，後面加上中文提示 */
    fail(p, words, neg) {
      if (p.err === 'ambiguous') return { err: 1, out: `% Ambiguous command:  "${words.join(' ')}"\n（縮寫太短，有兩個以上的指令符合，請多打幾個字母）` };
      if (p.err === 'incomplete') return { err: 1, out: '% Incomplete command.\n（指令還沒打完，按 ? 看接下來要填什麼）' };
      const at = p.at + (neg ? 1 : 0), pad = this.prompt().length + words.slice(0, at).join(' ').length + (at ? 1 : 0);
      const wrong = specs(this.os, this.mode === 'user' ? 'exec' : this.mode).length && ['config', 'if', 'exec'].find(m => m !== (this.mode === 'user' ? 'exec' : this.mode) && !this.parse(words, m).err);
      const tip = wrong === 'config' ? '（這是設定模式的指令，先輸入 configure terminal）' : wrong === 'if' ? '（這是介面指令，先進入 interface）' : wrong === 'exec' ? '（在設定模式執行 show／ping，前面要加 do）' : '（^ 指出錯誤的位置，按 ? 可看可用指令）';
      return { err: 1, out: ' '.repeat(Math.min(pad, 60)) + "^\n% Invalid input detected at '^' marker.\n" + tip };
    }

    /* 進入子模式，區段不存在就建立 */
    enter(sect, mode) { if (!this.cfg.has(sect)) this.cfg.set(sect, []); this.sect = sect; this.mode = mode; this.many = null; }
    /* 全域設定模式：進入子模式，或直接寫入全域設定 */
    global(p, neg, quiet) {
      const o = p.out, cmd = o.join(' '); this.said = (neg ? 'no ' : '') + cmd;
      if (cmd === 'exit' || cmd === 'end') { this.mode = 'exec'; return { out: '' }; }
      if (p.spec.key >= 0) { this.sect = ''; return this.write(p, neg, quiet); }
      if (o[0] === 'crypto') { if (neg) { this.flags.rsa = 0; return { out: '' }; } if (this.host === this.name && !this.lines('').some(l => l.startsWith('hostname'))) return { err: 1, out: '% Please define a hostname other than Router.\n（先設定 hostname）' }; if (!this.lines('').some(l => /^ip domain[ -]name/.test(l))) return { err: 1, out: '% Please define a domain-name first.\n（先設定 ip domain name）' }; this.flags.rsa = +p.args[0]; return { out: `% Generating ${p.args[0]} bit RSA keys, keys will be non-exportable...\n[OK]` }; }
      const W = WMODE.find(m => m[0].test(cmd));
      if (W) {
        if (neg) { this.cfg.delete(cmd); return { out: '' }; }
        const other = o[0] === 'wlan' && [...this.cfg.keys()].find(k => k.startsWith('wlan ') && k !== cmd && (k.split(' ')[1] === o[1] || k.split(' ')[2] === o[2]));
        if (other) return { err: 1, out: `% WLAN 名稱或編號已被使用：${other}` };
        if (!this.cfg.has(cmd)) this.cfg.set(cmd, [...W[2]]);
        this.enter(cmd, W[1]); return { out: '' };
      }
      let sect, mode;
      if (o[0] === 'vlan') { sect = 'vlan ' + p.args[0]; mode = 'vlan'; if (this.kind === 'rt') return { err: 1, out: '% 這台是路由器，沒有 VLAN 資料庫' }; }
      else if (o[0] === 'router') { sect = cmd; mode = o[1]; }
      else if (o[0] === 'ip') { sect = cmd; mode = 'acl'; }
      else if (o[0] === 'line') { sect = cmd; mode = 'line'; }
      else if (o[1] === 'range') {
        const list = p.args[0].split(',');
        if (!list.every(n => this.ports.includes(n))) return { err: 1, out: '% Invalid interface range（介面不存在）' };
        this.enter('interface ' + list[0], 'if'); this.many = list.map(n => 'interface ' + n); return { out: '' };
      } else {
        const n = p.args[0], sub = n.includes('.'), phys = /^(Gigabit|1\/)/.test(n);
        if (phys && !this.ports.includes(n.split('.')[0]) || sub && this.kind !== 'rt') return { err: 1, out: '% Invalid interface（這台沒有這個介面）' };
        sect = 'interface ' + n; mode = 'if';
        if (neg && phys && !sub) return { err: 1, out: '% 實體介面不能刪除' };
        if (/^(Vlan|vlan)/.test(n) && this.kind === 'rt') return { err: 1, out: '% 路由器上沒有 SVI，請用子介面' };
      }
      if (neg) { this.cfg.delete(sect); return { out: '' }; }
      this.enter(sect, mode);
      return { out: '' };
    }
    /* 把一行設定寫進目前的區段（interface range 會寫進每一個） */
    write(p, neg, quiet) {
      const s = p.spec, key = p.out.slice(0, s.key).join(' '); this.said = (neg ? 'no ' : '') + p.out.join(' ');
      let line = p.out.join(' '), out = '';
      if (/ secret$/.test(key) || key === 'password' || key === 'key' || key === 'security wpa psk set-key ascii 0') line = neg ? line : key + (key.startsWith('security') ? '' : /^(password|key)$/.test(key) ? ' 7' : ' 9') + ' <已加密>';
      for (const sect of this.many || [this.sect]) {
        const L = this.cfg.get(sect); if (!L) continue;
        const add = line.match(/^switchport trunk allowed vlan (add|remove) (.+)$/);
        if (add && !neg) {
          const cur = this.val(sect, 'switchport trunk allowed vlan'), set = cur === null ? vlans('1-4094') : vlans(cur) || new Set();
          for (const v of vlans(add[2])) add[1] === 'add' ? set.add(v) : set.delete(v);
          this.set(L, 'switchport trunk allowed vlan', 'switchport trunk allowed vlan ' + (vtext(set) || 'none')); continue;
        }
        if (neg) {
          const before = L.length;
          for (let i = L.length - 1; i >= 0; i--) if (L[i] === line || L[i].startsWith(line + ' ')) L.splice(i, 1);
          if (s.keep && !(line.startsWith('passive-interface') && !L.includes('passive-interface default'))) { if (!L.includes('no ' + line)) L.push('no ' + line); }
          if (line === 'shutdown' && before !== L.length && !quiet && sect.startsWith('interface ')) out = `%LINK-3-UPDOWN: Interface ${sect.slice(10)}, changed state to up`;
          if (line === 'routing') this.strip(sect, /^ip /);
          if (line === 'switchport') this.strip(sect, /^(switchport|channel-group) /);
          if (key === 'hostname') this.host = this.name;
        } else {
          const j = L.indexOf('no ' + line); if (j >= 0) L.splice(j, 1);
          const need = this.check(sect, line); if (need) return { err: 1, out: need };
          if (s.keep && !line.startsWith('passive-interface')) { if (line === 'routing') this.strip(sect, /^vlan /); if (line === 'switchport') this.strip(sect, /^ip /); continue; }
          if (s.src === 'security wpa akm sae |' && !this.has(sect, 'security wpa wpa3')) return { err: 1, out: '% 請先啟用 security wpa wpa3，才能使用 SAE' };
          this.set(L, key, line, s.key === p.out.length && !/^(ip route|login)/.test(key));
          if (line === 'shutdown' && !quiet && sect.startsWith('interface ')) out = `%LINK-5-CHANGED: Interface ${sect.slice(10)}, changed state to administratively down`;
          this.after(sect, line, p);
        }
      }
      return { out };
    }
    /* 寫入一行；識別鍵相同的舊設定會被取代 */
    set(L, key, line, exact) { const i = L.findIndex(x => x === line || !exact && (x === key || x.startsWith(key + ' '))); if (i >= 0) L[i] = line; else if (key === 'switchport trunk encapsulation') L.unshift(line); /* 要排在 mode trunk 前面，設定貼回設備時才不會被拒絕 */ else L.push(line); }
    /* 寫入前的合理性檢查，有問題就回傳錯誤訊息 */
    check(sect, line) {
      if (line.startsWith('ip address ')) {
        const [, , a, m] = line.split(' '), [n, l] = this.os === 'cx' ? [ip2n(a.split('/')[0]), +a.split('/')[1]] : [ip2n(a), maskLen(m)];
        if (l < 31 && (n === net(n, l) || n === net(n, l) + 2 ** (32 - l) - 1)) return `% Bad mask /${l} for address ${n2ip(n)}（這是網路位址或廣播位址，不能給介面用）`;
        const name = sect.slice(10), phys = /^(Gigabit|1\/)/.test(name);
        if (phys && this.l2(name)) return this.os === 'cx' ? '% 這個埠是 L2 模式，請先輸入 routing' : '% 這個埠是 L2 模式，請先輸入 no switchport，或把 IP 設在 interface vlan 上';
        if (name.includes('.') && this.val(sect, 'encapsulation dot1Q') === null) return '% Configuring IP routing on a LAN subinterface is only allowed if that\nsubinterface is already configured as part of an IEEE 802.1Q vLAN.\n（先輸入 encapsulation dot1Q）';
        for (const o of this.l3()) if (o.name !== name && net(n, l) === net(o.ip, l)) return `% ${n2ip(net(n, l))} overlaps with ${o.name}`;
      }
      if (line === 'switchport mode trunk' && !this.has(sect, 'switchport trunk encapsulation dot1q') && !sect.includes('Port-channel')) return 'Command rejected: An interface whose trunk encapsulation is "Auto" can not be configured to "trunk" mode.\n（先輸入 switchport trunk encapsulation dot1q）';
      if (line.startsWith('switchport') && this.kind === 'rt') return '% 路由器介面不支援 switchport';
      if (line.startsWith('spanning-tree vlan') && line.includes('priority') && +line.split(' ').pop() % 4096) return '% Bridge Priority must be in increments of 4096.';
      if (line.startsWith('vlan ') && this.os === 'cx' && !this.l2(sect.slice(10))) return '% 這個埠是 L3 模式，請先輸入 no routing';
      return '';
    }
    /* 刪除區段裡符合樣式的設定 */
    strip(sect, re) { this.cfg.set(sect, this.lines(sect).filter(x => !re.test(x))); }
    /* 設定寫入後的連帶動作，例如自動建立 VLAN 或 Port-channel */
    after(sect, line, p) {
      if (line.startsWith('hostname ')) this.host = p.args[0];
      const v = line.match(/^switchport access vlan (\d+)$/); if (v && !this.cfg.has('vlan ' + v[1])) this.cfg.set('vlan ' + v[1], []);
      const c = line.match(/^channel-group (\d+)/); if (c && !this.cfg.has('interface Port-channel' + c[1])) this.cfg.set('interface Port-channel' + c[1], this.lines(sect).filter(x => x.startsWith('switchport')));
    }

    /* ---------- 執行模式 ---------- */
    /* 特權模式的指令：查看、測試、存檔 */
    run(words, mode) {
      const p = this.parse(words, mode);
      if (p.err) return this.fail(p, words, false);
      const c = p.out.join(' '), S = this.lab; this.said = c;
      if (this.mode === 'user' && this.os !== 'cx' && !/^(enable|exit|ping|traceroute|show (ip|version|vlan|interfaces))/.test(c)) return { err: 1, out: '% 權限不足，請先輸入 enable' };
      if (c === 'enable') { this.mode = 'exec'; return { out: '' }; }
      if (c === 'disable' || c === 'exit') { this.mode = 'user'; return { out: '' }; }
      if (c === 'end' || c.startsWith('terminal')) return { out: '' };
      if (c === 'configure terminal') { this.mode = 'config'; this.sect = ''; return { out: this.os !== 'cx' ? 'Enter configuration commands, one per line.  End with CNTL/Z.' : '' }; }
      if (c.startsWith('clear ip nat')) { this.xlate = []; return { out: '' }; }
      if (c.startsWith('clear mac')) { S.heard.delete(this.name); return { out: '' }; }
      if (c.startsWith('write') || c.startsWith('copy')) { this.saved = this.running(); return { out: 'Building configuration...\n[OK]' }; }
      if (c.startsWith('ping')) return this.ping(p.args[0], p.args[1]);
      if (c.startsWith('traceroute')) return this.trace(p.args[0]);
      return { out: S.show(this, c, p.args) };
    }
    /* 設備上的 ping，把結果轉成該廠牌的輸出格式 */
    ping(dst, src) {
      let from; if (src) { const i = this.l3().find(x => x.name === src); if (!i) return { err: 1, out: '% Invalid source interface（介面沒有 IP 或沒有啟用）' }; from = i.ip; }
      const r = this.lab.ping(this.name, dst, from);
      const t = this.os === 'cx'
        ? `PING ${dst} (${dst}) 100(128) bytes of data.\n` + (r.ok ? [1, 2, 3, 4, 5].map(i => `108 bytes from ${dst}: icmp_seq=${i} ttl=64 time=1.0${i} ms`).join('\n') + '\n5 packets transmitted, 5 received, 0% packet loss' : '5 packets transmitted, 0 received, 100% packet loss')
        : `Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${dst}, timeout is 2 seconds:\n${r.ok ? '!!!!!' : r.code || '.....'}\nSuccess rate is ${r.ok ? '100 percent (5/5), round-trip min/avg/max = 1/1/2 ms' : '0 percent (0/5)'}`;
      return { out: t + (r.ok ? '' : `\n（分析：${r.why}）`), path: r.path, ok: r.ok, net: true };
    }
    /* traceroute／tracert */
    trace(dst) {
      const r = this.lab.ping(this.name, dst), hops = r.hops || [];
      return { out: [`Tracing the route to ${dst}`, ...hops.map((h, i) => `  ${i + 1}  ${h}  1 msec 1 msec 2 msec`), ...(r.ok ? [] : [`  ${hops.length + 1}  *  *  *`, `（分析：${r.why}）`])].join('\n'), path: r.path, ok: r.ok, net: true };
    }
    /* 電腦的命令提示字元 */
    pc(w) {
      const c = w[0].toLowerCase(), [a, l] = this.ip.split('/');
      if (c === 'ipconfig') return { out: `IPv4 位址 . . . . . . . : ${a}\n子網路遮罩 . . . . . . : ${lenMask(+l)}\n預設閘道 . . . . . . . : ${this.gw}` };
      if (c === 'arp') return { out: this.arp.size ? '網際網路網址          實體位址\n' + [...this.arp].map(([n, m]) => n2ip(n).padEnd(22) + macText(m, 'pc')).join('\n') : '找不到 ARP 項目。（先 ping 一次，電腦才會去問對方的 MAC）' };
      if ((c === 'ping' || c === 'tracert') && w.length === 2) {
        if (ip2n(w[1]) === null) return { err: 1, out: `Ping 要求找不到主機 ${w[1].slice(0, 60)}。請輸入 IP 位址。` };
        if (c === 'tracert') return this.trace(w[1]);
        const r = this.lab.ping(this.name, w[1]);
        return { out: `Ping ${w[1]} (使用 32 位元組的資料):\n` + (r.ok ? Array(4).fill(`回覆自 ${w[1]}: 位元組=32 時間<1ms TTL=64`).join('\n') : Array(4).fill('要求等候逾時。').join('\n') + `\n（分析：${r.why}）`), path: r.path, ok: r.ok, net: true };
      }
      return { err: 1, out: `'${w[0].slice(0, 40)}' 不是可用的指令。可用：ping <IP>、tracert <IP>、ipconfig、arp -a` };
    }

    /* ---------- 由設定推算介面 ---------- */
    /* 這個介面是不是二層（交換）埠 */
    l2(name) {
      const s = 'interface ' + name;
      if (this.kind === 'rt') return false;
      if (/^(Port-channel|lag)/.test(name)) return true;
      return this.os === 'cx' ? this.has(s, 'no routing') || this.val(s, 'lag') !== null : !this.has(s, 'no switchport');
    }
    /* 所屬的聚合介面名稱，沒有則為 null */
    bundle(name) { const v = this.val('interface ' + name, this.os === 'cx' ? 'lag' : 'channel-group'); return v ? (this.os === 'cx' ? 'lag' : 'Port-channel') + v.split(' ')[0] : null; }
    /* shut 有沒有被關閉；portUp 線有接、兩端都開啟 */
    shut(name) { return this.has('interface ' + name, 'shutdown') || (name.includes('.') && this.shut(name.split('.')[0])); }
    portUp(name) { if (this.shut(name)) return false; const l = this.lab.peer(this.name, name); if (!l) return false; return this.lab.dev[l.d].kind === 'pc' || !this.lab.dev[l.d].shut(l.p); }
    /* 回傳交換器埠的 VLAN 行為 */
    sw(name) {
      const po = this.bundle(name), s = 'interface ' + (po && this.cfg.has('interface ' + po) ? po : name);
      if (this.os === 'cx') {
        const al = this.val(s, 'vlan trunk allowed'), nat = this.val(s, 'vlan trunk native');
        return al !== null || nat !== null ? { trunk: true, native: +(nat || 1), allowed: al === 'all' || al === null ? null : vlans(al) } : { trunk: false, vlan: +(this.val(s, 'vlan access') || 1) };
      }
      if (this.has(s, 'switchport mode trunk')) { const al = this.val(s, 'switchport trunk allowed vlan'); return { trunk: true, native: +(this.val(s, 'switchport trunk native vlan') || 1), allowed: al === null ? null : vlans(al) || new Set() }; }
      return { trunk: false, vlan: +(this.val(s, 'switchport access vlan') || 1) };
    }
    /* 這個埠是否載送 VLAN v */
    carries(name, v) { const p = this.sw(name); return p.trunk ? !p.allowed || p.allowed.has(v) : p.vlan === v; }
    /* 有 IP 的介面清單；all 為 true 時包含沒有啟用的 */
    l3(all) {
      if (this.kind === 'pc') { const [a, l] = this.ip.split('/'); return [{ name: 'eth0', ip: ip2n(a), len: +l, dev: this }]; }
      const out = [];
      for (const [s, L] of this.cfg) {
        if (!s.startsWith('interface ')) continue;
        const name = s.slice(10), a = L.find(x => x.startsWith('ip address ')); if (!a) continue;
        const w = a.split(' '), [ip, len] = this.os === 'cx' ? [ip2n(w[2].split('/')[0]), +w[2].split('/')[1]] : [ip2n(w[2]), maskLen(w[3])];
        let up = !this.shut(name);
        if (up && /^(Gigabit|1\/)/.test(name)) up = this.portUp(name.split('.')[0]);
        const v = name.match(/^[Vv]lan(\d+)$/);
        if (up && v) up = this.cfg.has('vlan ' + v[1]) && this.ports.some(p => this.l2(p) && this.portUp(p) && this.carries(p, +v[1]));
        if (up || all) out.push({ name, ip, len, up, dev: this });
      }
      return out;
    }
    /* 是否會轉送不同網段的封包 */
    routing() { return this.kind === 'rt' || this.os === 'cx' || this.has('', 'ip routing'); }
    /* 整理 OSPF 設定：Router ID 與參與的介面；沒有啟用則為 null */
    ospf() {
      const proc = [...this.cfg.keys()].find(k => k.startsWith('router ospf ')); if (!proc || !this.routing()) return null;
      const L = this.lines(proc), l3 = this.l3(), nets = L.map(x => x.match(/^network (\S+) (\S+) area (\d+)$/)).filter(Boolean);
      const rid = this.val(proc, 'router-id') || (() => { const lo = l3.filter(i => /^[Ll]oop/.test(i.name)), a = lo.length ? lo : l3; return a.length ? n2ip(Math.max(...a.map(i => i.ip))) : '0.0.0.0'; })();
      const pd = L.includes('passive-interface default'), ref = +(this.val(proc, 'auto-cost reference-bandwidth') || 100), pid = proc.split(' ')[2], ifs = [];
      for (const i of l3) {
        const s = 'interface ' + i.name; let ar = this.val(s, `ip ospf ${pid} area`);
        if (ar === null) { const m = nets.find(n => inWild(i.ip, ip2n(n[1]), ip2n(n[2]))); if (m) ar = m[3]; }
        if (ar === null || this.os === 'cx' && !L.includes('area ' + ar)) continue;
        const passive = /^[Ll]oop/.test(i.name) || this.has(s, 'ip ospf passive') || (pd ? !L.includes('no passive-interface ' + i.name) : L.includes('passive-interface ' + i.name));
        ifs.push({ ...i, area: ar, passive, hello: +(this.val(s, 'ip ospf hello-interval') || 10), pri: +(this.val(s, 'ip ospf priority') || 1), p2p: this.val(s, 'ip ospf network') === 'point-to-point', cost: /^[Ll]oop/.test(i.name) ? 1 : +(this.val(s, 'ip ospf cost') || Math.max(1, Math.floor(ref / 1000))) });
      }
      return { rid, ifs, def: L.includes('default-information originate') };
    }
    /* 產生 show running-config 的內容 */
    running() {
      const o = [], cx = this.os === 'cx', ind = cx ? '    ' : ' ', show = k => (cx ? k.replace(/^(interface )(vlan|lag|loopback)(\d)/, '$1$2 $3') : k);
      const g = this.lines(''); if (!g.some(l => l.startsWith('hostname'))) o.push('hostname ' + this.host);
      o.push(...g);
      const rank = k => (/^(wlan|wireless|ap) /.test(k) ? 5 : k.startsWith('vlan') ? 1 : k.startsWith('interface') ? 2 : k.startsWith('router') ? 3 : 4);
      for (const [k, L] of [...this.cfg].filter(x => x[0]).sort((a, b) => rank(a[0]) - rank(b[0]))) if (!(k === 'vlan 1' && !L.length)) o.push('!', show(k), ...L.map(x => ind + x));
      return o.concat('!', 'end').join('\n');
    }
  }

  /* ================= 實驗室網路 ================= */
  /* 整個拓樸：設備加上接線。所有連線結果都從各設備的設定推算 */
  class Lab {
    constructor(def, state) {
      this.id = def.id; this.def = def; this.dev = {};
      this.heard = new Map(); /* 交換器聽過誰說話：交換器名稱 → { 'VLAN MAC': 埠 } */
      this.wires = def.wires.map(w => { const [a, b] = w.split(' '), f = x => { const [d, p] = x.split(':'); return { d, p: p || 'eth0' }; }; return [f(a), f(b)]; });
      for (const [n, d] of Object.entries(def.devs)) this.dev[n] = new Device(n, d, this);
      for (const [n, d] of Object.entries(def.devs)) this.dev[n].boot(d.init);
      if (state) this.restore(state);
    }
    /* 存檔只接受已知設備與字串陣列，避免損壞或被竄改的資料讓程式出錯 */
    dump() { return Object.fromEntries(Object.entries(this.dev).filter(x => x[1].kind !== 'pc').map(([n, d]) => [n, { c: [...d.cfg], h: d.host, r: d.flags.rsa || 0, s: d.saved ? 1 : 0 }])); }
    restore(st) {
      for (const [n, d] of Object.entries(this.dev)) {
        const s = Object.hasOwn(st, n) ? st[n] : null;
        if (!s || !Array.isArray(s.c) || !s.c.every(e => Array.isArray(e) && typeof e[0] === 'string' && Array.isArray(e[1]) && e[1].every(x => typeof x === 'string'))) continue;
        const m = new Map(s.c.map(e => [e[0].slice(0, 120), e[1].map(x => x.slice(0, 300))]));
        if (!m.has('')) m.set('', []);
        for (const p of d.ports) if (!m.has('interface ' + p)) m.set('interface ' + p, []);
        d.cfg = m; d.host = /^[\w.-]{1,63}$/.test(s.h) ? s.h : n; d.flags.rsa = +s.r || 0; d.saved = s.s ? d.running() : null;
      }
    }
    /* 線的另一端：{d 設備, p 介面} */
    peer(d, p) { for (const [a, b] of this.wires) { if (a.d === d && a.p === p) return b; if (b.d === d && b.p === p) return a; } return null; }
    /* 聚合成員埠是否協商成功；沒有設定聚合時視為正常 */
    poUp(dev, port) {
      const po = dev.bundle(port), q = this.peer(dev.name, port); if (!po || !q) return true;
      const o = this.dev[q.d], m = (d, p) => { if (d.os === 'cx') { const l = d.bundle(p); return l ? d.val('interface ' + l, 'lacp mode') || 'on' : null; } const v = d.val('interface ' + p, 'channel-group'); return v ? v.split(' ')[2] : null; };
      const a = m(dev, port), b = m(o, q.p), ok = (x, y) => x === 'active' && (y === 'active' || y === 'passive') || x === 'on' && y === 'on' || x === 'desirable' && (y === 'desirable' || y === 'auto');
      return !!a && !!b && !dev.shut(po) && !o.shut(o.bundle(q.p)) && (ok(a, b) || ok(b, a));
    }
    /* 由某個 L3 介面出發，找出同一 L2 網段的所有 L3 介面；回傳 [{dev, if, path}] */
    seg(dev, name) {
      const out = [], seen = new Set(), q = [], ends = (d, n, path) => { for (const i of d.l3()) if (i.name === n) out.push({ dev: d, i, path }); };
      const send = (d, port, tag, path) => { if (!d.portUp(port)) return; const r = this.peer(d.name, port); if (r) q.push({ d: this.dev[r.d], p: r.p, tag, path: [...path, r.d] }); };
      const flood = (d, v, not, path) => {
        const k = d.name + '#' + v; if (seen.has(k) || !d.cfg.has('vlan ' + v)) return; seen.add(k);
        ends(d, (d.os === 'cx' ? 'vlan' : 'Vlan') + v, path);
        for (const p of d.ports) if (p !== not && d.l2(p) && d.carries(p, v) && this.poUp(d, p)) { const s = d.sw(p); send(d, p, s.trunk && s.native !== v ? v : 0, path); }
      };
      const vl = name.match(/^[Vv]lan(\d+)$/);
      if (dev.kind === 'pc') { const r = this.wires.flat().find(x => x.d === dev.name); const w = this.peer(dev.name, r.p); q.push({ d: this.dev[w.d], p: w.p, tag: 0, path: [dev.name, w.d] }); }
      else if (vl) flood(dev, +vl[1], null, [dev.name]);
      else if (/^[Ll]oop/.test(name)) return out;
      else { const [ph, sub] = name.split('.'); send(dev, ph, sub ? +dev.val('interface ' + name, 'encapsulation dot1Q') : 0, [dev.name]); }
      while (q.length) {
        const { d, p, tag, path } = q.shift();
        if (d.kind === 'pc') { ends(d, 'eth0', path); continue; }
        if (!d.portUp(p)) continue;
        if (!d.l2(p)) { if (!tag) ends(d, p, path); else for (const s of d.cfg.keys()) if (s.startsWith(`interface ${p}.`) && +d.val(s, 'encapsulation dot1Q') === tag) ends(d, s.slice(10), path); continue; }
        if (!this.poUp(d, p)) continue;
        const s = d.sw(p), v = tag || (s.trunk ? s.native : s.vlan);
        if (tag && !s.trunk || !d.carries(p, v)) continue;
        flood(d, v, p, path);
      }
      return out.filter(e => !(e.dev === dev && e.i.name === name));
    }
    /* OSPF 鄰居：條件（Area、網段、計時器、Router ID）都符合才成立 */
    ospfAdj(dev) {
      const o = dev.ospf(); if (!o) return [];
      const r = [];
      for (const i of o.ifs) if (!i.passive) for (const e of this.seg(dev, i.name)) {
        if (e.dev === dev || e.dev.kind === 'pc') continue;
        const p = e.dev.ospf(), j = p && p.ifs.find(x => x.name === e.i.name);
        if (!j || j.passive || i.area !== j.area || i.hello !== j.hello || i.len !== j.len || net(i.ip, i.len) !== net(j.ip, j.len) || p.rid === o.rid) continue;
        r.push({ i, j, dev: e.dev, rid: p.rid });
      }
      return r;
    }
    /* 路由表：直連、靜態、OSPF、BGP 合併後，每個前綴留下最好的一條。結果依 ver 快取 */
    routes(dev) {
      if (dev._memo && dev._memo.v === this.ver) return dev._memo.r;
      const R = dev.l3().map(i => ({ t: 'C', net: net(i.ip, i.len), len: i.len, ad: 0, m: 0, ifc: i.name }));
      if (dev.kind === 'pc') { if (dev.gw) R.push({ t: 'S', net: 0, len: 0, ad: 1, m: 0, nh: ip2n(dev.gw) }); return R; }
      if (dev.routing()) {
        for (const l of dev.lines('')) { const w = l.split(' '); if (w[0] !== 'ip' || w[1] !== 'route') continue; const cx = dev.os === 'cx', n = ip2n(w[2].split('/')[0]), len = cx ? +w[2].split('/')[1] : maskLen(w[3]), nh = ip2n(cx ? w[3] : w[4]); if (R.some(r => r.t === 'C' && net(nh, r.len) === r.net)) R.push({ t: 'S', net: net(n, len), len, ad: +w[5] || 1, m: 0, nh }); }
        this.ospfRoutes(dev, R); this.bgpRoutes(dev, R);
      }
      const best = new Map(); for (const r of R) { const k = r.net + '/' + r.len, b = best.get(k); if (!b || r.ad < b.ad || r.ad === b.ad && r.m < b.m) best.set(k, r); }
      const r = [...best.values()].sort((a, b) => a.net - b.net || a.len - b.len);
      dev._memo = { v: this.ver, r };
      return r;
    }
    /* 用 Dijkstra 演算法算出到每台 OSPF 路由器的最短路徑 */
    ospfRoutes(dev, R) {
      const me = dev.ospf(); if (!me) return;
      const dist = new Map([[dev, { c: 0 }]]), todo = [dev], areas = new Set(me.ifs.map(i => i.area));
      while (todo.length) {
        todo.sort((a, b) => dist.get(a).c - dist.get(b).c); const d = todo.shift(), D = dist.get(d);
        for (const n of this.ospfAdj(d)) { const c = D.c + n.i.cost; if (!dist.has(n.dev) || c < dist.get(n.dev).c) { dist.set(n.dev, { c, nh: D.nh ?? n.j.ip, ifc: D.ifc ?? n.i.name }); if (!todo.includes(n.dev)) todo.push(n.dev); } }
      }
      for (const [d, D] of dist) if (d !== dev) {
        const o = d.ospf();
        for (const i of o.ifs) R.push({ t: areas.has(i.area) ? 'O' : 'O IA', net: net(i.ip, i.len), len: /^[Ll]oop/.test(i.name) && !i.p2p ? 32 : i.len, ad: 110, m: D.c + i.cost, nh: D.nh, ifc: D.ifc, lo: i.ip });
        if (o.def && d.lines('').some(l => /^ip route 0\.0\.0\.0/.test(l))) R.push({ t: 'O*E2', net: 0, len: 0, ad: 110, m: 1, nh: D.nh, ifc: D.ifc });
      }
      for (const r of R) if (r.lo !== undefined && r.len === 32) r.net = r.lo;
    }
    /* BGP 設定、鄰居狀態、學到的路由、寫入路由表 */
    bgp(dev) { const k = [...dev.cfg.keys()].find(x => x.startsWith('router bgp ')); return k && dev.routing() ? { as: +k.split(' ')[2], k, L: dev.lines(k) } : null; }
    bgpPeers(dev) {
      const b = this.bgp(dev); if (!b) return [];
      return b.L.map(l => l.match(/^neighbor (\S+) remote-as (\d+)$/)).filter(Boolean).map(m => {
        const ip = ip2n(m[1]), as = +m[2]; let up = null;
        for (const i of dev.l3()) if (net(ip, i.len) === net(i.ip, i.len)) for (const e of this.seg(dev, i.name)) if (e.i.ip === ip) { const o = this.bgp(e.dev); if (o && o.as === as && o.L.includes(`neighbor ${n2ip(i.ip)} remote-as ${b.as}`)) up = e.dev; }
        return { ip, as, up };
      });
    }
    bgpTable(dev, seen = []) {
      const b = this.bgp(dev); if (!b || seen.includes(dev)) return [];
      const T = []; const conn = dev.l3().map(i => [net(i.ip, i.len), i.len]);
      for (const l of b.L) { const m = l.match(/^network (\S+) mask (\S+)$/); if (!m) continue; const n = ip2n(m[1]), len = maskLen(m[2]); if (conn.some(c => c[0] === n && c[1] === len) || dev.lines('').some(x => x.startsWith(`ip route ${m[1]} ${m[2]} `))) T.push({ net: n, len, path: [], nh: 0 }); }
      for (const p of this.bgpPeers(dev)) if (p.up) for (const r of this.bgpTable(p.up, [...seen, dev])) if (!r.path.includes(b.as) && !(r.ib && p.as === b.as)) T.push({ net: r.net, len: r.len, path: p.as === b.as ? r.path : [p.as, ...r.path], nh: p.as === b.as && r.nh && !this.bgp(p.up).L.some(x => /next-hop-self$/.test(x)) ? r.nh : p.ip, ib: p.as === b.as });
      return T;
    }
    bgpRoutes(dev, R) { const best = new Map(); for (const r of this.bgpTable(dev)) { const k = r.net + '/' + r.len, b = best.get(k); if (!b || r.path.length < b.path.length) best.set(k, r); } for (const r of best.values()) if (r.nh) R.push({ t: 'B', net: r.net, len: r.len, ad: r.ib ? 200 : 20, m: 0, nh: r.nh }); }
    /* 每個 HSRP 群組的狀態；優先權大者為 Active，相同時比 IP */
    hsrp(dev) {
      const out = [];
      for (const i of dev.l3()) for (const l of dev.lines('interface ' + i.name)) {
        const m = l.match(/^standby (\d+) ip (\S+)$/); if (!m) continue;
        const g = (d, n) => ({ d, ip: n.ip, pri: +(d.val('interface ' + n.name, `standby ${m[1]} priority`) || 100) });
        const all = [g(dev, i), ...this.seg(dev, i.name).filter(e => e.dev.kind !== 'pc' && e.dev.has('interface ' + e.i.name, l)).map(e => g(e.dev, e.i))].sort((a, b) => b.pri - a.pri || b.ip - a.ip);
        out.push({ ifc: i.name, grp: m[1], vip: ip2n(m[2]), pri: g(dev, i).pri, pre: dev.has('interface ' + i.name, `standby ${m[1]} preempt`), st: all[0].d === dev ? 'Active' : all[1].d === dev ? 'Standby' : 'Listen', act: all[0], sby: all[1] });
      }
      return out;
    }
    /* owns 這個 IP 是不是該設備的（含 HSRP 虛擬 IP）；lookup 最長前綴匹配 */
    owns(dev, n) { return dev.l3().some(i => i.ip === n) || dev.kind !== 'pc' && this.hsrp(dev).some(h => h.vip === n && h.st === 'Active'); }
    lookup(dev, n) { let b = null; for (const r of this.routes(dev)) if (net(n, r.len) === r.net && (!b || r.len > b.len)) b = r; return b; }
    /* 介面上的 ACL 是否放行 */
    acl(dev, ifc, dir, src, dst, proto = 'icmp') {
      if (dev.kind === 'pc') return true;
      const g = dev.lines('interface ' + ifc).find(l => l.startsWith('ip access-group ') && l.endsWith(' ' + dir)); if (!g) return true;
      return this.match(dev, g.split(' ')[2], src, dst, proto) ?? true;
    }
    /* 依 ACL 名稱或編號比對；ACL 不存在或沒有內容時回傳 null */
    match(dev, name, src, dst, proto = 'icmp') {
      const std = dev.lines('').filter(x => x.startsWith(`access-list ${name} `)).map(x => x.split(' '));
      if (std.length) { const hit = std.find(w => w[3] === 'any' || w[3] === 'host' && src === ip2n(w[4]) || w[3] !== 'host' && inWild(src, ip2n(w[3]), ip2n(w[4]))); return !!hit && hit[2] === 'permit'; }
      const L = dev.cfg.get('ip access-list extended ' + name); if (!L || !L.some(x => !x.startsWith('remark'))) return null;
      for (const l of L) {
        const w = l.split(' '); if (w[0] === 'remark' || w[1] !== 'ip' && w[1] !== proto) continue;
        let k = 2; const m = n => { if (w[k] === 'any') { k++; return true; } if (w[k] === 'host') { k += 2; return ip2n(w[k - 1]) === n; } k += 2; return inWild(n, ip2n(w[k - 2]), ip2n(w[k - 1])); };
        const a = m(src), b = m(dst); if (a && b) return w[0] === 'permit';
      }
      return false;
    }
    /* ---------- MAC 與 ARP ---------- */
    /* 每個介面固定的 MAC（由設備與介面名稱算出，重新整理後不會變） */
    mac(dev, ifc) { let h = 7; for (const c of dev.name + '|' + ifc.split('.')[0]) h = (h * 31 + c.charCodeAt(0)) % 16777216; const x = h.toString(16).padStart(6, '0'); return `0050.56${x.slice(0, 2)}.${x.slice(2)}`; }
    /* 封包從 dev 的介面 me 到達 hit 之後，兩端記下 ARP，途中的交換器記下來源 MAC */
    learn(dev, me, hit, nh) {
      if (!me) return;
      const a = this.mac(dev, me.name), h = hit.dev.kind !== 'pc' && this.hsrp(hit.dev).find(x => x.vip === nh), b = h ? '0000.0c07.ac' + (+h.grp % 256).toString(16).padStart(2, '0') : this.mac(hit.dev, hit.i.name);
      dev.arp.set(nh, b); hit.dev.arp.set(me.ip, a);
      const vlan = this.vlanOf(hit.dev, hit.i.name, hit.path) ?? this.vlanOf(dev, me.name, [...hit.path].reverse());
      hit.path.forEach((n, k) => {
        const sw = this.dev[n]; if (sw.kind !== 'sw') return;
        const T = this.heard.get(n) || {}; this.heard.set(n, T);
        const see = (m, near) => { const p = near && sw.ports.find(x => { const q = this.peer(n, x); return q && q.d === near && sw.portUp(x); }); if (p) T[(vlan ?? 1) + ' ' + m] = sw.bundle(p) || p; };
        see(a, hit.path[k - 1]); see(b, hit.path[k + 1]);
      });
    }
    /* 端點所屬的 VLAN：SVI 看編號、子介面看標籤，其他看它接的交換器埠 */
    vlanOf(dev, ifc, path) {
      const v = ifc.match(/^[Vv]lan(\d+)$/); if (v) return +v[1];
      if (ifc.includes('.')) return +dev.val('interface ' + ifc, 'encapsulation dot1Q');
      const port = dev.kind === 'pc' ? 'eth0' : ifc, q = this.peer(dev.name, port), s = q && this.dev[q.d];
      return s && s.kind === 'sw' && s.l2(q.p) && path.includes(q.d) ? (x => (x.trunk ? x.native : x.vlan))(s.sw(q.p)) : undefined;
    }
    /* ---------- NAT ---------- */
    /* side 介面標示的 inside／outside；statics 靜態 NAT 對應 */
    side(dev, ifc) { return dev.kind === 'pc' ? null : dev.val('interface ' + ifc, 'ip nat'); }
    statics(dev) { return dev.kind === 'pc' ? [] : dev.lines('').map(l => l.match(/^ip nat inside source static (\S+) (\S+)$/)).filter(Boolean).map(m => ({ local: ip2n(m[1]), global: ip2n(m[2]) })); }
    /* inside → outside：先路由再轉換；回傳新的來源位址 */
    snat(dev, from, to, src, dst, log) {
      if (this.side(dev, from) !== 'inside' || this.side(dev, to) !== 'outside') return src;
      const st = this.statics(dev).find(x => x.local === src); let global = st && st.global;
      if (!st) for (const l of dev.lines('')) {
        const m = l.match(/^ip nat inside source list (\S+) interface (\S+) overload$/); if (!m || !this.match(dev, m[1], src, dst)) continue;
        const i = dev.l3().find(x => x.name === m[2]); if (i) { global = i.ip; break; }
      }
      if (global === undefined) return src;
      log.push({ dev, local: src, global });
      if (!st) { dev.xlate = dev.xlate.filter(x => x.local !== src || x.dst !== dst); dev.xlate.push({ local: src, global, dst }); if (dev.xlate.length > 20) dev.xlate.shift(); }
      return global;
    }
    /* 單向轉送；回傳 {ok, dev, why, path, hops, src, nat}。sess 是去程留下的 NAT 紀錄，回程用來還原 */
    walk(dev, src, dst, sess = []) {
      const path = [dev.name], hops = [], nat = []; let from = null;
      for (let ttl = 0; ttl < 16; ttl++) {
        if (from && this.side(dev, from) === 'outside') { const x = sess.find(e => e.dev === dev && e.global === dst) || this.statics(dev).find(e => e.global === dst); if (x) dst = x.local; }
        if (this.owns(dev, dst)) return { ok: true, dev, path, hops, src, dst, nat };
        if (ttl && dev.kind === 'pc') return { ok: false, why: `${dev.name} 不是路由器，不會轉送封包`, path, hops };
        if (dev.kind !== 'pc' && !dev.routing() && ttl) return { ok: false, why: `${dev.name} 沒有啟用 ip routing`, path, hops };
        const r = this.lookup(dev, dst);
        if (!r) return { ok: false, why: `${dev.name} 沒有到 ${n2ip(dst)} 的路由`, path, hops, code: 'U.U.U' };
        const nh = r.nh ?? dst; let ifc = r.ifc;
        if (r.nh !== undefined) { const v = dev.l3().find(i => net(nh, i.len) === net(i.ip, i.len)); if (!v) return { ok: false, why: `${dev.name} 的下一跳 ${n2ip(nh)} 不可達`, path, hops }; ifc = v.name; }
        if (from) src = this.snat(dev, from, ifc, src, dst, nat);
        if (ttl && !this.acl(dev, ifc, 'out', src, dst)) return { ok: false, why: `被 ${dev.name} 在 ${ifc} 出方向的 ACL 擋下`, path, hops, code: 'U.U.U' };
        const hit = this.seg(dev, ifc).find(e => this.owns(e.dev, nh) && (e.i.ip === nh || this.hsrp(e.dev).some(h => h.ifc === e.i.name && h.vip === nh)) || this.side(e.dev, e.i.name) === 'outside' && this.statics(e.dev).some(x => x.global === nh));
        if (!hit) return { ok: false, why: `${dev.name} 在 ${ifc} 找不到 ${n2ip(nh)}（ARP 沒有回應，請檢查對端介面、VLAN 與 trunk）`, path, hops };
        this.learn(dev, dev.l3().find(i => i.name === ifc), hit, nh);
        path.push(...hit.path.slice(1)); dev = hit.dev; from = hit.i.name; hops.push(n2ip(hit.i.ip));
        if (!this.acl(dev, hit.i.name, 'in', src, dst)) return { ok: false, why: `被 ${dev.name} 在 ${hit.i.name} 進方向的 ACL 擋下`, path, hops, code: 'U.U.U' };
      }
      return { ok: false, why: '封包繞圈超過 TTL（路由迴圈）', path, hops };
    }
    /* 完整的 ping：去程與回程都要成功。失敗時 why 說明原因 */
    ping(from, dst, src) {
      this.ver = (this.ver || 0) + 1;
      const d = this.dev[from], n = ip2n(dst);
      if (n === null) return { ok: false, why: 'IP 格式錯誤', path: [from] };
      if (src === undefined) { const r = this.lookup(d, n), l3 = d.l3(); const i = r && (r.nh === undefined ? l3.find(x => x.name === r.ifc) : l3.find(x => net(r.nh, x.len) === net(x.ip, x.len))); src = i ? i.ip : l3.length ? l3[0].ip : null; }
      if (src === null) return { ok: false, why: `${from} 沒有啟用中的 IP 介面`, path: [from] };
      const go = this.walk(d, src, n); if (!go.ok) return go;
      const back = this.walk(go.dev, go.dst, go.src, go.nat);
      return back.ok ? go : { ok: false, why: '去程成功，但回程失敗：' + back.why, path: go.path, hops: go.hops };
    }

    /* ---------- show 指令 ---------- */
    show(d, c, args) {
      this.ver = (this.ver || 0) + 1;
      const cx = d.os === 'cx', pad = (s, n) => String(s).padEnd(n), T = (h, rows, w) => [h, ...rows].map(r => r.map((x, i) => pad(x, w[i])).join('').trimEnd()).join('\n');
      if (c === 'show running-config') return 'Building configuration...\n\n' + d.running();
      if (c.startsWith('show running-config interface')) { const s = 'interface ' + args[0]; return d.cfg.has(s) ? [s, ...d.lines(s).map(x => (cx ? '    ' : ' ') + x), 'end'].join('\n') : '% 沒有這個介面'; }
      if (c === 'show version') return cx ? 'ArubaOS-CX（教學模擬器）\nVersion      : 10.x\nHostname     : ' + d.host : `Cisco IOS XE Software（教學模擬器）\n${d.host} uptime is 1 hour, 12 minutes`;
      if (c === 'show ip interface brief') {
        const l3 = d.l3(true), names = [...d.cfg.keys()].filter(k => k.startsWith('interface ')).map(k => k.slice(10));
        const rows = names.filter(n => !cx || l3.some(i => i.name === n)).map(n => { const i = l3.find(x => x.name === n), sh = d.shut(n), up = i ? i.up : /^(Gigabit|1\/)/.test(n) ? d.portUp(n) : !sh; return cx ? [n, i ? n2ip(i.ip) + '/' + i.len : '', (up ? 'up' : 'down') + '/' + (up ? 'up' : 'down')] : [n, i ? n2ip(i.ip) : 'unassigned', 'YES ' + (i ? 'manual' : 'unset'), sh ? 'administratively down' : up ? 'up' : 'down', up ? 'up' : 'down']; });
        return cx ? T(['Interface', 'IP Address', 'link/admin'], rows, [12, 20, 12]) : T(['Interface', 'IP-Address', 'OK? Method', 'Status', 'Protocol'], rows, [23, 16, 12, 23, 8]);
      }
      if (c === 'show interfaces status' || c === 'show interface brief') return T(['Port', 'Status', 'Mode', 'Vlan'], d.ports.map(p => { const L = d.l2(p), s = L && d.sw(p); return [shortIf(p), d.shut(p) ? 'disabled' : d.portUp(p) ? 'connected' : 'notconnect', !L ? 'routed' : s.trunk ? 'trunk' : 'access', !L ? '--' : s.trunk ? 'trunk' : s.vlan]; }), [10, 13, 9, 8]);
      if (/^show interfaces? /.test(c) && args.length) {
        const n = args[0], i = d.l3(true).find(x => x.name === n); if (!d.cfg.has('interface ' + n)) return '% 沒有這個介面';
        const sh = d.shut(n), up = i ? i.up : /^(Gigabit|1\/)/.test(n) ? d.portUp(n) : !sh;
        return `${n} is ${sh ? 'administratively down' : up ? 'up' : 'down'}, line protocol is ${up ? 'up' : 'down'}\n  Hardware address is ${this.mac(d, n)}${i ? `\n  Internet address is ${n2ip(i.ip)}/${i.len}` : ''}\n  0 input errors, 0 CRC, 0 output errors${sh ? '\n（介面被關閉，用 no shutdown 開啟）' : up ? '' : '\n（沒有連線：檢查線路，以及對面的介面有沒有開啟）'}`;
      }
      if (c === 'show ip arp' || c === 'show arp') {
        const own = d.l3().map(i => [n2ip(i.ip), '-', macText(this.mac(d, i.name), d.os), i.name]), got = [...d.arp].map(([n, m]) => [n2ip(n), '0', macText(m, d.os), (d.l3().find(i => net(i.ip, i.len) === net(n, i.len)) || { name: '' }).name]).filter(r => r[3]);
        return own.length ? T(['Address', 'Age', 'Hardware Addr', 'Interface'], [...own, ...got], [17, 6, 19, 22]) + (got.length ? '' : '\n（還沒有學到別人。先 ping 一次再看）') : '（沒有啟用中的 IP 介面）';
      }
      if (/^show mac/.test(c)) {
        if (d.kind !== 'sw') return '% 這台是路由器，沒有 MAC 位址表。看鄰居請用 show ip arp';
        const rows = Object.entries(this.heard.get(d.name) || {}).map(([k, p]) => [k.split(' ')[0], macText(k.split(' ')[1], d.os), 'DYNAMIC', shortIf(p)]).sort((a, b) => a[0] - b[0]);
        return rows.length ? T(['Vlan', 'Mac Address', 'Type', 'Ports'], rows, [7, 19, 10, 12]) : '（表是空的。交換器要看到流量才會學習，先從電腦 ping 一次）';
      }
      if (c === 'show vlan brief' || c === 'show vlan') {
        const vs = [...d.cfg.keys()].filter(k => k.startsWith('vlan ')).map(k => +k.slice(5)).sort((a, b) => a - b);
        if (!vs.length) return '% 這台沒有 VLAN 資料庫';
        return T(['VLAN', 'Name', 'Status', 'Ports'], vs.map(v => [v, d.val('vlan ' + v, 'name') || (v === 1 ? 'default' : 'VLAN' + String(v).padStart(4, '0')), 'active', d.ports.filter(p => d.l2(p) && (cx ? d.carries(p, v) : !d.sw(p).trunk && d.sw(p).vlan === v)).map(shortIf).join(', ')]), [6, 18, 9, 30]);
      }
      if (c === 'show interfaces trunk') {
        const t = d.ports.filter(p => d.l2(p) && d.sw(p).trunk && d.portUp(p)); if (!t.length) return '（目前沒有運作中的 trunk）';
        const has = [...d.cfg.keys()].filter(k => k.startsWith('vlan ')).map(k => +k.slice(5));
        return T(['Port', 'Mode', 'Encapsulation', 'Status', 'Native vlan'], t.map(p => [shortIf(p), 'on', '802.1q', 'trunking', d.sw(p).native]), [10, 7, 15, 11, 11]) + '\n\n' + T(['Port', 'Vlans allowed on trunk'], t.map(p => [shortIf(p), d.sw(p).allowed ? vtext(d.sw(p).allowed) || 'none' : '1-4094']), [10, 30]) + '\n\n' + T(['Port', 'Vlans allowed and active'], t.map(p => [shortIf(p), vtext(has.filter(v => d.carries(p, v))) || 'none']), [10, 30]);
      }
      if (c === 'show ip route') {
        const R = this.routes(d), g = R.find(r => !r.len);
        if (!R.length) return '（路由表是空的。介面有設定 IP 並啟用嗎？）';
        const via = r => (r.nh === undefined ? `is directly connected, ${r.ifc}` : `[${r.ad}/${r.m}] via ${n2ip(r.nh)}${r.ifc ? ', ' + r.ifc : ''}`);
        const loc = cx ? [] : d.l3().map(i => `${pad('L', 6)}${n2ip(i.ip)}/32 is directly connected, ${i.name}`);
        return (cx ? '' : 'Codes: L - local, C - connected, S - static, O - OSPF, IA - OSPF inter area\n       E2 - OSPF external type 2, B - BGP, * - candidate default\n\n') + `Gateway of last resort is ${g ? n2ip(g.nh) + ' to network 0.0.0.0' : 'not set'}\n\n` + [...R.map(r => pad(r.t === 'S' && !r.len ? 'S*' : r.t, 6) + n2ip(r.net) + '/' + r.len + ' ' + via(r)), ...loc].join('\n');
      }
      if (/^show ip ospf neighbor/.test(c)) {
        const a = this.ospfAdj(d); if (!a.length) return '（沒有 OSPF 鄰居。檢查：介面是否啟用、area、網段、hello 計時器、passive-interface）';
        const st = n => { if (n.i.p2p || n.j.p2p) return 'FULL/  -'; const x = [n.i, n.j].filter(i => i.pri).sort((p, q) => q.pri - p.pri || (ip2n(q === n.i ? d.ospf().rid : n.rid) - ip2n(p === n.i ? d.ospf().rid : n.rid))); return 'FULL/' + (x[0] === n.j ? 'DR' : n.j.pri ? 'BDR' : 'DROTHER'); };
        return T(['Neighbor ID', 'Pri', 'State', 'Dead Time', 'Address', 'Interface'], a.map(n => [n.rid, n.j.pri, st(n), '00:00:3' + (n.rid.charCodeAt(0) % 9), n2ip(n.j.ip), n.i.name]), [16, 6, 15, 12, 16, 22]);
      }
      if (c === 'show ip protocols') { const o = d.ospf(), b = this.bgp(d); return [o && `Routing Protocol is "ospf"\n  Router ID ${o.rid}\n  OSPF 介面：\n` + (o.ifs.map(i => `    ${i.name}  area ${i.area}${i.passive ? '  (passive)' : ''}`).join('\n') || '    （沒有）'), b && `Routing Protocol is "bgp ${b.as}"`].filter(Boolean).join('\n\n') || '（沒有執行路由協定）'; }
      if (c === 'show etherchannel summary' || c === 'show lacp interfaces') {
        const g = {}; for (const p of d.ports) { const b = d.bundle(p); if (b) (g[b] ||= []).push(p); }
        if (!Object.keys(g).length) return '（沒有設定鏈路聚合）';
        return (cx ? '' : 'Flags:  D - down   P - bundled   I - stand-alone   S - Layer2   U - in use\n\n') + T(['Group', 'Port-channel', 'Protocol', 'Ports'], Object.entries(g).map(([b, P]) => { const ok = P.filter(p => d.portUp(p) && this.poUp(d, p)); return [b.replace(/\D/g, ''), shortIf(b) + (ok.length ? '(SU)' : '(SD)'), cx ? 'LACP' : /on$/.test(d.val('interface ' + P[0], 'channel-group')) ? '-' : /desirable|auto/.test(d.val('interface ' + P[0], 'channel-group')) ? 'PAgP' : 'LACP', P.map(p => shortIf(p) + (ok.includes(p) ? '(P)' : d.portUp(p) ? '(I)' : '(D)')).join(' ')]; }), [7, 15, 11, 30]);
      }
      if (c === 'show standby brief') { const h = this.hsrp(d); return h.length ? '                     P 代表已設定 preempt\n' + T(['Interface', 'Grp', 'Pri', 'P', 'State', 'Active', 'Standby', 'Virtual IP'], h.map(x => [shortIf(x.ifc), x.grp, x.pri, x.pre ? 'P' : '', x.st, x.act.d === d ? 'local' : n2ip(x.act.ip), x.sby ? (x.sby.d === d ? 'local' : n2ip(x.sby.ip)) : 'unknown', n2ip(x.vip)]), [12, 5, 5, 3, 9, 16, 16, 16]) : '（沒有設定 HSRP）'; }
      if (c === 'show ip bgp summary') { const b = this.bgp(d); if (!b) return '% BGP not active'; return `BGP router identifier ${d.val(b.k, 'bgp router-id') || n2ip(Math.max(0, ...d.l3().map(i => i.ip)))}, local AS number ${b.as}\n\n` + T(['Neighbor', 'V', 'AS', 'Up/Down', 'State/PfxRcd'], this.bgpPeers(d).map(p => [n2ip(p.ip), 4, p.as, p.up ? '00:05:12' : 'never', p.up ? this.bgpTable(p.up, [d]).filter(r => !r.path.includes(b.as)).length : 'Active']), [16, 4, 12, 11, 14]); }
      if (c === 'show ip bgp') { const b = this.bgp(d); if (!b) return '% BGP not active'; return T(['   Network', 'Next Hop', 'LocPrf', 'Weight', 'Path'], this.bgpTable(d).map(r => ['*> ' + n2ip(r.net) + '/' + r.len, n2ip(r.nh), r.ib ? 100 : '', r.nh ? 0 : 32768, [...r.path, 'i'].join(' ')]), [24, 16, 8, 8, 20]) || '（沒有 BGP 路由）'; }
      if (c === 'show ip access-lists') { const std = {}; for (const l of d.lines('')) { const m = l.match(/^access-list (\d+) (.+)$/); if (m) (std[m[1]] ||= []).push(m[2]); }
        const a = [...Object.entries(std).map(([k, L]) => ['Standard IP access list ' + k, L]), ...[...d.cfg].filter(x => x[0].startsWith('ip access-list')).map(([k, L]) => [k.replace('ip access-list extended', 'Extended IP access list'), L])];
        return a.length ? a.map(([k, L]) => k + '\n' + L.map((l, i) => `    ${(i + 1) * 10} ${l}`).join('\n')).join('\n') : '（沒有 ACL）'; }
      if (c === 'show ip nat translations') {
        const rows = [...this.statics(d).map(x => ['---', n2ip(x.global), n2ip(x.local), '---', '---']), ...d.xlate.map((x, i) => ['icmp', `${n2ip(x.global)}:${i + 1}`, `${n2ip(x.local)}:${i + 1}`, n2ip(x.dst), n2ip(x.dst)])];
        return rows.length ? T(['Pro', 'Inside global', 'Inside local', 'Outside local', 'Outside global'], rows, [6, 20, 20, 18, 18]) : '（轉換表是空的。檢查：inside／outside 有沒有標、ACL 有沒有符合、有沒有流量經過）';
      }
      if (c === 'show tacacs') { const t = [...d.cfg].filter(x => x[0].startsWith('tacacs server ')); return t.length ? t.map(([k]) => `Tacacs+ Server -  public  :\n               Server name: ${k.split(' ')[2]}\n            Server address: ${d.val(k, 'address ipv4') || '（未設定）'}\n               Server port: 49`).join('\n') : '（沒有設定 TACACS+ 伺服器）'; }
      if (c === 'show ip ssh') return d.flags.rsa ? `SSH Enabled - version ${d.val('', 'ip ssh version') === '2' ? '2.0' : '1.99'}\nAuthentication timeout: 120 secs; Authentication retries: 3\n金鑰長度：${d.flags.rsa} bits` : 'SSH Disabled - version 1.99\n%Please create RSA keys to enable SSH.';
      if (c === 'show spanning-tree summary') return `Switch is in ${d.val('', 'spanning-tree mode') || 'pvst'} mode\n${d.lines('').filter(l => l.startsWith('spanning-tree vlan')).join('\n') || '（沒有調整 priority）'}`;
      if (c === 'show port-security') { const P = d.ports.filter(p => d.has('interface ' + p, 'switchport port-security')); return P.length ? T(['Secure Port', 'MaxSecureAddr', 'Security Action'], P.map(p => [shortIf(p), d.val('interface ' + p, 'switchport port-security maximum') || 1, d.val('interface ' + p, 'switchport port-security violation') || 'shutdown']), [14, 16, 16]) : '（沒有介面啟用 port security）'; }
      if (c === 'show access-session') {
        const r = d.ports.filter(p => d.val('interface ' + p, 'authentication port-control') === 'auto' && d.portUp(p));
        return r.length ? T(['Interface', 'Host mode', 'Method', 'Policy'], r.map(p => { const s = 'interface ' + p; return [shortIf(p), d.val(s, 'authentication host-mode') || 'single-host', [d.has(s, 'dot1x pae authenticator') && 'dot1x', d.has(s, 'mab') && 'mab'].filter(Boolean).join(', ') || '（未啟用）', d.has(s, 'authentication open') ? 'open（Monitor）' : 'closed']; }), [12, 14, 14, 18]) : 'No sessions currently exist';
      }
      if (c === 'show vsf') {
        const m = [...d.cfg.keys()].filter(k => k.startsWith('vsf member ')).map(k => k.split(' ')[2]).sort((a, b) => a - b), sec = d.val('', 'vsf secondary-member');
        return `Force Autojoin : Disabled\nSplit Detection Method : ${d.val('', 'vsf split-detect') || 'None'}\n\n` + T(['Mbr', 'Role', 'Link 1', 'Link 2'], (m.length ? m : ['1']).map(x => [x, x === '1' ? 'Conductor' : x === sec ? 'Standby' : 'Member', d.val('vsf member ' + x, 'link 1') || '-', d.val('vsf member ' + x, 'link 2') || '-']), [6, 12, 12, 12]);
      }
      if (c === 'show ip dhcp snooping') return `Switch DHCP snooping is ${d.has('', 'ip dhcp snooping') ? 'enabled' : 'disabled'}\nDHCP snooping is configured on following VLANs: ${d.val('', 'ip dhcp snooping vlan') || 'none'}\n\n` + T(['Interface', 'Trusted', 'Rate limit (pps)'], d.ports.map(p => [shortIf(p), d.has('interface ' + p, 'ip dhcp snooping trust') ? 'yes' : 'no', d.val('interface ' + p, 'ip dhcp snooping limit rate') || 'unlimited']), [13, 10, 16]);
      const list = re => [...d.cfg].filter(x => re.test(x[0]));
      if (c === 'show wlan summary') { const w = list(/^wlan /); return w.length ? T(['ID', 'Profile Name', 'SSID', 'Status', 'Security'], w.map(([k, L]) => { const n = k.split(' '); return [n[2], n[1], n[3], L.includes('shutdown') ? 'DOWN' : 'UP', [L.includes('security wpa wpa3') && 'WPA3', L.includes('security wpa wpa2') && 'WPA2', ...L.filter(x => x.startsWith('security wpa akm')).map(x => x.split(' ')[3].toUpperCase())].filter(Boolean).join('/')]; }), [5, 16, 16, 8, 24]) : '（還沒有 WLAN）'; }
      if (c === 'show wireless profile policy summary') { const w = list(/^wireless profile policy /); return w.length ? T(['Policy Profile Name', 'Status', 'VLAN', 'Switching'], w.map(([k, L]) => [k.split(' ')[3], L.includes('shutdown') ? 'DISABLED' : 'ENABLED', d.val(k, 'vlan') || '1', L.includes('no central switching') ? 'Local' : 'Central']), [22, 11, 14, 10]) : '（還沒有 Policy Profile）'; }
      if (c === 'show wireless tag policy summary') return list(/^wireless tag policy /).map(([k, L]) => k.split(' ')[3] + '\n' + (L.map(x => '    ' + x).join('\n') || '    （沒有對應任何 WLAN）')).join('\n') || '（還沒有 Policy Tag）';
      if (c === 'show wireless tag site summary') return list(/^wireless tag site /).map(([k, L]) => k.split(' ')[3].padEnd(18) + (L.includes('no local-site') ? 'FlexConnect' : 'Local') + (d.val(k, 'flex-profile') ? '  flex-profile ' + d.val(k, 'flex-profile') : '')).join('\n') || '（還沒有 Site Tag）';
      if (c === 'show ap tag summary') return T(['AP Name', 'AP Mac', 'Site Tag', 'Policy Tag', 'RF Tag', 'Mode'], (this.def.aps || []).map(([n, m]) => { const t = this.ap(d, m); return [n, m, t.site, t.policy, d.val('ap ' + m, 'rf-tag') || 'default-rf-tag', t.flex ? 'FlexConnect' : 'Local']; }), [10, 17, 19, 21, 16, 12]);
      return '（這個指令在模擬器中沒有輸出）';
    }
    /* 9800：由 AP 的 Tag 推算實際廣播的 SSID、VLAN 與轉送方式 */
    ap(d, mac) {
      const s = 'ap ' + mac, policy = d.val(s, 'policy-tag') || 'default-policy-tag', site = d.val(s, 'site-tag') || 'default-site-tag';
      const flex = d.has('wireless tag site ' + site, 'no local-site'), fp = d.val('wireless tag site ' + site, 'flex-profile'), ssids = [];
      for (const l of d.lines('wireless tag policy ' + policy)) {
        const m = l.match(/^wlan (\S+) policy (\S+)$/); if (!m) continue;
        const wk = [...d.cfg.keys()].find(k => k.startsWith(`wlan ${m[1]} `)), pk = 'wireless profile policy ' + m[2];
        if (!wk || !d.cfg.has(pk) || d.has(wk, 'shutdown') || d.has(pk, 'shutdown')) continue;
        ssids.push({ ssid: wk.split(' ')[3], sec: d.lines(wk), vlan: d.val(pk, 'vlan') || '1', local: d.has(pk, 'no central switching'), pol: d.lines(pk) });
      }
      return { policy, site, flex, fp, ssids };
    }
    /* 給題目檢查用的簡寫 */
    ok(from, to) { return this.ping(from, to).ok; }
    nbrs(n) { this.ver = (this.ver || 0) + 1; return this.ospfAdj(this.dev[n]).length; }
  }
  NL.Lab = Lab;
  NL.ip = { ip2n, n2ip, maskLen, lenMask, net };
}
