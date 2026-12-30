'use strict';
/* 實驗室題目。每個實驗的欄位：
     id 代號、t 名稱、lv 難度、min 分鐘、os 系統、lesson 對應課程、goal 目標
     devs 設備（kind：rt 路由器、sw 交換器、pc 電腦；ports 介面；init 初始設定）；aps 無線 AP
     wires 接線「設備:介面 設備:介面」；pos 3D 圖上的 [種類, x, z]
     tasks 任務 [說明, 檢查函式 (網路) => 是否完成, 提示]
     sol 參考解答，每台設備一段指令。測試會照著輸入，全部任務都要過關 */
window.NL = window.NL || {};
{
  const G = 'GigabitEthernet', pc = (ip, gw) => ({ kind: 'pc', ip, gw }), I = p => 'interface ' + p;
  const ports = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => G + '0/' + (a + i)), cxp = n => Array.from({ length: n }, (_, i) => '1/1/' + (i + 1));
  NL.labs = [
    {
      id: 'basic', t: '第一次設定路由器', lv: '入門', min: 10, os: 'Cisco IOS', lesson: 'cli',
      goal: '新路由器剛拆封。設定名稱、密碼與介面 IP，讓 PC1 可以 ping 到閘道。',
      devs: { R1: { kind: 'rt', ports: ports(0, 1) }, PC1: pc('10.1.10.5/24', '10.1.10.1') },
      wires: [`R1:${G}0/0 PC1`], pos: { PC1: ['pc', -3.4, 0], R1: ['router', 3.4, 0] },
      tasks: [
        ['把設備名稱改成 HQ-R1', n => n.dev.R1.host === 'HQ-R1', 'enable → configure terminal → hostname HQ-R1'],
        ['設定加密的 enable 密碼（請用練習用密碼，不要用真實密碼）', n => n.dev.R1.val('', 'enable secret') !== null, 'enable secret <密碼>'],
        ['G0/0 設定 10.1.10.1/24 並啟用', n => n.dev.R1.l3().some(i => i.name === G + '0/0' && NL.ip.n2ip(i.ip) === '10.1.10.1' && i.len === 24), 'interface g0/0 → ip address 10.1.10.1 255.255.255.0 → no shutdown'],
        ['PC1 可以 ping 到 10.1.10.1', n => n.ok('PC1', '10.1.10.1'), '切換到 PC1 分頁，輸入 ping 10.1.10.1'],
        ['儲存設定，重開機後才不會消失', n => !!n.dev.R1.saved, '回到特權模式輸入 write memory']
      ],
      sol: { R1: 'enable\nconfigure terminal\nhostname HQ-R1\nenable secret Lab-Only-1\ninterface g0/0\nip address 10.1.10.1 255.255.255.0\nno shutdown\nend\nwrite memory' }
    },
    {
      id: 'vlan', t: 'VLAN 與單臂路由', lv: '入門', min: 15, os: 'Cisco IOS', lesson: 'vlan',
      goal: '業務部用 VLAN 10、財務部用 VLAN 20。先隔開兩個部門，再用 R1 的子介面讓他們互通。',
      devs: { SW1: { kind: 'sw', ports: ports(1, 3) }, R1: { kind: 'rt', ports: ports(0, 0) }, PC1: pc('10.1.10.10/24', '10.1.10.1'), PC2: pc('10.1.20.10/24', '10.1.20.1') },
      wires: [`SW1:${G}0/1 PC1`, `SW1:${G}0/2 PC2`, `SW1:${G}0/3 R1:${G}0/0`],
      pos: { PC1: ['pc', -5.4, -2.2], PC2: ['pc', -5.4, 2.4], SW1: ['switch', 0, 0], R1: ['router', 5, 0] },
      tasks: [
        ['在 SW1 建立 VLAN 10（SALES）與 VLAN 20（FINANCE）', n => n.dev.SW1.val('vlan 10', 'name') === 'SALES' && n.dev.SW1.val('vlan 20', 'name') === 'FINANCE', 'vlan 10 → name SALES'],
        ['G0/1 為 access VLAN 10，G0/2 為 access VLAN 20', n => [[1, 10], [2, 20]].every(([p, v]) => n.dev.SW1.has(I(G + '0/' + p), 'switchport mode access') && n.dev.SW1.val(I(G + '0/' + p), 'switchport access vlan') === '' + v), 'interface g0/1 → switchport mode access → switchport access vlan 10'],
        ['G0/3 設成 trunk，只允許 VLAN 10 與 20', n => { const s = n.dev.SW1.sw(G + '0/3'); return s.trunk && s.allowed && s.allowed.size === 2 && s.allowed.has(10) && s.allowed.has(20); }, '先 switchport trunk encapsulation dot1q，再 switchport mode trunk，最後 switchport trunk allowed vlan 10,20'],
        ['R1 建立子介面 G0/0.10 與 G0/0.20，當兩個 VLAN 的閘道（.1）', n => ['10', '20'].every(v => n.dev.R1.l3().some(i => i.name === `${G}0/0.${v}` && NL.ip.n2ip(i.ip) === `10.1.${v}.1`)), 'interface g0/0 → no shutdown；interface g0/0.10 → encapsulation dot1Q 10 → ip address 10.1.10.1 255.255.255.0'],
        ['PC1 可以 ping 到 PC2（10.1.20.10）', n => n.ok('PC1', '10.1.20.10'), '在 PC1 輸入 ping 10.1.20.10']
      ],
      sol: { SW1: 'enable\nconf t\nvlan 10\nname SALES\nvlan 20\nname FINANCE\ninterface g0/1\nswitchport mode access\nswitchport access vlan 10\ninterface g0/2\nswitchport mode access\nswitchport access vlan 20\ninterface g0/3\nswitchport trunk encapsulation dot1q\nswitchport mode trunk\nswitchport trunk allowed vlan 10,20\nend', R1: 'enable\nconf t\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 10.1.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 10.1.20.1 255.255.255.0\nend' }
    },
    {
      id: 'static', t: '靜態路由與回程路由', lv: '入門', min: 12, os: 'Cisco IOS', lesson: 'route',
      goal: '兩個辦公室的介面都已設定好，但彼此不認識對方的網段。補上路由，記得回程也要有。',
      devs: { R1: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 10.1.1.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.0.12.1 255.255.255.252\nno shutdown' }, R2: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 10.2.2.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.0.12.2 255.255.255.252\nno shutdown' }, PC1: pc('10.1.1.10/24', '10.1.1.1'), PC2: pc('10.2.2.10/24', '10.2.2.1') },
      wires: [`R1:${G}0/0 PC1`, `R1:${G}0/1 R2:${G}0/1`, `R2:${G}0/0 PC2`],
      pos: { PC1: ['pc', -6.6, 0], R1: ['router', -2.3, 0], R2: ['router', 2.3, 0], PC2: ['pc', 6.6, 0] },
      tasks: [
        ['R1 加上到 10.2.2.0/24 的靜態路由', n => n.dev.R1.lines('').some(l => l.startsWith('ip route 10.2.2.0 255.255.255.0 10.0.12.2')), 'ip route 10.2.2.0 255.255.255.0 10.0.12.2'],
        ['R2 加上回程路由到 10.1.1.0/24', n => n.dev.R2.lines('').some(l => l.startsWith('ip route 10.1.1.0 255.255.255.0 10.0.12.1')), '在 R2：ip route 10.1.1.0 255.255.255.0 10.0.12.1'],
        ['PC1 可以 ping 到 PC2（10.2.2.10）', n => n.ok('PC1', '10.2.2.10'), 'PC1：ping 10.2.2.10。失敗時看括號裡的分析']
      ],
      sol: { R1: 'enable\nconf t\nip route 10.2.2.0 255.255.255.0 10.0.12.2\nend', R2: 'enable\nconf t\nip route 10.1.1.0 255.255.255.0 10.0.12.1\nend' }
    },
    {
      id: 'ssh', t: '設備加固：只允許 SSH', lv: '入門', min: 10, os: 'Cisco IOS', lesson: 'mgmt',
      goal: 'Telnet 會用明碼傳密碼。關掉它，改用 SSHv2 與本機帳號。',
      devs: { SW1: { kind: 'sw', ports: ports(1, 1) }, PC1: pc('10.1.1.10/24', '10.1.1.1') },
      wires: [`SW1:${G}0/1 PC1`], pos: { PC1: ['pc', -3.4, 0], SW1: ['switch', 3.4, 0] },
      tasks: [
        ['設定名稱（任意）與網域名稱', n => n.dev.SW1.lines('').some(l => l.startsWith('hostname')) && n.dev.SW1.lines('').some(l => /^ip domain[ -]name/.test(l)), 'hostname SW-ACCESS；ip domain name lab.example'],
        ['產生至少 2048 位元的 RSA 金鑰，使用 SSH 第 2 版', n => (n.dev.SW1.flags.rsa || 0) >= 2048 && n.dev.SW1.val('', 'ip ssh version') === '2', 'crypto key generate rsa modulus 2048；ip ssh version 2'],
        ['建立權限 15 的本機帳號，使用 secret', n => n.dev.SW1.lines('').some(l => /^username \S+ privilege 15 secret/.test(l)), 'username admin privilege 15 secret <練習密碼>'],
        ['VTY 0–4 只允許 SSH，並使用本機帳號登入', n => n.dev.SW1.val('line vty 0 4', 'transport input') === 'ssh' && n.dev.SW1.has('line vty 0 4', 'login local'), 'line vty 0 4 → transport input ssh → login local'],
        ['VTY 閒置 10 分鐘內自動登出', n => { const v = n.dev.SW1.val('line vty 0 4', 'exec-timeout'); if (!v) return false; const [m, s] = v.split(' ').map(Number); return m * 60 + s > 0 && m * 60 + s <= 600; }, 'exec-timeout 5 0']
      ],
      sol: { SW1: 'enable\nconf t\nhostname SW-ACCESS\nip domain name lab.example\ncrypto key generate rsa modulus 2048\nip ssh version 2\nusername admin privilege 15 secret Lab-Only-1\nline vty 0 4\ntransport input ssh\nlogin local\nexec-timeout 5 0\nend' }
    },
    {
      id: 'lacp', t: 'LACP 鏈路聚合', lv: 'CCNP', min: 12, os: 'Cisco IOS', lesson: 'lacp',
      goal: '兩台交換器之間有兩條線。綁成 Port-channel 1，讓兩條線都能用，並載送 VLAN 10。',
      devs: { SW1: { kind: 'sw', ports: ports(1, 3), init: 'vlan 10\ninterface g0/1\nswitchport mode access\nswitchport access vlan 10' }, SW2: { kind: 'sw', ports: ports(1, 3), init: 'vlan 10\ninterface g0/1\nswitchport mode access\nswitchport access vlan 10' }, PC1: pc('10.1.10.11/24', '10.1.10.1'), PC2: pc('10.1.10.12/24', '10.1.10.1') },
      wires: [`SW1:${G}0/1 PC1`, `SW1:${G}0/2 SW2:${G}0/2`, `SW1:${G}0/3 SW2:${G}0/3`, `SW2:${G}0/1 PC2`],
      pos: { PC1: ['pc', -6.6, 0], SW1: ['switch', -2.4, 0], SW2: ['switch', 2.4, 0], PC2: ['pc', 6.6, 0] },
      tasks: [
        ['SW1 的 G0/2–3 加入 channel-group 1，使用 LACP active', n => ['0/2', '0/3'].every(p => n.dev.SW1.val(I(G + p), 'channel-group') === '1 mode active'), 'interface range g0/2 - 3 → channel-group 1 mode active'],
        ['SW2 也加入，模式要能協商成功', n => ['0/2', '0/3'].every(p => /^1 mode (active|passive)$/.test(n.dev.SW2.val(I(G + p), 'channel-group') || '')), 'active 或 passive 都可以'],
        ['兩端的 Port-channel 1 都設成 trunk', n => ['SW1', 'SW2'].every(d => n.dev[d].has(I('Port-channel1'), 'switchport mode trunk')), 'interface po1 → switchport trunk encapsulation dot1q → switchport mode trunk'],
        ['PC1 可以 ping 到 PC2（10.1.10.12）', n => n.ok('PC1', '10.1.10.12'), '用 show etherchannel summary 確認看到 (P)']
      ],
      sol: { SW1: 'enable\nconf t\ninterface range g0/2 - 3\nchannel-group 1 mode active\ninterface po1\nswitchport trunk encapsulation dot1q\nswitchport mode trunk\nend', SW2: 'enable\nconf t\ninterface range g0/2 - 3\nchannel-group 1 mode passive\ninterface po1\nswitchport trunk encapsulation dot1q\nswitchport mode trunk\nend' }
    },
    {
      id: 'ospf', t: 'OSPF 三台路由器', lv: 'CCNP', min: 18, os: 'Cisco IOS', lesson: 'ospf',
      goal: '介面 IP 都設好了。用 OSPF 讓所有網段互通，並讓使用者網段不要送出 Hello。',
      devs: {
        R1: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 10.1.1.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.0.12.1 255.255.255.252\nno shutdown' },
        R2: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 10.0.12.2 255.255.255.252\nno shutdown\ninterface g0/1\nip address 10.0.23.1 255.255.255.252\nno shutdown' },
        R3: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 10.3.3.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.0.23.2 255.255.255.252\nno shutdown' },
        PC1: pc('10.1.1.10/24', '10.1.1.1'), PC3: pc('10.3.3.10/24', '10.3.3.1')
      },
      wires: [`R1:${G}0/0 PC1`, `R1:${G}0/1 R2:${G}0/0`, `R2:${G}0/1 R3:${G}0/1`, `R3:${G}0/0 PC3`],
      pos: { PC1: ['pc', -7, 2], R1: ['router', -4, -1], R2: ['router', 0, -1], R3: ['router', 4, -1], PC3: ['pc', 7, 2] },
      tasks: [
        ['三台都啟用 OSPF，Router ID 分別是 1.1.1.1、2.2.2.2、3.3.3.3', n => ['1', '2', '3'].every(i => { const o = n.dev['R' + i].ospf(); return o && o.rid === Array(4).fill(i).join('.') && [...n.dev['R' + i].cfg.keys()].some(k => k.startsWith('router ospf') && n.dev['R' + i].val(k, 'router-id')); }), 'router ospf 1 → router-id 1.1.1.1'],
        ['R1–R2 與 R2–R3 建立鄰居（area 0）', n => n.nbrs('R1') === 1 && n.nbrs('R2') === 2 && n.nbrs('R3') === 1 && ['R1', 'R2', 'R3'].every(r => n.dev[r].ospf().ifs.every(i => i.area === '0')), 'network 10.0.12.0 0.0.0.3 area 0'],
        ['R1 與 R3 的 G0/0 宣告進 OSPF，並設為 passive', n => ['R1', 'R3'].every(r => { const o = n.dev[r].ospf(), i = o && o.ifs.find(x => x.name === G + '0/0'); return i && i.passive; }), 'network 10.1.1.0 0.0.0.255 area 0；passive-interface g0/0'],
        ['PC1 可以 ping 到 PC3（10.3.3.10）', n => n.ok('PC1', '10.3.3.10'), 'show ip route 應該看到 O 開頭的路由']
      ],
      sol: { R1: 'enable\nconf t\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 10.0.12.0 0.0.0.3 area 0\nnetwork 10.1.1.0 0.0.0.255 area 0\npassive-interface g0/0\nend', R2: 'enable\nconf t\nrouter ospf 1\nrouter-id 2.2.2.2\nnetwork 10.0.0.0 0.0.255.255 area 0\nend', R3: 'enable\nconf t\nrouter ospf 1\nrouter-id 3.3.3.3\nnetwork 10.0.23.0 0.0.0.3 area 0\nnetwork 10.3.3.0 0.0.0.255 area 0\npassive-interface g0/0\nend' }
    },
    {
      id: 'hsrp', t: 'HSRP 閘道備援', lv: 'CCNP', min: 15, os: 'Cisco IOS', lesson: 'fhrp',
      goal: 'PC1 的閘道是 10.1.10.1，但目前沒有設備使用這個 IP。讓 R1、R2 共同提供，平常由 R1 負責。',
      devs: { SW1: { kind: 'sw', ports: ports(1, 3) }, R1: { kind: 'rt', ports: ports(0, 0), init: 'interface g0/0\nip address 10.1.10.2 255.255.255.0\nno shutdown' }, R2: { kind: 'rt', ports: ports(0, 0), init: 'interface g0/0\nip address 10.1.10.3 255.255.255.0\nno shutdown' }, PC1: pc('10.1.10.50/24', '10.1.10.1') },
      wires: [`SW1:${G}0/1 PC1`, `SW1:${G}0/2 R1:${G}0/0`, `SW1:${G}0/3 R2:${G}0/0`],
      pos: { PC1: ['pc', -5.4, 0], SW1: ['switch', -0.6, 0], R1: ['router', 4.6, -2.4], R2: ['router', 4.6, 2.6] },
      tasks: [
        ['R1、R2 都加入 standby 群組 10，虛擬 IP 為 10.1.10.1', n => ['R1', 'R2'].every(r => n.dev[r].has(I(G + '0/0'), 'standby 10 ip 10.1.10.1')), 'interface g0/0 → standby 10 ip 10.1.10.1'],
        ['R1 priority 110 並啟用 preempt', n => n.dev.R1.val(I(G + '0/0'), 'standby 10 priority') === '110' && n.dev.R1.has(I(G + '0/0'), 'standby 10 preempt'), 'standby 10 priority 110；standby 10 preempt'],
        ['R1 是 Active、R2 是 Standby', n => { const a = n.hsrp(n.dev.R1)[0], b = n.hsrp(n.dev.R2)[0]; return !!a && !!b && a.st === 'Active' && b.st === 'Standby'; }, 'show standby brief'],
        ['PC1 可以 ping 到閘道 10.1.10.1', n => n.ok('PC1', '10.1.10.1'), '完成後可以試著把 R1 的 G0/0 shutdown，再 ping 一次，看 R2 接手']
      ],
      sol: { R1: 'enable\nconf t\ninterface g0/0\nstandby 10 ip 10.1.10.1\nstandby 10 priority 110\nstandby 10 preempt\nend', R2: 'enable\nconf t\ninterface g0/0\nstandby 10 ip 10.1.10.1\nend' }
    },
    {
      id: 'bgp', t: 'eBGP 對接電信商', lv: 'CCNP', min: 15, os: 'Cisco IOS', lesson: 'bgp',
      goal: '公司 AS 65001 要和電信商 AS 100 建立 eBGP，宣告自己的網段，並學到對方的網段。',
      devs: { R1: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 198.51.100.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 203.0.113.2 255.255.255.252\nno shutdown' }, ISP: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 192.0.2.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 203.0.113.1 255.255.255.252\nno shutdown' }, PC1: pc('198.51.100.10/24', '198.51.100.1'), WEB: pc('192.0.2.80/24', '192.0.2.1') },
      wires: [`R1:${G}0/0 PC1`, `R1:${G}0/1 ISP:${G}0/1`, `ISP:${G}0/0 WEB`],
      pos: { PC1: ['pc', -6.6, 0], R1: ['router', -2.3, 0], ISP: ['router', 2.3, 0], WEB: ['server', 6.6, 0] },
      tasks: [
        ['R1 使用 AS 65001，鄰居 203.0.113.1 為 AS 100', n => n.dev.R1.has('router bgp 65001', 'neighbor 203.0.113.1 remote-as 100'), 'router bgp 65001 → neighbor 203.0.113.1 remote-as 100'],
        ['ISP 使用 AS 100，鄰居 203.0.113.2 為 AS 65001', n => n.dev.ISP.has('router bgp 100', 'neighbor 203.0.113.2 remote-as 65001'), '兩邊都要設，BGP 不會自動找鄰居'],
        ['兩邊各自宣告自己的 /24', n => n.dev.R1.has('router bgp 65001', 'network 198.51.100.0 mask 255.255.255.0') && n.dev.ISP.has('router bgp 100', 'network 192.0.2.0 mask 255.255.255.0'), 'network 198.51.100.0 mask 255.255.255.0（遮罩要和路由表一致）'],
        ['PC1 可以 ping 到網站 192.0.2.80', n => n.ok('PC1', '192.0.2.80'), 'show ip bgp summary 的 State/PfxRcd 應該是數字']
      ],
      sol: { R1: 'enable\nconf t\nrouter bgp 65001\nneighbor 203.0.113.1 remote-as 100\nnetwork 198.51.100.0 mask 255.255.255.0\nend', ISP: 'enable\nconf t\nrouter bgp 100\nneighbor 203.0.113.2 remote-as 65001\nnetwork 192.0.2.0 mask 255.255.255.0\nend' }
    },
    {
      id: 'acl', t: '用 ACL 隔離訪客', lv: 'CCNP', min: 15, os: 'Cisco IOS', lesson: 'sec',
      goal: '訪客網段 10.1.20.0/24 不能碰財務主機網段 10.1.99.0/24，但其他地方都可以去。員工不受影響。',
      devs: { R1: { kind: 'rt', ports: ports(0, 3), init: 'interface g0/0\nip address 10.1.10.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.1.20.1 255.255.255.0\nno shutdown\ninterface g0/2\nip address 10.1.99.1 255.255.255.0\nno shutdown\ninterface g0/3\nip address 10.1.50.1 255.255.255.0\nno shutdown' }, STAFF: pc('10.1.10.5/24', '10.1.10.1'), GUEST: pc('10.1.20.5/24', '10.1.20.1'), FIN: pc('10.1.99.10/24', '10.1.99.1'), WEB: pc('10.1.50.80/24', '10.1.50.1') },
      wires: [`R1:${G}0/0 STAFF`, `R1:${G}0/1 GUEST`, `R1:${G}0/2 FIN`, `R1:${G}0/3 WEB`],
      pos: { STAFF: ['pc', -5.4, -2.4], GUEST: ['laptop', -5.4, 2.6], R1: ['router', 0, 0], FIN: ['server', 5.4, -2.4], WEB: ['server', 5.4, 2.6] },
      tasks: [
        ['建立延伸 ACL GUEST-IN，先 deny 訪客到財務', n => { const l = n.dev.R1.lines('ip access-list extended GUEST-IN').filter(x => !x.startsWith('remark')); return l[0] === 'deny ip 10.1.20.0 0.0.0.255 10.1.99.0 0.0.0.255'; }, 'ip access-list extended GUEST-IN → deny ip 10.1.20.0 0.0.0.255 10.1.99.0 0.0.0.255'],
        ['套用在 G0/1 的進入方向', n => n.dev.R1.has(I(G + '0/1'), 'ip access-group GUEST-IN in'), 'interface g0/1 → ip access-group GUEST-IN in'],
        ['GUEST 無法 ping 到 FIN（10.1.99.10）', n => !n.ok('GUEST', '10.1.99.10') && n.dev.R1.has(I(G + '0/1'), 'ip access-group GUEST-IN in'), ''],
        ['GUEST 可以 ping 到 WEB（10.1.50.80）', n => n.ok('GUEST', '10.1.50.80') && n.dev.R1.has(I(G + '0/1'), 'ip access-group GUEST-IN in'), 'ACL 最後有隱含拒絕，要補 permit ip any any'],
        ['STAFF 仍然可以 ping 到 FIN', n => n.ok('STAFF', '10.1.99.10'), '員工不應該受影響'],
      ],
      sol: { R1: 'enable\nconf t\nip access-list extended GUEST-IN\ndeny ip 10.1.20.0 0.0.0.255 10.1.99.0 0.0.0.255\npermit ip any any\ninterface g0/1\nip access-group GUEST-IN in\nend' }
    },
    {
      id: 'cxbasic', t: 'Aruba CX：VLAN 與 SVI', lv: 'Aruba', min: 15, os: 'AOS-CX', lesson: 'cx',
      goal: '把 CX 交換器設成小型辦公室的核心：兩個 VLAN、兩個閘道，兩個部門可以互通。',
      devs: { CX1: { os: 'cx', kind: 'sw', ports: cxp(3) }, PC1: pc('10.1.10.10/24', '10.1.10.1'), PC2: pc('10.1.20.10/24', '10.1.20.1') },
      wires: ['CX1:1/1/1 PC1', 'CX1:1/1/2 PC2'], pos: { PC1: ['pc', -5, -1.8], PC2: ['pc', -5, 2.4], CX1: ['cx', 2.4, 0] },
      tasks: [
        ['建立 VLAN 10 與 VLAN 20', n => n.dev.CX1.cfg.has('vlan 10') && n.dev.CX1.cfg.has('vlan 20'), 'configure terminal → vlan 10 → vlan 20'],
        ['1/1/1 為 L2 access VLAN 10，1/1/2 為 L2 access VLAN 20', n => [[1, 10], [2, 20]].every(([p, v]) => n.dev.CX1.l2('1/1/' + p) && n.dev.CX1.val(I('1/1/' + p), 'vlan access') === '' + v), 'interface 1/1/1 → no routing → vlan access 10'],
        ['建立兩個 SVI 當閘道：10.1.10.1/24 與 10.1.20.1/24', n => ['10', '20'].every(v => n.dev.CX1.l3().some(i => i.name === 'vlan' + v && NL.ip.n2ip(i.ip) === `10.1.${v}.1`)), 'interface vlan 10 → ip address 10.1.10.1/24（CX 直接用斜線長度）'],
        ['PC1 可以 ping 到 PC2（10.1.20.10）', n => n.ok('PC1', '10.1.20.10'), '在 PC1 輸入 ping 10.1.20.10']
      ],
      sol: { CX1: 'configure terminal\nvlan 10\nvlan 20\ninterface 1/1/1\nno routing\nvlan access 10\ninterface 1/1/2\nno routing\nvlan access 20\ninterface vlan 10\nip address 10.1.10.1/24\ninterface vlan 20\nip address 10.1.20.1/24\nend' }
    },
    {
      id: 'cxospf', t: 'Aruba CX：LAG 與 OSPF', lv: 'Aruba', min: 18, os: 'AOS-CX', lesson: 'cx',
      goal: '兩台 CX 用 LAG 1 相連，在 VLAN 99 上跑 OSPF，讓兩邊的使用者網段互通。',
      devs: { CX1: { os: 'cx', kind: 'sw', ports: cxp(3), init: 'vlan 10\nvlan 99\ninterface 1/1/1\nno routing\nvlan access 10\ninterface vlan 10\nip address 10.1.10.1/24\ninterface vlan 99\nip address 10.0.99.1/30' }, CX2: { os: 'cx', kind: 'sw', ports: cxp(3), init: 'vlan 20\nvlan 99\ninterface 1/1/1\nno routing\nvlan access 20\ninterface vlan 20\nip address 10.1.20.1/24\ninterface vlan 99\nip address 10.0.99.2/30' }, PC1: pc('10.1.10.10/24', '10.1.10.1'), PC2: pc('10.1.20.10/24', '10.1.20.1') },
      wires: ['CX1:1/1/1 PC1', 'CX1:1/1/2 CX2:1/1/2', 'CX1:1/1/3 CX2:1/1/3', 'CX2:1/1/1 PC2'],
      pos: { PC1: ['pc', -6.6, 0], CX1: ['cx', -2.4, 0], CX2: ['cx', 2.4, 0], PC2: ['pc', 6.6, 0] },
      tasks: [
        ['兩台都建立 LAG 1：LACP active、trunk 允許 VLAN 99', n => ['CX1', 'CX2'].every(d => n.dev[d].val(I('lag1'), 'lacp mode') === 'active' && n.dev[d].carries('1/1/2', 99) && n.dev[d].sw('1/1/2').trunk), 'interface lag 1 → no routing → vlan trunk allowed 99 → lacp mode active'],
        ['1/1/2 與 1/1/3 加入 LAG 1', n => ['CX1', 'CX2'].every(d => ['2', '3'].every(p => n.dev[d].val(I('1/1/' + p), 'lag') === '1')), 'interface 1/1/2 → lag 1'],
        ['兩台啟用 OSPF 1 與 area 0，VLAN 99 介面建立鄰居', n => n.nbrs('CX1') === 1 && n.nbrs('CX2') === 1, 'router ospf 1 → area 0；interface vlan 99 → ip ospf 1 area 0（CX 在介面下啟用）'],
        ['PC1 可以 ping 到 PC2（10.1.20.10）', n => n.ok('PC1', '10.1.20.10'), '使用者 VLAN 的介面也要 ip ospf 1 area 0']
      ],
      sol: Object.fromEntries([['CX1', 10, 1], ['CX2', 20, 2]].map(([d, v, i]) => [d, `configure terminal\ninterface lag 1\nno routing\nvlan trunk allowed 99\nlacp mode active\ninterface 1/1/2\nlag 1\ninterface 1/1/3\nlag 1\nrouter ospf 1\nrouter-id ${i}.${i}.${i}.${i}\narea 0\ninterface vlan 99\nip ospf 1 area 0\ninterface vlan ${v}\nip ospf 1 area 0\nend`]))
    },
    {
      id: 'l2sec', t: '接入層防護', lv: 'CCNP', min: 15, os: 'Cisco IOS', lesson: 'l2sec',
      goal: '使用者埠 G0/1 可能被亂接設備。限制 MAC 數量，並擋掉假的 DHCP 與 ARP。G0/3 是接核心的上行埠。',
      devs: { SW1: { kind: 'sw', ports: ports(1, 3), init: 'vlan 10\ninterface g0/1\nswitchport mode access\nswitchport access vlan 10\ninterface g0/3\nswitchport trunk encapsulation dot1q\nswitchport mode trunk' }, R1: { kind: 'rt', ports: ports(0, 0), init: 'interface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 10.1.10.1 255.255.255.0' }, PC1: pc('10.1.10.10/24', '10.1.10.1') },
      wires: [`SW1:${G}0/1 PC1`, `SW1:${G}0/3 R1:${G}0/0`], pos: { PC1: ['pc', -5, 0], SW1: ['switch', 0, 0], R1: ['router', 5, 0] },
      tasks: [
        ['G0/1 啟用 port security，最多 2 個 MAC，違規時 restrict', n => { const s = I(G + '0/1'), d = n.dev.SW1; return d.has(s, 'switchport port-security') && d.val(s, 'switchport port-security maximum') === '2' && d.val(s, 'switchport port-security violation') === 'restrict'; }, '三行：switchport port-security、… maximum 2、… violation restrict。第一行才是真正啟用'],
        ['全域與 VLAN 10 啟用 DHCP Snooping', n => n.dev.SW1.has('', 'ip dhcp snooping') && (n.dev.SW1.val('', 'ip dhcp snooping vlan') || '').split(',').includes('10'), 'ip dhcp snooping；ip dhcp snooping vlan 10'],
        ['VLAN 10 啟用 Dynamic ARP Inspection', n => (n.dev.SW1.val('', 'ip arp inspection vlan') || '').split(',').includes('10'), 'ip arp inspection vlan 10'],
        ['上行 G0/3 設為兩者的信任埠，G0/1 不可信任', n => { const d = n.dev.SW1, t = (p, x) => d.has(I(G + p), x); return t('0/3', 'ip dhcp snooping trust') && t('0/3', 'ip arp inspection trust') && !t('0/1', 'ip dhcp snooping trust') && !t('0/1', 'ip arp inspection trust'); }, '在 g0/3：ip dhcp snooping trust 與 ip arp inspection trust'],
        ['G0/1 啟用 PortFast 與 BPDU Guard，PC1 仍可 ping 到 10.1.10.1', n => n.dev.SW1.has(I(G + '0/1'), 'spanning-tree portfast') && n.dev.SW1.has(I(G + '0/1'), 'spanning-tree bpduguard enable') && n.ok('PC1', '10.1.10.1'), 'spanning-tree portfast；spanning-tree bpduguard enable']
      ],
      sol: { SW1: 'enable\nconf t\nip dhcp snooping\nip dhcp snooping vlan 10\nip arp inspection vlan 10\ninterface g0/1\nswitchport port-security\nswitchport port-security maximum 2\nswitchport port-security violation restrict\nspanning-tree portfast\nspanning-tree bpduguard enable\ninterface g0/3\nip dhcp snooping trust\nip arp inspection trust\nend' }
    },
    {
      id: 'ospfma', t: 'OSPF 多區域與預設路由', lv: 'CCNP', min: 18, os: 'Cisco IOS', lesson: 'ospf2',
      goal: 'R1–R2 屬於 Area 0，R2–R3 屬於 Area 1。R1 負責連網際網路，要把預設路由發給所有人。',
      devs: {
        R1: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 203.0.113.2 255.255.255.252\nno shutdown\ninterface g0/1\nip address 10.0.12.1 255.255.255.252\nno shutdown\nip route 0.0.0.0 0.0.0.0 203.0.113.1' },
        R2: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 10.0.12.2 255.255.255.252\nno shutdown\ninterface g0/1\nip address 10.1.23.1 255.255.255.252\nno shutdown' },
        R3: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 10.1.30.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.1.23.2 255.255.255.252\nno shutdown' },
        ISP: { kind: 'rt', ports: ports(0, 0), init: 'interface g0/0\nip address 203.0.113.1 255.255.255.252\nno shutdown\nip route 10.0.0.0 255.0.0.0 203.0.113.2' }, PC1: pc('10.1.30.10/24', '10.1.30.1')
      },
      wires: [`ISP:${G}0/0 R1:${G}0/0`, `R1:${G}0/1 R2:${G}0/0`, `R2:${G}0/1 R3:${G}0/1`, `R3:${G}0/0 PC1`],
      pos: { ISP: ['cloud', -7.4, 0], R1: ['router', -3.6, 0], R2: ['router', 0.2, 0], R3: ['router', 4, 0], PC1: ['pc', 7.6, 0] },
      tasks: [
        ['R1–R2 在 Area 0 建立鄰居', n => n.ospfAdj(n.dev.R1).some(a => a.dev === n.dev.R2 && a.i.area === '0'), '兩台都要 router ospf 1 → network 10.0.12.0 0.0.0.3 area 0'],
        ['R2–R3 在 Area 1 建立鄰居', n => n.ospfAdj(n.dev.R2).some(a => a.dev === n.dev.R3 && a.i.area === '1'), 'network 10.1.23.0 0.0.0.3 area 1'],
        ['R3 的使用者網段 10.1.30.0/24 宣告在 Area 1，R1 看到 O IA 路由', n => { n.ver = (n.ver || 0) + 1; return n.routes(n.dev.R1).some(r => r.t === 'O IA' && NL.ip.n2ip(r.net) === '10.1.30.0'); }, 'R3：network 10.1.30.0 0.0.0.255 area 1；在 R1 用 show ip route 確認'],
        ['R1 把預設路由發布給 OSPF', n => { n.ver = (n.ver || 0) + 1; return n.routes(n.dev.R3).some(r => r.t === 'O*E2'); }, 'R1：router ospf 1 → default-information originate'],
        ['PC1 可以 ping 到 ISP（203.0.113.1）', n => n.ok('PC1', '203.0.113.1'), 'ping 203.0.113.1']
      ],
      sol: { R1: 'enable\nconf t\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 10.0.12.0 0.0.0.3 area 0\ndefault-information originate\nend', R2: 'enable\nconf t\nrouter ospf 1\nrouter-id 2.2.2.2\nnetwork 10.0.12.0 0.0.0.3 area 0\nnetwork 10.1.23.0 0.0.0.3 area 1\nend', R3: 'enable\nconf t\nrouter ospf 1\nrouter-id 3.3.3.3\nnetwork 10.1.23.0 0.0.0.3 area 1\nnetwork 10.1.30.0 0.0.0.255 area 1\nend' }
    },
    {
      id: 'wlan9800', t: 'Catalyst 9800：建立 WPA3 SSID', lv: 'Cisco 無線', min: 18, os: 'IOS XE（9800）', lesson: 'tags',
      goal: '總部要一個 WPA3 的 SSID「HOME」，用戶進 VLAN 10。做好 WLAN、Policy，再用 Tag 貼到 AP1。',
      devs: { WLC1: { os: 'wlc', kind: 'sw', ports: ports(1, 2), init: 'vlan 10\ninterface g0/1\nswitchport trunk encapsulation dot1q\nswitchport mode trunk' }, SW1: { kind: 'sw', ports: ports(1, 2), init: 'vlan 10\ninterface g0/1\nswitchport trunk encapsulation dot1q\nswitchport mode trunk' } },
      aps: [['AP1', '0011.2233.4455']], extra: { AP1: ['ap', -5.4, 0, 'AP1\n0011.2233.4455'], STA: ['laptop', -5.4, 3.6, '用戶'] }, extraLinks: 'AP1-SW1 STA.AP1',
      wires: [`WLC1:${G}0/1 SW1:${G}0/1`], pos: { SW1: ['switch', -0.6, 0], WLC1: ['wlc', 4.6, 0] },
      tasks: [
        ['建立 WLAN：設定檔 HOME、編號 1、SSID HOME', n => n.dev.WLC1.cfg.has('wlan HOME 1 HOME'), 'configure terminal → wlan HOME 1 HOME'],
        ['改成純 WPA3-SAE：關閉 dot1x 與 WPA2，PMF 必要，設定密碼並啟用', n => { const k = 'wlan HOME 1 HOME', d = n.dev.WLC1, h = x => d.has(k, x); return h('security wpa wpa3') && h('security wpa akm sae') && !h('security wpa wpa2') && !h('security wpa akm dot1x') && h('security pmf mandatory') && d.val(k, 'security wpa psk set-key ascii 0') !== null && !h('shutdown'); }, 'no security wpa akm dot1x → no security wpa wpa2 → security wpa wpa3 → security wpa akm sae → security wpa psk set-key ascii 0 <練習密碼> → security pmf mandatory → no shutdown'],
        ['建立 Policy Profile PP-HQ：VLAN 10，並啟用', n => { const k = 'wireless profile policy PP-HQ', d = n.dev.WLC1; return d.val(k, 'vlan') === '10' && !d.has(k, 'shutdown'); }, 'wireless profile policy PP-HQ → vlan 10 → no shutdown（預設是關閉的）'],
        ['建立 Policy Tag PT-HQ，把 HOME 對應到 PP-HQ', n => n.dev.WLC1.has('wireless tag policy PT-HQ', 'wlan HOME policy PP-HQ'), 'wireless tag policy PT-HQ → wlan HOME policy PP-HQ'],
        ['AP1 貼上 PT-HQ，開始廣播 SSID HOME', n => n.ap(n.dev.WLC1, '0011.2233.4455').ssids.some(s => s.ssid === 'HOME' && s.vlan === '10'), 'ap 0011.2233.4455 → policy-tag PT-HQ；用 show ap tag summary 與 show wlan summary 檢查']
      ],
      sol: { WLC1: 'enable\nconf t\nwlan HOME 1 HOME\nno security wpa akm dot1x\nno security wpa wpa2\nsecurity wpa wpa3\nsecurity wpa akm sae\nsecurity wpa psk set-key ascii 0 Lab-Only-123\nsecurity pmf mandatory\nno shutdown\nwireless profile policy PP-HQ\nvlan 10\nno shutdown\nwireless tag policy PT-HQ\nwlan HOME policy PP-HQ\nap 0011.2233.4455\npolicy-tag PT-HQ\nend' }
    },
    {
      id: 'flex9800', t: 'Catalyst 9800：分店 FlexConnect', lv: 'Cisco 無線', min: 18, os: 'IOS XE（9800）', lesson: 'flex',
      goal: 'SSID BRANCH 已經存在，但流量全繞回總部。改成分店本地轉送：AP 管理用 VLAN 5，用戶用 VLAN 20。',
      devs: { WLC1: { os: 'wlc', kind: 'sw', ports: ports(1, 2), init: 'wlan BRANCH 5 BRANCH\nsecurity dot1x authentication-list ISE\nno shutdown\nwireless profile policy PP-BR\nvlan 20\nno shutdown\nwireless tag policy PT-BR\nwlan BRANCH policy PP-BR\nap 00aa.bbcc.0001\npolicy-tag PT-BR' }, SW1: { kind: 'sw', ports: ports(1, 3), init: 'vlan 5\nvlan 20\ninterface g0/1\nswitchport mode access\nswitchport access vlan 5' } },
      aps: [['AP-BR1', '00aa.bbcc.0001']], extra: { AP1: ['ap', -5.4, 0, 'AP-BR1\n接 SW1 G0/1'], STA: ['laptop', -5.4, 3.6, '分店用戶'] }, extraLinks: 'AP1-SW1 STA.AP1',
      wires: [`WLC1:${G}0/1 SW1:${G}0/3`], pos: { SW1: ['switch', -0.6, 0], WLC1: ['wlc', 4.6, 0] },
      tasks: [
        ['Policy Profile PP-BR 改為本地轉送（關閉 central switching 與 association）', n => { const k = 'wireless profile policy PP-BR', d = n.dev.WLC1; return d.has(k, 'no central switching') && d.has(k, 'no central association'); }, 'wireless profile policy PP-BR → no central switching → no central association'],
        ['建立 Flex Profile FP-BR，native VLAN 為 5', n => n.dev.WLC1.val('wireless profile flex FP-BR', 'native-vlan-id') === '5', 'wireless profile flex FP-BR → native-vlan-id 5'],
        ['建立 Site Tag ST-BR：關閉 local-site 並套用 FP-BR', n => { const k = 'wireless tag site ST-BR', d = n.dev.WLC1; return d.has(k, 'no local-site') && d.val(k, 'flex-profile') === 'FP-BR'; }, 'wireless tag site ST-BR → no local-site → flex-profile FP-BR'],
        ['AP 貼上 ST-BR，變成 FlexConnect 並本地轉送 BRANCH', n => { const a = n.ap(n.dev.WLC1, '00aa.bbcc.0001'); return a.flex && a.ssids.some(s => s.ssid === 'BRANCH' && s.local); }, 'ap 00aa.bbcc.0001 → site-tag ST-BR'],
        ['SW1 的 G0/1 改成 trunk：native VLAN 5，允許 5 與 20', n => { const s = n.dev.SW1.sw(G + '0/1'); return s.trunk && s.native === 5 && !!s.allowed && s.allowed.has(5) && s.allowed.has(20) && s.allowed.size === 2; }, '最常漏掉的一步。switchport trunk encapsulation dot1q → switchport mode trunk → switchport trunk native vlan 5 → switchport trunk allowed vlan 5,20']
      ],
      sol: { WLC1: 'enable\nconf t\nwireless profile policy PP-BR\nno central association\nno central switching\nwireless profile flex FP-BR\nnative-vlan-id 5\nwireless tag site ST-BR\nno local-site\nflex-profile FP-BR\nap 00aa.bbcc.0001\nsite-tag ST-BR\nend', SW1: 'enable\nconf t\ninterface g0/1\nswitchport trunk encapsulation dot1q\nswitchport mode trunk\nswitchport trunk native vlan 5\nswitchport trunk allowed vlan 5,20\nend' }
    },
    {
      id: 'cxsec', t: 'Aruba CX：接入安全', lv: 'Aruba', min: 14, os: 'AOS-CX', lesson: 'cxsec',
      goal: 'CX1 的 1/1/1 接使用者、1/1/3 接核心。擋掉假的 DHCP 與 ARP，並限制每埠的設備數量。',
      devs: { CX1: { os: 'cx', kind: 'sw', ports: cxp(3), init: 'vlan 10\ninterface 1/1/1\nno routing\nvlan access 10\ninterface 1/1/3\nno routing\nvlan trunk native 1\nvlan trunk allowed 10' }, CORE: { os: 'cx', kind: 'sw', ports: cxp(1), init: 'vlan 10\ninterface 1/1/1\nno routing\nvlan trunk native 1\nvlan trunk allowed 10\ninterface vlan 10\nip address 10.1.10.1/24' }, PC1: pc('10.1.10.10/24', '10.1.10.1') },
      wires: ['CX1:1/1/1 PC1', 'CX1:1/1/3 CORE:1/1/1'], pos: { PC1: ['pc', -5, 0], CX1: ['cx', 0, 0], CORE: ['cx', 5, 0] },
      tasks: [
        ['全域與 VLAN 10 都啟用 DHCPv4 Snooping', n => n.dev.CX1.has('', 'dhcpv4-snooping') && n.dev.CX1.has('vlan 10', 'dhcpv4-snooping'), 'dhcpv4-snooping；vlan 10 → dhcpv4-snooping（兩處都要）'],
        ['VLAN 10 啟用 ARP Inspection', n => n.dev.CX1.has('vlan 10', 'arp inspection'), 'vlan 10 → arp inspection'],
        ['上行 1/1/3 設為兩者的信任埠，1/1/1 不可信任', n => { const d = n.dev.CX1, t = (p, x) => d.has(I('1/1/' + p), x); return t(3, 'dhcpv4-snooping trust') && t(3, 'arp inspection trust') && !t(1, 'dhcpv4-snooping trust') && !t(1, 'arp inspection trust'); }, 'interface 1/1/3 → dhcpv4-snooping trust → arp inspection trust'],
        ['1/1/1 啟用 port security，最多 2 台，並啟用 loop-protect', n => { const s = I('1/1/1'), d = n.dev.CX1; return d.val(s, 'port-access port-security') === 'enable' || d.has(s, 'port-access port-security enable') ? d.val(s, 'port-access port-security client-limit') === '2' && d.has(s, 'loop-protect') : false; }, 'port-access port-security enable → port-access port-security client-limit 2 → loop-protect'],
        ['PC1 仍可 ping 到閘道 10.1.10.1', n => n.dev.CX1.has('', 'dhcpv4-snooping') && n.ok('PC1', '10.1.10.1'), '安全設定不應該影響正常流量']
      ],
      sol: { CX1: 'configure terminal\ndhcpv4-snooping\nvlan 10\ndhcpv4-snooping\narp inspection\ninterface 1/1/3\ndhcpv4-snooping trust\narp inspection trust\ninterface 1/1/1\nport-access port-security enable\nport-access port-security client-limit 2\nloop-protect\nend' }
    },
    {
      id: 'dot1x', t: '有線 802.1X 與 MAB', lv: 'CCNP', min: 18, os: 'Cisco IOS', lesson: 'nacw',
      goal: 'G0/1 接 IP 電話，電話後面再接一台電腦。先用 Monitor Mode 導入：驗證照做、但不擋人。',
      devs: { SW1: { kind: 'sw', ports: ports(1, 2), init: 'vlan 10\ninterface g0/1\nswitchport mode access\nswitchport access vlan 10' }, PC1: pc('10.1.10.10/24', '10.1.10.1') },
      wires: [`SW1:${G}0/1 PC1`], pos: { PC1: ['pc', -3.4, 0], SW1: ['switch', 3.4, 0] },
      tasks: [
        ['啟用 AAA，建立 RADIUS 伺服器 ISE1（10.1.99.20，埠 1812／1813）並設定金鑰（請用練習用金鑰）', n => { const d = n.dev.SW1; return d.has('', 'aaa new-model') && d.has('radius server ISE1', 'address ipv4 10.1.99.20 auth-port 1812 acct-port 1813') && d.val('radius server ISE1', 'key') !== null; }, 'aaa new-model；radius server ISE1 → address ipv4 10.1.99.20 auth-port 1812 acct-port 1813 → key <練習金鑰>'],
        ['802.1X 驗證與網路授權都使用 RADIUS', n => ['aaa authentication dot1x default group radius', 'aaa authorization network default group radius'].every(l => n.dev.SW1.has('', l)), 'aaa authentication dot1x default group radius；aaa authorization network default group radius'],
        ['全域啟用 802.1X', n => n.dev.SW1.has('', 'dot1x system-auth-control'), 'dot1x system-auth-control。漏了這行，介面設定完全不會生效'],
        ['G0/1 同時啟用 802.1X 與 MAB，順序為先 dot1x 再 mab', n => { const s = I(G + '0/1'), d = n.dev.SW1; return d.has(s, 'dot1x pae authenticator') && d.has(s, 'mab') && d.has(s, 'authentication order dot1x mab') && d.has(s, 'authentication port-control auto'); }, 'authentication order dot1x mab、authentication port-control auto、mab、dot1x pae authenticator'],
        ['G0/1 使用 multi-auth 與 Monitor Mode（open），並設定 RADIUS 失效時進入 VLAN 999', n => { const s = I(G + '0/1'), d = n.dev.SW1; return d.has(s, 'authentication host-mode multi-auth') && d.has(s, 'authentication open') && d.val(s, 'authentication event server dead action authorize vlan') === '999'; }, 'authentication host-mode multi-auth、authentication open、authentication event server dead action authorize vlan 999。完成後看 show access-session']
      ],
      sol: { SW1: 'enable\nconf t\naaa new-model\nradius server ISE1\naddress ipv4 10.1.99.20 auth-port 1812 acct-port 1813\nkey Lab-Only-1\nexit\naaa authentication dot1x default group radius\naaa authorization network default group radius\ndot1x system-auth-control\ninterface g0/1\nauthentication host-mode multi-auth\nauthentication open\nauthentication order dot1x mab\nauthentication event server dead action authorize vlan 999\nauthentication port-control auto\nmab\ndot1x pae authenticator\nend\nshow access-session' }
    },
    {
      id: 'cxvsf', t: 'Aruba CX：VSF 環狀堆疊', lv: 'Aruba', min: 12, os: 'AOS-CX', lesson: 'vsf',
      goal: '把 3 台 CX 6300 規劃成環狀堆疊。每台用 25、26 埠當 VSF 連結，成員 2 當備援，並避免斷線時出現兩個主控。',
      devs: { CX1: { os: 'cx', kind: 'sw', ports: cxp(2) }, PC1: pc('10.1.10.10/24', '10.1.10.1') },
      wires: ['CX1:1/1/1 PC1'], pos: { PC1: ['pc', -3.4, 0], CX1: ['cx', 3.4, 0] },
      tasks: [
        ['成員 1：link 1 用 1/1/25、link 2 用 1/1/26', n => n.dev.CX1.val('vsf member 1', 'link 1') === '1/1/25' && n.dev.CX1.val('vsf member 1', 'link 2') === '1/1/26', 'vsf member 1 → link 1 1/1/25 → link 2 1/1/26'],
        ['成員 2 與成員 3 也各有兩條 VSF 連結，形成環狀', n => ['2', '3'].every(m => ['1', '2'].every(l => (n.dev.CX1.val('vsf member ' + m, 'link ' + l) || '').startsWith(m + '/1/')) && n.dev.CX1.val('vsf member ' + m, 'link 1') !== n.dev.CX1.val('vsf member ' + m, 'link 2')), '介面第一碼就是成員編號：vsf member 2 → link 1 2/1/25 → link 2 2/1/26'],
        ['指定成員 2 為 secondary（Standby）', n => n.dev.CX1.val('', 'vsf secondary-member') === '2', 'vsf secondary-member 2。正式設備執行時，成員 2 會重新開機'],
        ['啟用透過管理埠的 split detection', n => n.dev.CX1.val('', 'vsf split-detect') === 'mgmt', 'vsf split-detect mgmt。兩台的 OOBM 管理埠要接在同一個網路'],
        ['儲存設定', n => !!n.dev.CX1.saved, 'write memory。先用 show vsf 確認角色']
      ],
      sol: { CX1: 'configure terminal\nvsf member 1\nlink 1 1/1/25\nlink 2 1/1/26\nvsf member 2\nlink 1 2/1/25\nlink 2 2/1/26\nvsf member 3\nlink 1 3/1/25\nlink 2 3/1/26\nexit\nvsf secondary-member 2\nvsf split-detect mgmt\nend\nshow vsf\nwrite memory' }
    },
    {
      id: 'tshoot', t: '排錯挑戰：早上九點，網路斷了', lv: 'CCIE', min: 25, os: 'Cisco IOS', lesson: 'design',
      goal: 'PC1 連不到伺服器 SRV。昨晚有人改過設定，裡面藏了 4 個錯誤。只能修正錯誤，不能用靜態路由，也不能改 PC 的設定。',
      devs: {
        SW1: { kind: 'sw', ports: ports(1, 2), init: 'vlan 10\nvlan 20\ninterface g0/1\nswitchport mode access\nswitchport access vlan 10\ninterface g0/2\nswitchport trunk encapsulation dot1q\nswitchport mode trunk\nswitchport trunk allowed vlan 20' },
        R1: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 10.1.10.1 255.255.255.0\ninterface g0/1\nip address 10.0.12.1 255.255.255.252\nno shutdown\nrouter ospf 1\nrouter-id 1.1.1.1\npassive-interface default\nnetwork 10.0.12.0 0.0.0.3 area 0\nnetwork 10.1.10.0 0.0.0.255 area 0' },
        R2: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 10.0.23.1 255.255.255.252\nno shutdown\nip ospf hello-interval 15\ninterface g0/1\nip address 10.0.12.2 255.255.255.252\nno shutdown\nrouter ospf 1\nrouter-id 2.2.2.2\nnetwork 10.0.12.0 0.0.0.3 area 0\nnetwork 10.0.23.0 0.0.0.3 area 0' },
        R3: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 10.0.23.2 255.255.255.252\nno shutdown\ninterface g0/1\nip address 10.1.99.1 255.255.255.0\nno shutdown\nip access-group SRV-OUT out\nrouter ospf 1\nrouter-id 3.3.3.3\nnetwork 10.0.23.0 0.0.0.3 area 0\nnetwork 10.1.99.0 0.0.0.255 area 0\nip access-list extended SRV-OUT\npermit ip 10.1.20.0 0.0.0.255 any\ndeny ip any any' },
        PC1: pc('10.1.10.10/24', '10.1.10.1'), SRV: pc('10.1.99.10/24', '10.1.99.1')
      },
      wires: [`SW1:${G}0/1 PC1`, `SW1:${G}0/2 R1:${G}0/0`, `R1:${G}0/1 R2:${G}0/1`, `R2:${G}0/0 R3:${G}0/0`, `R3:${G}0/1 SRV`],
      pos: { PC1: ['pc', -8, 1.6], SW1: ['switch', -4.8, -1], R1: ['router', -1.2, -1], R2: ['router', 2, 1.6], R3: ['router', 5.2, -1], SRV: ['server', 8, 1.6] },
      tasks: [
        ['PC1 可以 ping 到自己的閘道 10.1.10.1', n => n.ok('PC1', '10.1.10.1'), 'L2 問題：在 SW1 用 show interfaces trunk，看允許了哪些 VLAN'],
        ['R1 與 R2 建立 OSPF 鄰居', n => n.ospfAdj(n.dev.R1).some(a => a.dev === n.dev.R2), 'R1 的 show ip protocols 會列出哪些介面是 passive'],
        ['R2 與 R3 建立 OSPF 鄰居', n => n.ospfAdj(n.dev.R2).some(a => a.dev === n.dev.R3), 'Hello 計時器兩端要一致。用 show running-config interface g0/0 比對'],
        ['PC1 可以 ping 到 SRV（10.1.99.10）', n => n.ok('PC1', '10.1.99.10'), 'ping 的分析會告訴你封包在哪裡被擋。R3：show ip access-lists'],
        ['沒有使用靜態路由，且 R3 的 ACL 仍套用在介面上', n => ['R1', 'R2', 'R3'].every(r => !n.dev[r].lines('').some(l => l.startsWith('ip route'))) && n.dev.R3.has(I(G + '0/1'), 'ip access-group SRV-OUT out') && n.dev.R3.lines('ip access-list extended SRV-OUT').length > 0 && n.ok('PC1', '10.1.99.10'), '在 ACL 加上允許 10.1.10.0/24，而不是拿掉 ACL。新規則要排在 deny 前面，可以先刪除再重建']
      ],
      sol: { SW1: 'enable\nconf t\ninterface g0/2\nswitchport trunk allowed vlan add 10\nend', R1: 'enable\nconf t\nrouter ospf 1\nno passive-interface g0/1\nend', R2: 'enable\nconf t\ninterface g0/0\nno ip ospf hello-interval\nend', R3: 'enable\nconf t\nno ip access-list extended SRV-OUT\nip access-list extended SRV-OUT\npermit ip 10.1.20.0 0.0.0.255 any\npermit ip 10.1.10.0 0.0.0.255 any\ndeny ip any any\nend' }
    },
    {
      id: 'nat', t: 'PAT：全公司共用一個公網 IP', lv: 'CCNA', min: 15, os: 'Cisco IOS', lesson: 'nat',
      goal: '兩個部門都要上網，但電信商不認得私有 IP。用 PAT 讓大家共用 R1 的外部位址。先 ping 一次看失敗的原因，再開始設定。',
      devs: { R1: { kind: 'rt', ports: ports(0, 2), init: 'interface g0/0\nip address 10.1.10.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 203.0.113.2 255.255.255.252\nno shutdown\ninterface g0/2\nip address 10.1.20.1 255.255.255.0\nno shutdown' }, ISP: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 198.51.100.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 203.0.113.1 255.255.255.252\nno shutdown' }, PC1: pc('10.1.10.5/24', '10.1.10.1'), PC2: pc('10.1.20.5/24', '10.1.20.1'), WEB: pc('198.51.100.80/24', '198.51.100.1') },
      wires: [`R1:${G}0/0 PC1`, `R1:${G}0/2 PC2`, `R1:${G}0/1 ISP:${G}0/1`, `ISP:${G}0/0 WEB`],
      pos: { PC1: ['pc', -6.6, -2.4], PC2: ['pc', -6.6, 2.6], R1: ['router', -2, 0], ISP: ['router', 2.6, 0], WEB: ['server', 6.8, 0] },
      tasks: [
        ['R1 加上往電信商的預設路由', n => n.dev.R1.has('', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1'), 'ip route 0.0.0.0 0.0.0.0 203.0.113.1。加完再從 PC1 ping，看分析說卡在哪裡'],
        ['G0/0 與 G0/2 標成 inside，G0/1 標成 outside', n => [['0', 'inside'], ['2', 'inside'], ['1', 'outside']].every(([p, s]) => n.dev.R1.val(I(G + '0/' + p), 'ip nat') === s), 'interface g0/0 → ip nat inside；interface g0/1 → ip nat outside'],
        ['用 ACL 1 只允許 10.1.0.0/16 的來源做轉換', n => { const l = n.dev.R1.lines('').filter(x => x.startsWith('access-list 1 ')); return l.includes('access-list 1 permit 10.1.0.0 0.0.255.255') && !l.some(x => x.endsWith('permit any')); }, 'access-list 1 permit 10.1.0.0 0.0.255.255'],
        ['啟用 PAT：轉換成 G0/1 的位址，讓多台共用', n => n.dev.R1.has('', `ip nat inside source list 1 interface ${G}0/1 overload`), 'ip nat inside source list 1 interface g0/1 overload'],
        ['PC1 與 PC2 都能 ping 到 WEB（198.51.100.80），而且沒有在 ISP 加上私有網段的路由', n => n.ok('PC1', '198.51.100.80') && n.ok('PC2', '198.51.100.80') && !n.dev.ISP.lines('').some(l => l.startsWith('ip route 10.')), '完成後在 R1 看 show ip nat translations']
      ],
      sol: { R1: 'enable\nconf t\nip route 0.0.0.0 0.0.0.0 203.0.113.1\ninterface g0/0\nip nat inside\ninterface g0/2\nip nat inside\ninterface g0/1\nip nat outside\nexit\naccess-list 1 permit 10.1.0.0 0.0.255.255\nip nat inside source list 1 interface g0/1 overload\nend\nshow ip nat translations' }
    },
    {
      id: 'floating', t: '浮動靜態路由：主線斷了自動換線', lv: 'CCNA', min: 14, os: 'Cisco IOS', lesson: 'route',
      goal: '總部與分公司有兩條線。平常走 G0/1 的主線；主線斷掉時，自動改走 G0/2 的備援線。',
      devs: { R1: { kind: 'rt', ports: ports(0, 2), init: 'interface g0/0\nip address 10.1.1.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.0.12.1 255.255.255.252\nno shutdown\ninterface g0/2\nip address 10.0.21.1 255.255.255.252\nno shutdown' }, R2: { kind: 'rt', ports: ports(0, 2), init: 'interface g0/0\nip address 10.2.2.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.0.12.2 255.255.255.252\nno shutdown\ninterface g0/2\nip address 10.0.21.2 255.255.255.252\nno shutdown' }, PC1: pc('10.1.1.10/24', '10.1.1.1'), PC2: pc('10.2.2.10/24', '10.2.2.1') },
      wires: [`R1:${G}0/0 PC1`, `R1:${G}0/1 R2:${G}0/1`, `R1:${G}0/2 R2:${G}0/2`, `R2:${G}0/0 PC2`],
      pos: { PC1: ['pc', -7, 0], R1: ['router', -2.6, 0], R2: ['router', 2.6, 0], PC2: ['pc', 7, 0] },
      tasks: [
        ['兩端都設好走主線的靜態路由', n => n.dev.R1.has('', 'ip route 10.2.2.0 255.255.255.0 10.0.12.2') && n.dev.R2.has('', 'ip route 10.1.1.0 255.255.255.0 10.0.12.1'), 'R1：ip route 10.2.2.0 255.255.255.0 10.0.12.2。R2 也要設回程'],
        ['兩端都加上走備援線的浮動靜態路由，AD 設 200', n => n.dev.R1.has('', 'ip route 10.2.2.0 255.255.255.0 10.0.21.2 200') && n.dev.R2.has('', 'ip route 10.1.1.0 255.255.255.0 10.0.21.1 200'), 'R1：ip route 10.2.2.0 255.255.255.0 10.0.21.2 200。AD 越大越不優先'],
        ['把 R1 的 G0/1 關閉，模擬主線中斷', n => n.dev.R1.shut(G + '0/1'), 'interface g0/1 → shutdown。關閉前先看 show ip route，關閉後再看一次'],
        ['主線中斷時，PC1 仍可 ping 到 PC2（10.2.2.10）', n => n.dev.R1.shut(G + '0/1') && n.ok('PC1', '10.2.2.10'), '兩端都要有備援路由，少一邊就會有去無回']
      ],
      sol: { R1: 'enable\nconf t\nip route 10.2.2.0 255.255.255.0 10.0.12.2\nip route 10.2.2.0 255.255.255.0 10.0.21.2 200\ndo show ip route\ninterface g0/1\nshutdown\nend\nshow ip route', R2: 'enable\nconf t\nip route 10.1.1.0 255.255.255.0 10.0.12.1\nip route 10.1.1.0 255.255.255.0 10.0.21.1 200\nend' }
    },
    {
      id: 'aaa', t: 'TACACS+ 登入與本機備用帳號', lv: 'CCNA', min: 14, os: 'Cisco IOS', lesson: 'mgmt',
      goal: '管理帳號改由 TACACS+ 集中控管。伺服器沒回應時，還能用本機帳號登入。順序很重要：先建帳號，再開 AAA。',
      devs: { SW1: { kind: 'sw', ports: ports(1, 1), init: 'hostname SW-ACCESS\nip domain name lab.example' }, PC1: pc('10.1.1.10/24', '10.1.1.1') },
      wires: [`SW1:${G}0/1 PC1`], pos: { PC1: ['pc', -3.4, 0], SW1: ['switch', 3.4, 0] },
      tasks: [
        ['先建立權限 15 的本機備用帳號', n => n.dev.SW1.lines('').some(l => /^username \S+ privilege 15 secret/.test(l)), 'username rescue privilege 15 secret <練習密碼>'],
        ['啟用 AAA，設定 TACACS+ 伺服器 10.1.99.21 與金鑰', n => { const d = n.dev.SW1, k = [...d.cfg.keys()].find(x => x.startsWith('tacacs server ')); return d.has('', 'aaa new-model') && !!k && d.val(k, 'address ipv4') === '10.1.99.21' && d.val(k, 'key') !== null; }, 'aaa new-model；tacacs server TAC1 → address ipv4 10.1.99.21 → key <練習金鑰>'],
        ['登入先問 TACACS+，沒回應才用本機帳號', n => n.dev.SW1.has('', 'aaa authentication login default group tacacs+ local'), 'aaa authentication login default group tacacs+ local'],
        ['執行權限也依同樣的順序，並記錄登入活動', n => n.dev.SW1.has('', 'aaa authorization exec default group tacacs+ local') && n.dev.SW1.has('', 'aaa accounting exec default start-stop group tacacs+'), 'aaa authorization exec default group tacacs+ local；aaa accounting exec default start-stop group tacacs+'],
        ['只允許 SSHv2，並開啟 SCP 傳檔', n => { const d = n.dev.SW1; return (d.flags.rsa || 0) >= 2048 && d.val('', 'ip ssh version') === '2' && d.has('', 'ip scp server enable') && d.val('line vty 0 4', 'transport input') === 'ssh'; }, 'crypto key generate rsa modulus 2048；ip ssh version 2；ip scp server enable；line vty 0 4 → transport input ssh']
      ],
      sol: { SW1: 'enable\nconf t\nusername rescue privilege 15 secret Lab-Only-1\naaa new-model\ntacacs server TAC1\naddress ipv4 10.1.99.21\nkey Lab-Only-2\nexit\naaa authentication login default group tacacs+ local\naaa authorization exec default group tacacs+ local\naaa accounting exec default start-stop group tacacs+\ncrypto key generate rsa modulus 2048\nip ssh version 2\nip scp server enable\nline vty 0 4\ntransport input ssh\nend\nshow tacacs' }
    },
    {
      id: 'ospfts', t: '排錯挑戰：OSPF 鄰居建不起來', lv: 'CCNP', min: 20, os: 'Cisco IOS', lesson: 'ospf',
      goal: '三台路由器都設了 OSPF，但一個鄰居都沒有。藏了 3 個錯誤：找出來，只改錯的地方，不能用靜態路由。',
      devs: {
        R1: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 10.1.1.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.0.12.1 255.255.255.252\nno shutdown\nrouter ospf 1\nrouter-id 1.1.1.1\npassive-interface g0/0\nnetwork 10.0.12.0 0.0.0.3 area 0\nnetwork 10.1.1.0 0.0.0.255 area 0' },
        R2: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 10.0.12.2 255.255.255.248\nno shutdown\ninterface g0/1\nip address 10.0.23.1 255.255.255.252\nno shutdown\nrouter ospf 1\nrouter-id 2.2.2.2\nnetwork 10.0.12.0 0.0.0.7 area 0\nnetwork 10.0.23.0 0.0.0.3 area 0' },
        R3: { kind: 'rt', ports: ports(0, 1), init: 'interface g0/0\nip address 10.3.3.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.0.23.2 255.255.255.252\nno shutdown\nrouter ospf 1\nrouter-id 3.3.3.3\npassive-interface g0/0\nnetwork 10.0.23.0 0.0.0.3 area 1' },
        PC1: pc('10.1.1.10/24', '10.1.1.1'), PC3: pc('10.3.3.10/24', '10.3.3.1')
      },
      wires: [`R1:${G}0/0 PC1`, `R1:${G}0/1 R2:${G}0/0`, `R2:${G}0/1 R3:${G}0/1`, `R3:${G}0/0 PC3`],
      pos: { PC1: ['pc', -7, 2], R1: ['router', -4, -1], R2: ['router', 0, -1], R3: ['router', 4, -1], PC3: ['pc', 7, 2] },
      tasks: [
        ['R1 與 R2 建立鄰居', n => n.ospfAdj(n.dev.R1).some(a => a.dev === n.dev.R2), '兩端的遮罩必須相同。用 show running-config interface g0/0 比對 R1 與 R2'],
        ['R2 與 R3 建立鄰居', n => n.ospfAdj(n.dev.R2).some(a => a.dev === n.dev.R3), '兩端的 area 必須相同。show ip protocols 會列出每個介面的 area'],
        ['R1 學到 10.3.3.0/24', n => { n.ver = (n.ver || 0) + 1; return n.routes(n.dev.R1).some(r => r.t.startsWith('O') && NL.ip.n2ip(r.net) === '10.3.3.0' && r.len === 24); }, 'R3 有沒有把使用者網段宣告進 OSPF？'],
        ['PC1 可以 ping 到 PC3（10.3.3.10），且沒有使用靜態路由', n => n.ok('PC1', '10.3.3.10') && ['R1', 'R2', 'R3'].every(r => !n.dev[r].lines('').some(l => l.startsWith('ip route'))), '前三項完成後就會通']
      ],
      sol: { R2: 'enable\nconf t\ninterface g0/0\nip address 10.0.12.2 255.255.255.252\nend', R3: 'enable\nconf t\nrouter ospf 1\nno network 10.0.23.0 0.0.0.3 area 1\nnetwork 10.0.23.0 0.0.0.3 area 0\nnetwork 10.3.3.0 0.0.0.255 area 0\nend\nshow ip ospf neighbor' }
    }
  ];
}
