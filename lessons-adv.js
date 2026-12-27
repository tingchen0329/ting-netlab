'use strict';
/* 課程資料：CCIE 與 Aruba */
{
  const F = NL.F, add = l => NL.lessons.push(l);

  /* ================= CCIE ================= */
  add({
    id: 'sda', track: 'ccie', t: 'SD-Access：LISP、VXLAN 與 SGT', min: 15, exam: 'ENCOR 1.3、2.3／CCIE EI 2',
    hook: '你搬家後，電話號碼不變，只要通知「總查號台」新地址。SD-Access 裡，端點 IP 不變，LISP 就是那個查號台。',
    scene: {
      nodes: { a: ['pc', -7.4, 1.6, '員工 A\nSGT 10'], e1: ['switch', -3.6, 1.6, 'Edge 1'], cp: ['brain', 0, -3.4, 'Control Plane\nLISP'], u: ['core', 0, 1.6, 'Underlay\nIS-IS'], e2: ['switch', 3.6, 1.6, 'Edge 2'], b: ['server', 7.4, 1.6, '印表機 B\nSGT 30'], bn: ['router', 3.6, -3.4, 'Border'], n: ['cloud', 7.4, -3.4, '外部網路'] },
      links: 'a-e1 e1-u u-e2 e2-b u-cp u-bn bn-n e1~e2'
    },
    steps: [
      ['Underlay：先鋪好馬路', '底層只負責讓所有 Fabric 節點的 Loopback 互通，通常用 IS-IS，全部 L3 路由，<b>沒有 STP</b>。', { links: { '*arc': 'hide', 'e1-u': 'good', 'u-e2': 'good', 'u-cp': 'good', 'u-bn': 'good' } }],
      ['端點上線：向 LISP 登記', 'A 接上 Edge 1。Edge 1 告訴 Control Plane：「A 在我這裡」（<b>Map-Register</b>）。EID 是端點身分，RLOC 是所在位置。', { hi: ['e1'], tbl: { t: 'LISP 對應資料庫', h: ['EID（端點）', 'RLOC（位置）'], r: [['B', 'Edge 2']] } }, [F('e1>u>cp', 'Map-Register A', 'p', { s: { tbl: { t: 'LISP 對應資料庫', h: ['EID（端點）', 'RLOC（位置）'], r: [['B', 'Edge 2'], ['A', 'Edge 1']] } } })]],
      ['要找 B？先查詢', 'Edge 1 沒聽過 B，送 <b>Map-Request</b> 去問，得到「B 在 Edge 2」，並存進快取。', { hi: ['cp'], tbl: { t: 'LISP 對應資料庫', h: ['EID（端點）', 'RLOC（位置）'], r: [['B', 'Edge 2'], ['A', 'Edge 1']] } }, [F('a>e1', '給 B', 'o'), F('e1>u>cp', 'Map-Request B？', 'p'), F('cp>u>e1', 'Map-Reply Edge 2', 'g')]],
      ['VXLAN 封裝後送出', 'Edge 1 把原始訊框包進 <b>VXLAN</b>，標頭帶著 VNI（屬於哪個虛擬網路）與 <b>SGT</b>（是誰）。底層只看外層 IP。', { links: { '*arc': 'hot' }, tbl: null }, [F('e1>u>e2', 'VXLAN + SGT 10', 'p', { L: ['IP2', 'VXLAN', 'SGT', 'ETH', 'DATA'] })]],
      ['在出口用群組政策判斷', 'Edge 2 查 SGACL：來源群組 10 能不能到目的群組 30？政策跟著<b>身分</b>走，不跟著 IP 走。', { hi: ['e2'], tbl: { t: 'SGACL 矩陣', h: ['來源＼目的', '印表機 30', '財務 40'], r: [['員工 10', '允許', '拒絕'], ['訪客 20', '拒絕', '拒絕']] } }, [F('e2>b', '允許', 'g')]]
    ],
    keys: ['三個平面：控制 = <b>LISP</b>、資料 = <b>VXLAN</b>、政策 = <b>TrustSec SGT</b>。', '角色：Edge（接端點）、Border（接外部）、Control Plane（查號台）、Catalyst Center（管理）、ISE（政策）。', 'Macro 隔離 = VN（VRF）；Micro 隔離 = SGT。', 'VXLAN 用 UDP 4789、VNI 24 bits（約 1,600 萬個），額外負擔約 50 bytes，Underlay MTU 建議 9100。', '每台 Edge 都有相同的 <b>Anycast Gateway</b>，移動時不必換閘道。'],
    cli: { ios: 'show lisp session\nshow lisp site\nshow ip lisp map-cache\nshow cts role-based permissions\nshow access-session interface GigabitEthernet1/0/1 details', cx: '! 對應的 Aruba 架構是 EVPN-VXLAN + 角色（GBP），\n! 請看「CX EVPN-VXLAN」課程。' },
    traps: ['Underlay MTU 沒調大，大封包會默默被丟。', '以為 SGT 和 VLAN 一樣要逐台設定。SGT 由 ISE 指派，隨封包攜帶。'],
  });

  add({
    id: 'sdwan', track: 'ccie', t: 'SD-WAN：聰明選路的廣域網路', min: 14, exam: 'ENCOR 1.2／CCIE EI 2',
    hook: '導航 App 會看即時路況，幫救護車選不塞的路，貨車走便宜的路。SD-WAN 就是企業專線的導航。',
    scene: {
      nodes: { m: ['brain', -4.6, -4, 'Manager\n管理'], v: ['brain', 0, -4, 'Validator\n驗證'], c: ['brain', 4.6, -4, 'Controller\n控制'], b: ['router', -6.4, 2.4, '分公司\nWAN Edge'], mp: ['cloud', 0, 0.8, 'MPLS'], i: ['cloud', 0, 4.4, 'Internet'], h: ['router', 6.4, 2.4, '總公司\nWAN Edge'] },
      links: 'b-mp mp-h b-i i-h b.v b.c h.c'
    },
    steps: [
      ['新設備先找 Validator 報到', '分公司的 WAN Edge 開機後，連到 <b>Validator（舊稱 vBond）</b>驗證憑證，得到 Manager 與 Controller 的位址。', { hi: ['v'] }, [F('b>v', '我是合法設備嗎？', 'o'), F('v>b', '通過，去找他們', 'g')]],
      ['Controller 用 OMP 發路由', '<b>Controller（舊稱 vSmart）</b>像 BGP 的 Route Reflector，用 <b>OMP</b> 發布路由、TLOC 與政策。資料<b>不會</b>經過它。', { hi: ['c'] }, [[F('b>c', 'OMP', 'p'), F('h>c', 'OMP', 'p')], [F('c>b', '路由 + 政策', 'g'), F('c>h', '路由 + 政策', 'g')]]],
      ['Edge 之間建立 IPsec 通道', '每條線路都建通道。<b>TLOC = System IP + Color + 封裝</b>，用來識別一個線路端點。', { links: { 'b-mp': 'good', 'mp-h': 'good', 'b-i': 'good', 'i-h': 'good' } }, [[F('b>mp>h', 'IPsec', 'r'), F('b>i>h', 'IPsec', 'r')]]],
      ['BFD 持續量測品質', '每條通道不斷量測<b>延遲、抖動、丟包</b>。', { hi: ['b'], tbl: { t: 'BFD 量測', h: ['線路', '延遲', '丟包'], r: [['MPLS', '20 ms', '0%'], ['Internet', '35 ms', '0.1%']] } }, [[F('b>mp>h', 'BFD', 'b'), F('b>i>h', 'BFD', 'b')], [F('h>mp>b', '20 ms', 'g'), F('h>i>b', '35 ms', 'g')]]],
      ['MPLS 變差，語音自動改道', 'MPLS 丟包 5%，超過語音的 SLA。<b>Application-Aware Routing</b> 把語音移到 Internet，其他流量不動。', { tbl: { t: 'BFD 量測', h: ['線路', '延遲', '丟包'], r: [['MPLS', '180 ms', '5%'], ['Internet', '35 ms', '0.1%']] }, links: { 'b-mp': 'block', 'mp-h': 'up', 'b-i': 'hot', 'i-h': 'hot' } }, [[F('b>i>h', '語音', 'o'), F('b>mp>h', '備份資料', 'w', { at: 0.6 })]]]
    ],
    keys: ['四個平面：Validator（編排）、Manager（管理）、Controller（控制）、WAN Edge（資料）。', 'OMP 路由三類：OMP routes（前綴）、TLOC routes、Service routes。', '控制連線用 DTLS（預設 UDP 12346）或 TLS；資料通道用 IPsec。', '<b>集中式政策</b>套用在 Controller（影響全網）；<b>在地式政策</b>套用在單台 Edge（ACL、QoS）。', 'VPN 0 是傳輸、VPN 512 是管理，其他是業務 VPN。'],
    cli: { ios: 'show sdwan control connections\nshow sdwan bfd sessions\nshow sdwan omp routes\nshow sdwan omp tlocs\nshow sdwan app-route stats', cx: '! Aruba 對應產品是 EdgeConnect SD-WAN（原 Silver Peak）\n! 與 AOS 10 Gateway 的 SD-Branch。' },
    traps: ['控制連線起不來，先查三件事：時間是否同步、憑證與組織名稱、防火牆是否放行 UDP 12346 起的埠。', '兩端 color 都是 private 類型又隔著 NAT，通道建不起來。'],
  });

  add({
    id: 'mpls', track: 'ccie', t: 'MPLS L3VPN', min: 14, exam: 'CCIE EI 3',
    hook: '機場行李貼上目的地條碼，之後每一站只掃條碼，不用再打開看地址。MPLS 就是用標籤代替逐站查路由表。',
    scene: {
      nodes: { c1: ['router', -8, -2, 'CE1\nA 公司台北'], x1: ['router', -8, 2.6, 'CE2\nB 公司台北'], p1: ['router', -3.6, 0, 'PE1'], p: ['core', 0, 0, 'P'], p2: ['router', 3.6, 0, 'PE2'], c2: ['router', 8, -2, 'CE3\nA 公司高雄'], x2: ['router', 8, 2.6, 'CE4\nB 公司高雄'] },
      links: 'c1-p1 x1-p1 p1-p p-p2 p2-c2 p2-x2'
    },
    steps: [
      ['客戶用 VRF 隔開', 'A、B 兩家公司都用 10.1.1.0/24。PE 上每家有自己的 <b>VRF</b>，互不干擾。', { tags: { p1: 'VRF A / VRF B', p2: 'VRF A / VRF B' } }, [[F('c1>p1', 'VRF A', 'o'), F('x1>p1', 'VRF B', 'b')]]],
      ['RD 讓路由變成唯一', 'PE 在前綴前加上 <b>RD</b>（Route Distinguisher），變成 VPNv4 路由，就算 IP 相同也能區分。', { tbl: { t: 'VPNv4 路由', h: ['RD', '前綴', 'RT'], r: [['65000:1', '10.1.1.0/24', '65000:100'], ['65000:2', '10.1.1.0/24', '65000:200']] } }],
      ['MP-BGP 交換，RT 決定誰匯入', 'PE 之間用 MP-BGP 交換 VPNv4。<b>RT</b>（Route Target）決定要匯入哪個 VRF。', { hi: ['p1', 'p2'] }, [F('p2>p>p1', 'VPNv4 + RT + VPN 標籤', 'p')]],
      ['兩層標籤', '外層標籤（<b>LDP</b>）帶你到 PE2，內層標籤（<b>VPN 標籤</b>）告訴 PE2 屬於哪個客戶。P 路由器只看外層，不必知道客戶路由。', { tbl: null }, [F('c1>p1', 'IP 封包', 'g', { L: ['IP', 'DATA'] }), F('p1>p', '外層 + 內層標籤', 'o', { L: ['MPLS', 'GRE', 'IP', 'DATA'] })]],
      ['PHP：倒數第二站先拆外層', 'PE2 宣告 implicit-null（標籤 3），所以 P 先拿掉外層，PE2 只需查一次內層標籤，就送到正確的客戶。', { hi: ['p'] }, [F('p>p2', '只剩內層標籤', 'p', { L: ['GRE', 'IP', 'DATA'] }), F('p2>c2', 'IP 封包', 'g', { L: ['IP', 'DATA'] })]]
    ],
    keys: ['RD 讓路由<b>唯一</b>；RT 控制路由<b>匯入與匯出</b>。兩者用途不同。', 'MPLS 標頭 32 bits：Label 20、EXP／TC 3、S 1、TTL 8。', 'LDP：探索用 UDP 646，建立連線用 TCP 646。LDP 的 Router ID（loopback）必須可達且是 /32。', 'P 路由器不跑客戶的 BGP（BGP-free core）。', 'PE–CE 可用靜態、OSPF、EIGRP、eBGP。兩端客戶 AS 相同時需要 <code>as-override</code> 或 <code>allowas-in</code>。'],
    cli: { ios: 'vrf definition A\n rd 65000:1\n address-family ipv4\n  route-target export 65000:100\n  route-target import 65000:100\ninterface GigabitEthernet0/0\n vrf forwarding A\n ip address 10.0.1.1 255.255.255.252\ninterface GigabitEthernet0/1\n mpls ip\nrouter bgp 65000\n neighbor 2.2.2.2 remote-as 65000\n neighbor 2.2.2.2 update-source Loopback0\n address-family vpnv4\n  neighbor 2.2.2.2 activate\n  neighbor 2.2.2.2 send-community extended\nshow bgp vpnv4 unicast all\nshow mpls forwarding-table\nping vrf A 10.1.1.1', cx: '! 園區 AOS-CX 以 EVPN-VXLAN 為主，\n! MPLS L3VPN 通常由電信商或路由器負責。' },
    traps: ['PE 的 loopback 不是 /32，OSPF 宣告的遮罩和 LDP 對不上，標籤路徑中斷。', '忘了 <code>send-community extended</code>，RT 沒送出去，對端 VRF 永遠是空的。', '路由都有、卻 ping 不通：檢查核心是否有介面漏開 <code>mpls ip</code>。'],
  });

  add({
    id: 'dmvpn', track: 'ccie', t: 'DMVPN 三個階段', min: 12, exam: 'CCIE EI 3',
    hook: '分店之間本來要透過總店轉達。總店說：「你們直接打電話吧，號碼給你。」這就是 DMVPN 第三階段。',
    scene: {
      nodes: { h: ['router', 0, -3.6, 'Hub\nNHS'], n: ['cloud', 0, 0.4, 'Internet'], s1: ['router', -5.4, 3, 'Spoke 1\n10.1.0.0/24'], s2: ['router', 5.4, 3, 'Spoke 2\n10.2.0.0/24'] },
      links: 'h-n n-s1 n-s2 s1~h s2~h s1~s2'
    },
    steps: [
      ['mGRE + NHRP：Spoke 主動報到', 'Hub 只有一個 <b>mGRE</b> 介面，不用為每個 Spoke 各設一條。Spoke 用 <b>NHRP</b> 登記「我的 Tunnel IP 對應哪個公網 IP」。', { links: { 's1-s2': 'hide' }, hi: ['h'], tbl: { t: 'Hub NHRP 表', h: ['Tunnel IP', '公網 IP'], r: [] } }, [[F('s1~h', 'NHRP 登記', 'p'), F('s2~h', 'NHRP 登記', 'p', { s: { tbl: { t: 'Hub NHRP 表', h: ['Tunnel IP', '公網 IP'], r: [['172.16.0.1', '198.51.100.1'], ['172.16.0.2', '198.51.100.2']] } } })]]],
      ['Phase 1：全部經過 Hub', 'Spoke 用一般點對點 GRE，所有 Spoke 之間的流量都繞 Hub。簡單，但 Hub 會累。', {}, [F('s1~h~s2', '繞 Hub', 'b')]],
      ['Phase 2：Spoke 直連', 'Spoke 也用 mGRE，路由的<b>下一跳保留為對方 Spoke</b>，直接用 NHRP 問位址。缺點：Hub 不能做路由摘要。', { links: { 's1-s2': 'hot' } }, [F('s1~h', 'NHRP 查詢', 'p'), F('h~s1', '198.51.100.2', 'g'), F('s1~s2', '直達', 'o')]],
      ['Phase 3：Hub 主動指路', '第一個封包先走 Hub。Hub 發現可以抄近路，送出 <b>NHRP Redirect</b>。', { links: { 's1-s2': 'hide' }, tags: { h: 'ip nhrp redirect', s1: 'ip nhrp shortcut', s2: 'ip nhrp shortcut' } }, [F('s1~h~s2', '第一個封包', 'b'), F('h~s1', 'Redirect：可以直達', 'r')]],
      ['捷徑安裝完成', 'Spoke 解析對方位址，安裝 <b>NHRP shortcut</b> 路由，之後直連。Hub 可以只發一條摘要或預設路由，規模更大。', { links: { 's1-s2': 'good' } }, [F('s1~s2', '直達', 'o'), F('s2~s1', '直達', 'g')]]
    ],
    keys: ['組成：mGRE + NHRP + 動態路由 + IPsec。', 'Phase 3 指令：Hub 設 <code>ip nhrp redirect</code>，Spoke 設 <code>ip nhrp shortcut</code>。', 'EIGRP 在 Hub 要關閉 split horizon；Phase 2 還要 <code>no next-hop-self</code>。', 'OSPF：Phase 2 用 broadcast（Hub 當 DR，Spoke priority 0）；Phase 1、3 可用 point-to-multipoint。', 'IPsec 用 <b>transport mode</b>，比 tunnel mode 省 20 bytes。'],
    cli: { ios: '! Hub\ninterface Tunnel0\n ip address 172.16.0.254 255.255.255.0\n ip nhrp network-id 1\n ip nhrp map multicast dynamic\n ip nhrp redirect\n tunnel source GigabitEthernet0/0\n tunnel mode gre multipoint\n! Spoke\ninterface Tunnel0\n ip address 172.16.0.1 255.255.255.0\n ip nhrp network-id 1\n ip nhrp nhs 172.16.0.254 nbma 203.0.113.1 multicast\n ip nhrp shortcut\n tunnel source GigabitEthernet0/0\n tunnel mode gre multipoint\nshow dmvpn\nshow ip nhrp', cx: '! AOS-CX 不支援 DMVPN。\n! Aruba 環境可用 SD-Branch 或 EdgeConnect 達成相同目標。' },
    traps: ['Hub 忘了 <code>ip nhrp map multicast dynamic</code>，路由協定的群播送不出去，鄰居起不來。', 'Tunnel key 或 network 設定不一致，NHRP 有登記但不通。'],
  });

  add({
    id: 'redis', track: 'ccie', t: '路由重分發與迴圈防護', min: 13, exam: 'CCIE EI 1',
    hook: '兩個部門互相轉寄郵件，如果沒註記「這封是你們寄來的」，同一封信會永遠轉來轉去。Route Tag 就是那個註記。',
    scene: {
      nodes: { a: ['router', -7, 0, 'R1\n10.5.5.0/24'], b1: ['router', 0, -3.2, 'R2\n重分發點'], b2: ['router', 0, 3.2, 'R3\n重分發點'], c: ['router', 7, 0, 'R4'] },
      links: 'a-b1 a-b2 b1-c b2-c', zones: { e: [-4.4, 0, 8.2, 9.6, 'g', 'EIGRP（AD 90／170）'], o: [4.4, 0, 8.2, 9.6, 'b', 'OSPF（AD 110）'] }
    },
    steps: [
      ['單點重分發：沒問題', 'R2 把 EIGRP 路由帶進 OSPF，讓 R4 知道 10.5.5.0。', { off: ['b2'], links: { 'a-b2': 'down', 'b2-c': 'down' } }, [F('a>b1', '10.5.5.0', 'g'), F('b1>c', 'OSPF E2', 'b')]],
      ['兩點雙向：危險出現', 'R3 從 OSPF 又學到 10.5.5.0（AD 110）。如果這條在 EIGRP 是<b>外部路由（AD 170）</b>，R3 會相信 OSPF 那條繞遠路的。', { off: [], links: { 'a-b2': 'up', 'b2-c': 'up' }, hi: ['b2'], tags: { b2: '110 < 170' } }, [F('a>b1>c>b2', '10.5.5.0 繞了一圈', 'r')]],
      ['路由迴圈', 'R3 再把它重分發回 EIGRP，R1 可能反過來相信 R3。封包開始繞圈直到 TTL 歸零。', { links: { 'a-b1': 'hot', 'b1-c': 'hot', 'b2-c': 'hot', 'a-b2': 'hot' } }, [F('a>b1>c>b2>a>b1', 'TTL −1 −1 −1…', 'r', { drop: true })]],
      ['解法一：Route Tag', 'R2 帶進 OSPF 時貼上 <b>tag 90</b>。R3 重分發回 EIGRP 時，看到 tag 90 就拒絕。', { links: { 'a-b1': 'up', 'b1-c': 'up', 'b2-c': 'up', 'a-b2': 'up' }, tags: { b1: 'set tag 90', b2: 'deny tag 90' } }, [F('a>b1>c>b2', 'tag 90', 'o', { drop: true })]],
      ['解法二：調整 AD', '也可以在 R3 提高 OSPF 外部路由的 AD（例如 <code>distance ospf external 180</code>），讓 EIGRP 外部的 170 勝出，走正確方向。', { tags: { b1: 'E2 AD 180', b2: 'E2 AD 180' }, links: { 'a-b2': 'good', 'a-b1': 'good' } }, [F('b2>a', '直接走 EIGRP', 'g')]]
    ],
    keys: ['重分發到 EIGRP 必須給 metric（seed metric），否則預設無限大、不會出現。', '重分發到 OSPF 預設 metric 20、類型 <b>E2</b>；要計入內部成本請用 E1。', '舊版 IOS 重分發到 OSPF 要加 <code>subnets</code>，否則只帶主類網路。', '雙點雙向一定要有防迴圈設計：Tag 過濾、AD 調整或單向加預設路由。', 'BGP 重分發進 IGP 前務必過濾，不要把整張網際網路路由表倒進去。'],
    cli: { ios: 'route-map EIGRP-TO-OSPF deny 10\n match tag 110\nroute-map EIGRP-TO-OSPF permit 20\n set tag 90\nroute-map OSPF-TO-EIGRP deny 10\n match tag 90\nroute-map OSPF-TO-EIGRP permit 20\n set tag 110\nrouter ospf 1\n redistribute eigrp 100 subnets route-map EIGRP-TO-OSPF\n distance ospf external 180\nrouter eigrp 100\n redistribute ospf 1 metric 1000000 10 255 1 1500 route-map OSPF-TO-EIGRP\nshow ip route 10.5.5.0\nshow route-map', cx: 'route-map BGP-OUT permit seq 10\n    match tag 90\nrouter ospf 1\n    redistribute bgp route-map BGP-OUT\nshow ip ospf lsdb' },
    traps: ['只在一台上設過濾。兩個重分發點都要設，而且雙向都要。', '用 <code>show ip route</code> 看起來正常就收工。請用 traceroute 驗證實際路徑，並模擬斷線。'],
  });

  add({
    id: 'design', track: 'ccie', t: 'CCIE 思維：設計與系統化排錯', min: 12, exam: 'CCIE EI Lab',
    hook: '醫生不會一看到發燒就開刀，而是問診、檢查、縮小範圍。專家和新手的差別，在於<b>有方法</b>，不是背得多。',
    scene: {
      nodes: { u: ['pc', -7.6, 0, '使用者'], ac: ['switch', -4, 0, 'Access'], d1: ['core', 0, -2.8, 'Dist 1'], d2: ['core', 0, 2.8, 'Dist 2'], c: ['router', 4, 0, 'Core'], s: ['server', 7.6, 0, '應用伺服器'] },
      links: 'u-ac ac-d1 ac-d2 d1-d2 d1-c d2-c c-s'
    },
    steps: [
      ['先問需求，再選技術', '設計題會給一疊信件與會議紀錄。先圈出<b>限制</b>：預算、停機時間、既有設備、法規。沒有寫到的需求不要自己加。', { hi: ['u', 's'] }],
      ['找出單點故障', '每次拿掉一個元件，問：「服務還在嗎？」Core 只有一台，它就是單點故障。', { off: ['c'], hi: ['c'] }, [F('u>ac>d1>c', '中斷', 'r', { drop: true })]],
      ['排錯：定義問題範圍', '一個人不通，還是所有人？什麼時候開始？<b>最近改了什麼？</b> 這三個問題能排除一大半可能。', { off: [], hi: ['ac'] }],
      ['對半切：從中間開始測', '從 L3（ping 閘道）開始。通，問題在上層或更遠；不通，往下查 L2、L1。再沿路徑對半切。', { hi: ['d1'], tbl: { t: '對半切紀錄', h: ['測試', '結果', '推論'], r: [['ping 閘道', '通', 'L1–L3 本地正常'], ['ping Core', '不通', '問題在 Dist → Core'], ['OSPF 鄰居', 'EXSTART', '檢查 MTU']] } }, [F('u>ac>d1', '通', 'g'), F('d1>c', '不通', 'r', { drop: true })]],
      ['一次只改一件事，並留後路', '改之前備份設定、想好回退方式。改完驗證<b>原本的問題</b>與<b>沒有弄壞其他東西</b>，最後寫下紀錄。', { tbl: null, links: { 'd1-c': 'good' } }, [F('u>ac>d1>c>s', '恢復正常', 'g'), F('s>c>d2>ac>u', '備援也驗證', 'b')]]
    ],
    keys: ['CCIE EI Lab 共 8 小時。v1.1 分成 Design（3 小時，不可回頭）與 Deploy／Operate／Optimize（5 小時）。', 'Cisco 已宣布新增 1 小時的 AI 模組，Design 縮為 2 小時。各考科上線日期以官網為準。', '時間管理：先拿確定的分數，卡住超過 10 分鐘就標記跳過，最後保留 1 小時驗證。', '三層式（Access、Distribution、Core）適合大型園區；兩層式（Collapsed Core）適合中小型。', '高可用：設備備援（SSO／NSF、堆疊）、線路備援、閘道備援、路由快速收斂（BFD）。'],
    cli: { ios: 'archive\n path flash:backup\n write-memory\nconfigure replace flash:backup-1\nshow archive config differences\nconfigure terminal revert timer 10\nconfigure confirm', cx: 'checkpoint auto 10\nconfigure terminal\ncheckpoint auto confirm\nshow checkpoint\ncheckpoint rollback my-backup' },
    traps: ['一口氣改五個地方，結果好了卻不知道是哪一個。', '題目說「不可使用靜態路由」卻用了。限制條件要先抄在紙上。'],
  });

  /* ================= Aruba ================= */
  add({
    id: 'cx', track: 'aruba', t: 'AOS-CX 入門與 VSX', min: 13, exam: 'HPE6-A85／A01：Switching、Resiliency', lab: 'cxbasic',
    hook: '兩位飛行員都能開飛機，也都看著儀表。VSX 讓兩台核心交換器<b>同時工作</b>，各自有大腦，一台升級另一台照飛。',
    scene: {
      nodes: { c1: ['cx', -3.4, -2.8, 'CX-1\nprimary'], c2: ['cx', 3.4, -2.8, 'CX-2\nsecondary'], a: ['cx', 0, 2.2, 'Access\n接入交換器'], p1: ['pc', -4.6, 4.6, 'PC\n閘道 10.1.10.1'], ap: ['ap', 4.6, 4.6, 'AP'] },
      links: 'c1-c2 c1-a c2-a a-p1 a-ap'
    },
    steps: [
      ['認識 AOS-CX', '介面叫 <code>1/1/1</code>（成員／插槽／埠）。設定存在資料庫裡，每個功能是獨立程序，一個當掉不會拖垮整台。', { hi: ['a'] }],
      ['ISL：兩台核心的心電感應', '<b>ISL</b>（Inter-Switch Link）同步 MAC、ARP 等狀態。另外要有獨立的 <b>keepalive</b> 路徑，用來判斷對方是真的掛了還是 ISL 斷了。', { links: { 'c1-c2': 'hot' } }, [[F('c1>c2', '同步 MAC/ARP', 'p'), F('c2>c1', '同步 MAC/ARP', 'p')]]],
      ['VSX LAG：一個 LAG 跨兩台', '接入交換器以為自己只接了一台設備，兩條線都能用，<b>不需要 STP 封鎖</b>。', { links: { 'c1-c2': 'up', 'c1-a': 'good', 'c2-a': 'good' }, tags: { a: 'LAG 10' } }, [[F('a>c1', '流量 1', 'o'), F('a>c2', '流量 2', 'b')]]],
      ['Active Gateway：兩台都當閘道', '兩台用同一個虛擬 IP 與虛擬 MAC，<b>都能直接路由</b>，不像 VRRP 有一台閒著。', { tags: { c1: '10.1.10.1', c2: '10.1.10.1' }, hi: ['c1', 'c2'] }, [[F('p1>a>c1', '閘道', 'o'), F('ap>a>c2', '閘道', 'b')]]],
      ['一台故障，服務不中斷', 'CX-1 掛掉，LAG 剩下的線與 CX-2 繼續服務。升級韌體時也能一次一台。', { off: ['c1'], links: { 'c1-a': 'down', 'c1-c2': 'down' }, tags: { c2: '10.1.10.1' } }, [F('p1>a>c2', '繼續運作', 'g')]]
    ],
    keys: ['VSX = 兩台獨立控制平面；<b>VSF</b> = 堆疊成一台（單一控制平面，用於 6200／6300 等機種）。', 'ISL 斷、keepalive 仍通時，<b>secondary</b> 會關閉自己的 VSX LAG，避免雙主（split-brain）。', '<code>vsx-sync</code> 把設定從 primary 同步到 secondary。', '介面預設 L2 或 L3 依機種而異；用 <code>no routing</code>／<code>routing</code> 切換。', 'AOS-CX 會自動建立 checkpoint，可快速回復設定。'],
    cli: { cx: 'interface lag 256\n    no shutdown\n    no routing\n    vlan trunk allowed all\n    lacp mode active\nvsx\n    inter-switch-link lag 256\n    role primary\n    keepalive peer 192.168.0.2 source 192.168.0.1 vrf KA\ninterface lag 10 multi-chassis\n    no shutdown\n    no routing\n    vlan trunk allowed 10,20\n    lacp mode active\ninterface vlan 10\n    ip address 10.1.10.2/24\n    active-gateway ip mac 12:00:00:00:01:00\n    active-gateway ip 10.1.10.1\nshow vsx status\nshow lacp interfaces multi-chassis', ios: '! Cisco 對應技術\n! Catalyst 9500：StackWise Virtual（單一控制平面）\n! Nexus：vPC（兩個控制平面，概念最接近 VSX）\nshow stackwise-virtual\nshow vpc' },
    traps: ['VSX 兩台韌體版本或 VLAN 不一致，LAG 會部分不通。', 'Active Gateway 的虛擬 MAC 兩台要相同；不同 VLAN 可以共用同一個虛擬 MAC。', '把 keepalive 走在 ISL 上，兩者一起斷就失去意義。'],
  });

  add({
    id: 'rf', track: 'aruba', t: '無線電波基礎', min: 12, exam: 'HPE6-A85：WLAN 18%',
    hook: '在吵雜的餐廳聊天，重點不是你多大聲，而是你的聲音比背景噪音大多少。這就是 SNR。',
    scene: {
      nodes: { a1: ['ap', -5, 0, 'AP1'], a2: ['ap', 0, 0, 'AP2'], a3: ['ap', 5, 0, 'AP3'], n: ['laptop', -5, 3.4, '近的筆電'], f: ['laptop', 1.6, 3.8, '遠的筆電'] },
      links: 'a1.n a1.f a2.f', zones: { z1: [-5, 0, 4.7, 8, 'b', 'Ch 1'], z2: [0, 0, 4.7, 8, 'g', 'Ch 6'], z3: [5, 0, 4.7, 8, 'o', 'Ch 11'] }
    },
    steps: [
      ['訊號會隨距離衰減', 'RSSI 是接收訊號強度，單位 dBm，都是負數，<b>越接近 0 越強</b>。−50 很好，−67 是語音的基準，−80 幾乎不能用。', { noz: ['z1', 'z2', 'z3'], tags: { n: '−50 dBm', f: '−78 dBm' } }, [[F('a1>n', '強', 'g'), F('a1>f', '弱', 'r')]]],
      ['SNR：訊號減掉噪音', 'SNR = RSSI − 噪音底。−65 − (−92) = 27 dB。一般資料建議 20 dB 以上，語音建議 25 dB 以上。', { tags: { n: 'SNR 42 dB', f: 'SNR 14 dB' }, hi: ['n'] }],
      ['2.4 GHz 只有 3 個不重疊頻道', '<b>1、6、11</b>。相鄰 AP 要用不同頻道，否則互相干擾。', { noz: [], tags: { n: '', f: '' } }],
      ['同頻干擾 CCI：大家排隊講話', '兩台 AP 用同一頻道，Wi-Fi 是<b>半雙工</b>，要先聽再說（CSMA/CA），等於共用一條車道。', { noz: ['z2', 'z3'], tags: { a1: 'Ch 1', a2: 'Ch 1', a3: 'Ch 1' }, hi: ['a1', 'a2'] }, [[F('a1>n', '輪到我', 'g'), F('a2>f', '等一下', 'y', { at: 1.2 })]]],
      ['5 GHz 與 6 GHz：更多車道', '5 GHz 頻道多、可用 40／80 MHz，但穿牆較差；6 GHz（Wi-Fi 6E／7）更乾淨，且<b>強制 WPA3 或 OWE</b>。頻道越寬越快，但噪音增加、可用頻道變少。', { noz: [], tags: { a1: '5 GHz Ch 36', a2: '5 GHz Ch 52', a3: '5 GHz Ch 149' } }, [[F('a1>n', '高速', 'g'), F('a2>f', '高速', 'g')]]]
    ],
    keys: ['+3 dB = 功率 2 倍；+10 dB = 10 倍；−3 dB = 一半。20 dBm = 100 mW。', 'EIRP = 發射功率 − 纜線損耗 + 天線增益（dBi）。', '企業高密度：5 GHz 用 20 或 40 MHz，不要貪心用 80／160。', 'DFS 頻道偵測到雷達必須立刻換頻道，用戶會短暫斷線。', 'Wi-Fi 6 的 OFDMA 讓一次傳輸服務多個用戶，BSS Coloring 改善同頻重用。'],
    cli: { cx: '! AP 指令（AOS 10／8 AP console 或 Central 遠端主控台）\nshow ap bss-table\nshow ap association\nshow ap arm rf-summary\nshow ap debug client-table', ios: '! Cisco Catalyst 9800\nshow ap dot11 5ghz summary\nshow wireless client summary\nshow ap dot11 24ghz channel' },
    traps: ['覆蓋不好就把功率開到最大。手機聽得到 AP，AP 卻聽不到手機，反而更糟。', '只看訊號格數。訊號滿格但頻道使用率 80%，一樣慢。'],
  });

  add({
    id: 'aos10', track: 'aruba', t: 'AOS 10 架構：Central、AP 與 Gateway', min: 12, exam: 'HPE7-A01：Connectivity、WLAN',
    hook: '總部在雲端管人事與政策，門市自己做生意。就算總部電話斷了，門市照樣營業。AOS 10 就是這樣分工。',
    scene: {
      nodes: { c: ['cloud', 0, -4, 'HPE Aruba\nNetworking Central'], g1: ['gw', 4.4, -0.6, 'Gateway 1'], g2: ['gw', 7.6, -0.6, 'Gateway 2'], sw: ['cx', 0.6, 1.4, 'CX 交換器'], a1: ['ap', -4.2, 0, 'AP1'], a2: ['ap', -4.2, 4, 'AP2'], u: ['laptop', -7.6, 2, '使用者'] },
      links: 'c-sw sw-g1 sw-g2 g1-g2 a1-sw a2-sw u.a1 a1~g1'
    },
    steps: [
      ['管理與控制在 Central', 'AP、交換器、Gateway 都向 Central 報到，設定用<b>群組與站台</b>下發。Central 斷線時，既有服務仍繼續運作。', { links: { '*arc': 'hide' }, hi: ['c'] }, [[F('c>sw>a1', '設定', 'p'), F('c>sw>a2', '設定', 'p'), F('c>sw>g1', '設定', 'p')]]],
      ['模式一：Bridged', '流量在 AP 直接落地到交換器的 VLAN，不需要 Gateway。適合中小型站台。', { hi: ['a1'], tags: { a1: 'Bridged' } }, [F('u>a1>sw', '直接進 VLAN', 'o')]],
      ['模式二：Tunneled', 'AP 把流量用 <b>GRE</b> 送到 Gateway，由 Gateway 套用角色與防火牆。適合大型園區，VLAN 不用拉到每台接入交換器。', { hi: ['g1'], links: { '*arc': 'hot' }, tags: { a1: 'Tunneled' } }, [F('u>a1', 'Wi-Fi', 's'), F('a1~g1', 'GRE 通道', 'p')]],
      ['模式三：Mixed', '同一個 SSID 依使用者的 VLAN 或角色決定：員工走通道，印表機走本地。', { tags: { a1: 'Mixed' } }, [[F('a1~g1', '員工', 'p'), F('a1>sw', '印表機', 'b')]]],
      ['Gateway Cluster：互相備援', '使用者會被分配到 cluster 中的一台 Gateway（UDG）並有備援。一台故障時，連線狀態已同步，另一台接手。', { off: ['g1'], links: { '*arc': 'down', 'g1-g2': 'down', 'sw-g1': 'down' }, tags: { g2: '接手' }, hi: ['g2'] }, [F('u>a1>sw>g2', '改到 Gateway 2', 'g')]]
    ],
    keys: ['AOS 8：控制器（MC）與 Mobility Conductor 為核心。<b>AOS 10</b>：Central 管理，AP 自己做控制，Gateway 選用。', 'WLAN 轉送模式：Bridged、Tunneled、Mixed。', '<b>User role</b> 是 Aruba 政策的核心：角色決定 ACL、頻寬與 VLAN。', '有 Gateway 的時機：大量 AP 漫遊、集中防火牆、Dynamic Segmentation、訪客隔離。', '7005、7200 等系列在 AOS 8 是 Mobility Controller，部分 7000／9000 系列可升級成 AOS 10 Gateway，請查相容清單。'],
    cli: { cx: '! CX 交換器連到 Central\naruba-central\n    enable\nshow aruba-central\n! Gateway\nshow lc-cluster group-membership\nshow datapath session table\nshow user-table', ios: '! Cisco 對應：Catalyst 9800 WLC\n! Local mode ＝ 集中轉送（CAPWAP）\n! FlexConnect ＝ 本地轉送\nshow wlan summary' },
    traps: ['Bridged 模式忘了在接 AP 的埠上 trunk 使用者 VLAN，用戶拿不到 IP。', 'AP 與 Gateway 之間的防火牆沒放行 GRE（協定 47）與 IPsec NAT-T（UDP 4500）。'],
  });

  add({
    id: 'dot1x', track: 'aruba', t: '802.1X、ClearPass 與動態分段', min: 14, exam: 'HPE7-A01：Security、AAA',
    hook: '飯店房卡不只開門，還決定你能不能進健身房與貴賓廳。ClearPass 就是發房卡的櫃台，角色就是卡片權限。',
    scene: {
      nodes: { u: ['laptop', -7.4, -2, '員工筆電'], i: ['phone', -7.4, 2.8, 'IoT 攝影機'], sw: ['cx', -2.6, 0, 'CX 交換器'], cp: ['brain', 2, -3.6, 'ClearPass\nRADIUS'], g: ['gw', 3.6, 1.6, 'Gateway\n角色防火牆'], s: ['server', 7.4, 1.6, '公司資源'] },
      links: 'u-sw i-sw sw-cp sw-g g-s sw~g'
    },
    steps: [
      ['三個角色', '<b>Supplicant</b>（筆電）、<b>Authenticator</b>（交換器或 AP）、<b>Authentication Server</b>（ClearPass）。驗證前只能通過 EAP。', { links: { '*arc': 'hide' }, tags: { u: 'Supplicant', sw: 'Authenticator', cp: 'Auth Server' } }, [F('u>sw', 'EAPOL', 'o')]],
      ['EAP-TLS：用憑證驗證', '筆電與 ClearPass <b>互相驗證憑證</b>，沒有密碼可以被釣魚。交換器只是把 EAP 包進 RADIUS 轉送。', { hi: ['cp'] }, [F('u>sw>cp', 'EAP-TLS 憑證', 'o'), F('cp>sw>u', '伺服器憑證', 'b')]],
      ['回傳角色，不只是 VLAN', 'ClearPass 綜合身分、設備類型、時間，回傳 <b>Aruba-User-Role = employee</b>。交換器套用角色的 VLAN 與政策。', { tags: { u: 'role: employee', sw: '', cp: '' } }, [F('cp>sw', 'Accept + role', 'g'), F('u>sw>g>s', '放行', 'g')]],
      ['攝影機不會 802.1X：MAC Auth + Profiling', '不支援 802.1X 的設備用 MAC 驗證。MAC 可以偽造，所以要搭配 <b>設備指紋辨識</b>，並給最小權限。', { hi: ['i'], tags: { i: 'role: camera' } }, [F('i>sw>cp', 'MAC Auth', 'y'), F('cp>sw', 'role: camera', 'g')]],
      ['Dynamic Segmentation：UBT', '<b>User-Based Tunneling</b>：交換器依角色把攝影機流量用 GRE 送到 Gateway，由防火牆檢查。有線和無線用同一套政策。', { links: { '*arc': 'hot' } }, [F('i>sw', '流量', 'y'), F('sw~g', 'UBT 通道', 'p'), F('g>s', '只准到錄影主機', 'g')]]
    ],
    keys: ['EAP-TLS：雙向憑證，最安全。PEAP-MSCHAPv2：密碼為主，弱點較多，用戶端務必驗證伺服器憑證。', 'RADIUS 結果：Access-Accept、Access-Reject、Access-Challenge。', '<b>CoA</b>（Change of Authorization，UDP 3799）讓 ClearPass 在連線中途更改角色。', 'WPA3-Enterprise 192-bit 只能用 EAP-TLS；WPA3-Personal 用 SAE，抵抗離線字典攻擊。', '本地角色（LUR）寫在交換器；<b>下載角色（DUR）</b>由 ClearPass 直接下發。'],
    cli: { cx: 'radius-server host 10.1.99.20 key plaintext <請自訂強式金鑰>\nubt zone MAIN vrf default\n    primary-controller ip 10.1.99.40\n    enable\naaa authentication port-access dot1x authenticator\n    enable\naaa authentication port-access mac-auth\n    enable\nport-access role employee\n    vlan access 10\nport-access role camera\n    gateway-zone zone MAIN gateway-role camera\ninterface 1/1/1\n    aaa authentication port-access dot1x authenticator\n        enable\n    aaa authentication port-access mac-auth\n        enable\nshow port-access clients\nshow ubt state', ios: 'aaa new-model\nradius server ISE\n address ipv4 10.1.99.20 auth-port 1812 acct-port 1813\naaa authentication dot1x default group radius\ndot1x system-auth-control\ninterface GigabitEthernet0/1\n switchport mode access\n authentication port-control auto\n mab\n dot1x pae authenticator\nshow access-session' },
    traps: ['走 UBT 的 VLAN 又開了 DHCPv4 Snooping。官方文件說明兩者互斥，綁定表不會有資料。', '用戶端關掉「驗證伺服器憑證」，等於把密碼交給假 AP。', 'ClearPass 回傳的角色名稱與交換器上的大小寫不同，用戶會落到預設或拒絕角色。', '交換器、ClearPass、AD 時間不同步，憑證驗證就會失敗。'],
  });

  add({
    id: 'roam', track: 'aruba', t: '漫遊、AirMatch 與 ClientMatch', min: 10, exam: 'HPE7-A01：WLAN 17%、Performance 7%',
    hook: '邊走邊講電話，手機要從一台 AP 換到下一台。換得好你沒感覺，換不好就「喂？喂？」。',
    scene: {
      nodes: { a1: ['ap', -5.6, -1, 'AP1'], a2: ['ap', 0, -1, 'AP2'], a3: ['ap', 5.6, -1, 'AP3'], u1: ['phone', -5, 3, '手機'], u2: ['phone', -1.6, 3, '手機'], c: ['cloud', 0, -5, 'Central'] },
      links: 'a1.u1 a1.u2 a2.u2 c-a1 c-a2 c-a3'
    },
    steps: [
      ['漫遊由用戶端決定', '手機自己決定何時換 AP，網路只能<b>協助與建議</b>。', { hide: ['u2'], hi: ['u1'] }, [F('u1>a1', '−55 dBm', 'g')]],
      ['黏著不放 Sticky Client', '手機走遠了還黏著 AP1，訊號 −78，低速率拖慢整個頻道的其他人。', { hide: ['u1'], links: { 'a2-u2': 'hide' }, tags: { u2: '−78 dBm' } }, [F('u2>a1', '好慢…', 'r')]],
      ['802.11k／v：給你建議清單', '<b>11k</b> 提供鄰近 AP 清單，不必掃所有頻道；<b>11v</b> 由 AP 建議「換到 AP2 比較好」。', { hide: ['u1'], links: { 'a2-u2': 'up' } }, [F('a1>u2', '11k 鄰居清單', 'b'), F('a1>u2', '11v 建議 AP2', 'p')]],
      ['802.11r：快速換手', '一般 802.1X 漫遊要重跑完整驗證，可能數百毫秒。<b>11r（FT）</b>先準備好金鑰，通常可降到 50 ms 以內，語音不中斷。', { hide: ['u1'], links: { 'a1-u2': 'hide' }, tags: { u2: '−58 dBm' } }, [F('u2>a2', 'FT 換手', 'o'), F('a2>u2', '完成', 'g')]],
      ['AirMatch 與 ClientMatch', '<b>AirMatch</b>：Central 蒐集全網無線資料，統一規劃頻道、頻寬與功率，預設每天在離峰調整。<b>ClientMatch</b>：即時引導個別用戶到更好的 AP。', { hide: ['u1'], tags: { a1: 'Ch 36', a2: 'Ch 52', a3: 'Ch 149' }, hi: ['c'] }, [[F('a1>c', 'RF 資料', 'b'), F('a2>c', 'RF 資料', 'b'), F('a3>c', 'RF 資料', 'b')], [F('c>a1', '最佳計畫', 'g'), F('c>a2', '最佳計畫', 'g'), F('c>a3', '最佳計畫', 'g')]]]
    ],
    keys: ['11k 給清單、11v 給建議、11r 快速金鑰。', 'OKC（Opportunistic Key Caching）是 11r 之前的做法，仍常見。', 'AirMatch 管 <b>AP</b>（頻道、功率、頻寬）；ClientMatch 管<b>用戶端</b>。', '語音設計：格與格之間重疊約 15–20%，邊緣 −67 dBm，並關閉過低的傳輸速率。', '部分舊設備不支援 11r。啟用前先測試，或另開 SSID。'],
    cli: { cx: '! AP console（指令依 AOS 版本略有不同）\nshow ap association\nshow ap bss-table\nshow ap debug client-table\n! AOS 8 Mobility Conductor\nshow airmatch solution', ios: '! Cisco 對應：RRM（DCA、TPC）與 Optimized Roaming\nshow ap dot11 5ghz channel\nshow wireless client mac-address <MAC> detail' },
    traps: ['功率全開，格子太大，用戶不想換。適度降低功率反而漫遊更好。', '抱怨「漫遊斷線」時，先確認兩台 AP 的用戶 VLAN 是否相同。Bridged 模式跨 VLAN 要重拿 IP。'],
  });

  add({
    id: 'evpn', track: 'aruba', t: 'CX EVPN-VXLAN 園區網路', min: 14, exam: 'HPE7-A01：Routing／ACX',
    hook: '傳統 VXLAN 靠「廣播大喊」找人；EVPN 則是用 BGP 發布一本<b>通訊錄</b>，誰在哪裡一查就知道。',
    scene: {
      nodes: { s1: ['cx', -2.6, -3.4, 'Spine 1\nRR'], s2: ['cx', 2.6, -3.4, 'Spine 2\nRR'], l1: ['cx', -4.6, 1, 'Leaf 1\nVTEP'], l2: ['cx', 4.6, 1, 'Leaf 2\nVTEP'], a: ['pc', -6.6, 4.4, 'A\nVLAN 10'], b: ['server', 6.6, 4.4, 'B\nVLAN 10'] },
      links: 's1-l1 s1-l2 s2-l1 s2-l2 a-l1 b-l2 l1~l2'
    },
    steps: [
      ['Underlay：Spine-Leaf + OSPF', '每台 Leaf 接到每台 Spine，全 L3 路由加 ECMP。只要 Loopback 互通就好。', { links: { '*arc': 'hide', 's1-l1': 'good', 's1-l2': 'good', 's2-l1': 'good', 's2-l2': 'good' } }, [[F('l1>s1>l2', 'ECMP', 'b'), F('l1>s2>l2', 'ECMP', 'g')]]],
      ['控制平面：BGP EVPN', 'Leaf 學到 A 的 MAC／IP，用 <b>EVPN Type 2</b> 路由告訴大家。Spine 當 Route Reflector 轉發。', { hi: ['s1'], tbl: { t: 'EVPN 路由', h: ['類型', '內容', '下一跳'], r: [] } }, [F('a>l1', '第一個訊框', 'o'), F('l1>s1>l2', 'Type 2：A 在 Leaf 1', 'p', { s: { tbl: { t: 'EVPN 路由', h: ['類型', '內容', '下一跳'], r: [['2', 'A 的 MAC/IP', 'Leaf 1']] } } })]],
      ['Type 3：誰要收廣播', '每台 VTEP 用 <b>Type 3</b> 宣告「VNI 10 我有參加」，BUM 流量（廣播、未知單播、群播）就只複製給需要的 VTEP。', { tbl: { t: 'EVPN 路由', h: ['類型', '內容', '下一跳'], r: [['2', 'A 的 MAC/IP', 'Leaf 1'], ['3', 'VNI 10 成員', 'Leaf 1、2']] } }, [[F('l1>s1>l2', 'Type 3', 'p'), F('l2>s2>l1', 'Type 3', 'p')]]],
      ['資料平面：VXLAN', 'A 找 B，Leaf 1 查表知道 B 在 Leaf 2，用 VXLAN 封裝送過去。L2 網段就這樣跨過 L3 網路。', { links: { '*arc': 'hot' }, tbl: null }, [F('a>l1', 'VLAN 10', 'o', { L: ['ETH', 'DATA'] }), F('l1>s2>l2', 'VXLAN VNI 10', 'p', { L: ['IP2', 'UDP', 'VXLAN', 'ETH', 'DATA'] }), F('l2>b', 'VLAN 10', 'o', { L: ['ETH', 'DATA'] })]],
      ['Type 5 與分散式閘道', '跨網段與外部前綴用 <b>Type 5</b>（IP 前綴）。每台 Leaf 都有相同的閘道，就近路由，不必繞回核心。', { hi: ['l1', 'l2'], tags: { l1: '閘道 10.1.10.1', l2: '閘道 10.1.10.1' } }, [F('a>l1>s1>l2>b', '就近路由', 'g')]]
    ],
    keys: ['EVPN 路由：Type 2 = MAC/IP、Type 3 = BUM 複製、<b>Type 5 = IP 前綴</b>。Type 1、4 用於多宿主。', 'L2VNI 對應 VLAN；<b>L3VNI</b> 對應 VRF，用於對稱式 IRB。', 'VXLAN 走 UDP 4789，底層 MTU 至少要多 50 bytes。', 'iBGP 要用 Route Reflector（Spine），並啟用 l2vpn evpn address family 與 <code>send-community extended</code>。', 'Aruba 可在 VXLAN 帶上角色資訊（GBP），做到跨 Fabric 的角色政策。'],
    cli: { cx: 'router bgp 65001\n    bgp router-id 10.255.0.1\n    neighbor 10.255.0.11 remote-as 65001\n    neighbor 10.255.0.11 update-source loopback 0\n    address-family l2vpn evpn\n        neighbor 10.255.0.11 activate\n        neighbor 10.255.0.11 send-community extended\nevpn\n    vlan 10\n        rd auto\n        route-target export auto\n        route-target import auto\ninterface vxlan 1\n    source ip 10.255.0.1\n    no shutdown\n    vni 10010\n        vlan 10\nshow bgp l2vpn evpn\nshow interface vxlan vteps\nshow mac-address-table', ios: '! Catalyst 9000 的 BGP EVPN 指令\nshow bgp l2vpn evpn summary\nshow nve peers\nshow l2vpn evpn mac' },
    traps: ['Loopback 沒有宣告進 OSPF，VTEP 之間不可達，BGP 起來了但 VXLAN 不通。', 'RD／RT 用 auto 時，兩台 Leaf 的 AS 號不同會造成 RT 對不上（eBGP EVPN 要手動設定 RT）。', '一端 VNI 打錯一個數字，兩邊都不會報錯，只會默默不通。'],
  });
}
