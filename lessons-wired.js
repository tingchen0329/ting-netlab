'use strict';
/* 課程資料：IPv6、CCNP 進階有線、Aruba 有線 */
{
  const F = NL.F, add = l => NL.lessons.push(l);

  add({
    id: 'ipv6', track: 'base', t: 'IPv6：位址多到用不完', min: 12, exam: 'ENCOR 3.2／ENARSI 3.4',
    hook: 'IPv4 像舊式車牌，號碼快發完了。IPv6 的號碼多到每粒沙子都能分到，而且新車一上路，就能自己產生車牌。',
    scene: {
      nodes: { a: ['pc', -6.4, -2.2, '電腦 A\nfe80::a'], b: ['laptop', -6.4, 2.8, '未授權設備'], sw: ['switch', -1.4, 0, 'SW1'], r: ['router', 3.4, 0, 'R1\nfe80::1'], n: ['cloud', 7.4, 0, 'IPv6 網路\n2001:db8::/32'] },
      links: 'a-sw b-sw sw-r r-n'
    },
    steps: [
      ['一個介面會有好幾個位址', '每個介面都會自動產生 <b>Link-local（fe80::/10）</b>，只在本地線路有效。要出去還需要 <b>Global Unicast（2000::/3）</b>。內部專用的是 ULA（fc00::/7）。', { hi: ['a'], tags: { a: 'fe80:: 自動產生' } }],
      ['RS 與 RA：問路由器', '電腦開機後送出 <b>Router Solicitation</b>，路由器回 <b>Router Advertisement</b>，告訴它網段前綴與預設閘道。', { hi: ['r'] }, [F('a>sw>r', 'RS：有路由器嗎？', 'o'), F('r>sw>a', 'RA：2001:db8:10::/64', 'g', { s: { tags: { a: '2001:db8:10::a' } } })]],
      ['SLAAC 或 DHCPv6', 'RA 裡的旗標決定做法：<b>A</b> 旗標讓主機自己組位址（SLAAC）；<b>M</b> 旗標表示去問 DHCPv6 要位址；<b>O</b> 旗標表示只問 DNS 等其他資訊。', { tbl: { t: 'RA 旗標', h: ['旗標', '意思'], r: [['A = 1', '用 SLAAC 自己產生'], ['M = 1', '位址由 DHCPv6 配發'], ['O = 1', '其他資訊問 DHCPv6']] } }],
      ['NDP 取代 ARP', '找鄰居用 <b>NS／NA</b>，送往群播位址，不再用廣播。同時會做 <b>DAD</b> 檢查位址有沒有重複。', { tbl: null, hi: ['a', 'r'] }, [F('a>sw>r', 'NS：誰是 fe80::1？', 'o'), F('r>sw>a', 'NA：我的 MAC 是 R1', 'g')]],
      ['假路由器與 RA Guard', '有人送出假的 RA，全網段的預設閘道就會被帶走。在使用者埠啟用 <b>RA Guard</b>，只讓上行埠送 RA。', { hi: ['b'], tags: { b: '假 RA' } }, [F('b>sw', '假 RA', 'r', { drop: true }), F('r>sw>a', '真 RA', 'g')]]
    ],
    keys: ['縮寫規則：每段前面的 0 可省略；連續的全 0 可用 <code>::</code>，但<b>只能用一次</b>。', '區域網路一律用 /64，SLAAC 需要它；點對點連線常用 /127。', 'IPv6 沒有廣播，也不允許路由器代為切割封包，要靠 Path MTU Discovery，所以<b>不能全擋 ICMPv6</b>。', '路由協定：OSPFv3、EIGRP named mode、MP-BGP；鄰居與下一跳常用 link-local。', '轉換技術：Dual-stack 優先；其次是 Tunnel 與 NAT64／DNS64。'],
    cli: { ios: 'ipv6 unicast-routing\ninterface Vlan10\n ipv6 address 2001:DB8:10::1/64\n ipv6 address FE80::1 link-local\n ospfv3 1 ipv6 area 0\nipv6 nd raguard policy HOST\n device-role host\ninterface GigabitEthernet1/0/1\n ipv6 nd raguard attach-policy HOST\nshow ipv6 interface brief\nshow ipv6 neighbors\nshow ipv6 route', cx: 'interface vlan 10\n    ipv6 address link-local fe80::1/64\n    ipv6 address 2001:db8:10::1/64\n    no ipv6 nd suppress-ra\nshow ipv6 interface brief\nshow ipv6 neighbors' },
    traps: ['忘了 <code>ipv6 unicast-routing</code>，介面有位址，但路由器不轉送、也不送 RA。', '防火牆把 ICMPv6 全擋，導致鄰居探索與 PMTUD 失效。', '以為沒部署 IPv6 就沒有風險。作業系統預設就開著 IPv6，假 RA 一樣有效。'],
    src: ['c-fhs', 'x-encor', 'x-enarsi']
  });

  /* ================= CCNP 進階 ================= */
  add({
    id: 'l2sec', track: 'ccnp', t: '接入層防護：Port Security、Snooping、DAI', min: 12, exam: 'ENCOR 5.2／ENARSI 3.4', lab: 'l2sec',
    hook: '大樓的每個插座都是一扇門。你不會讓陌生人隨便插上設備就能冒充管理員，接入層防護就是每扇門的警衛。',
    scene: {
      nodes: { u: ['pc', -6.8, -3, '員工'], h: ['laptop', -6.8, 0.4, '攻擊者'], f: ['router', -6.8, 3.8, '私接分享器'], sw: ['switch', -1, 0.4, '接入交換器'], r: ['core', 3.4, 0.4, '閘道'], d: ['server', 7.2, 0.4, 'DHCP 伺服器'] },
      links: 'u-sw h-sw f-sw sw-r r-d'
    },
    steps: [
      ['MAC 泛洪攻擊', '攻擊者送出大量假 MAC，塞滿 MAC 表。之後的流量都變成未知單播而被泛洪，等於能偷聽別人。', { hi: ['h'] }, [[F('h>sw', '假 MAC 1', 'r'), F('h>sw', '假 MAC 2', 'r', { at: 0.3 }), F('h>sw', '假 MAC 3…', 'r', { at: 0.6 })]]],
      ['Port Security：限制每個埠的 MAC 數', '超過數量就觸發違規：<b>shutdown</b>（預設，關閉埠）、<b>restrict</b>（丟棄並記錄）、<b>protect</b>（只丟棄）。', { tags: { sw: '每埠最多 2 個 MAC' } }, [F('h>sw', '第 3 個 MAC', 'r', { drop: true }), F('u>sw>r', '正常', 'g')]],
      ['DHCP Snooping：只信任真的伺服器', '使用者埠是 <b>untrusted</b>，送出的 Offer、Ack 一律丟棄；上行埠設為 <b>trust</b>。同時建立 IP、MAC、VLAN、埠的綁定表。', { hi: ['f'], tags: { sw: 'Snooping' }, tbl: { t: 'DHCP Snooping 綁定表', h: ['IP', 'MAC', 'VLAN', '埠'], r: [['10.1.10.5', '員工', '10', 'Gi1/0/1']] } }, [F('f>sw', '假 DHCP Offer', 'r', { drop: true }), F('d>r>sw>u', '真 DHCP Ack', 'g')]],
      ['DAI：檢查 ARP 是否說謊', '攻擊者說「閘道的 IP 是我」。<b>Dynamic ARP Inspection</b> 比對綁定表，對不上就丟棄，擋下中間人攻擊。', { hi: ['h'], tags: { sw: 'DAI' } }, [F('h>sw', 'ARP：我是閘道', 'r', { drop: true })]],
      ['IP Source Guard 與 Storm Control', '<b>IP Source Guard</b> 擋掉冒用別人 IP 的封包。<b>Storm Control</b> 限制廣播量，避免一台故障設備拖垮全網。', { tbl: null, hi: ['sw'], tags: { sw: 'IPSG + Storm Control' } }, [F('h>sw', '來源 10.1.10.5？', 'r', { drop: true }), F('u>sw>r', '10.1.10.5', 'g')]]
    ],
    keys: ['順序：DHCP Snooping 是地基，DAI 與 IP Source Guard 都依賴它的綁定表。', '上行埠與接 DHCP 伺服器的埠都要設 trust。', '固定 IP 的設備不在綁定表內，要手動加靜態綁定或 ARP ACL。', 'err-disable 的埠可用 <code>errdisable recovery</code> 自動恢復，但要先找出原因。', 'Private VLAN：同一 VLAN 內的設備互相隔離，只能到 promiscuous 埠。', 'UDLD 偵測光纖單向不通；LLDP／CDP 對外部線路應該關閉。'],
    cli: { ios: 'ip dhcp snooping\nip dhcp snooping vlan 10\nip arp inspection vlan 10\ninterface GigabitEthernet1/0/1\n switchport port-security\n switchport port-security maximum 2\n switchport port-security violation restrict\n ip dhcp snooping limit rate 15\n ip verify source\n storm-control broadcast level 1\ninterface GigabitEthernet1/0/24\n ip dhcp snooping trust\n ip arp inspection trust\nshow ip dhcp snooping binding\nshow port-security interface Gi1/0/1', cx: 'dhcpv4-snooping\nvlan 10\n    dhcpv4-snooping\n    arp inspection\ninterface 1/1/24\n    dhcpv4-snooping trust\n    arp inspection trust\ninterface 1/1/1\n    port-access port-security enable\n    port-access port-security client-limit 2\nshow dhcpv4-snooping binding' },
    traps: ['先開 DAI、後開 Snooping：綁定表是空的，全部使用者的 ARP 都被擋。', 'IP 電話加電腦至少要 2 個 MAC，只允許 1 個會一直違規。', '兩台接入交換器串接都開 Snooping，要留意 Option 82 可能讓 DHCP 封包被丟棄。'],
    src: ['c-fhs', 'a-hard', 'x-encor']
  });

  add({
    id: 'ospf2', track: 'ccnp', t: 'OSPF 進階：多區域、Stub 與 OSPFv3', min: 14, exam: 'ENARSI 1.10', lab: 'ospfma',
    hook: '全國地圖太大，每個人都背一份很累。改成每縣市只背自己的地圖，出了縣市只記得「往哪個交流道」，這就是分區。',
    scene: {
      nodes: { r1: ['router', -7, 0, 'R1\nArea 1 內部'], abr1: ['router', -3, 0, 'ABR1'], r0: ['router', 0.6, -2.4, 'R0\n骨幹'], abr2: ['router', 4, 0, 'ABR2'], r2: ['router', 7.8, 0, 'R2\nArea 2 內部'], ext: ['cloud', 0.6, 3, '外部網路'] },
      links: 'r1-abr1 abr1-r0 r0-abr2 abr2-r2 r0-ext', zones: { a1: [-5.8, 0, 5.2, 5, 'g', 'Area 1'], a0: [0.6, -0.8, 7, 5, 'b', 'Area 0'], a2: [6.8, 0, 5, 5, 'o', 'Area 2'] }
    },
    steps: [
      ['為什麼要分區', '同一個 Area 內任何變動，每台都要重算 SPF。分區後，變動只影響本區。所有 Area 都要接到 <b>Area 0</b>。', { hi: ['r0'] }],
      ['ABR 把細節變成摘要', 'Type 1、2 LSA 不出區。<b>ABR</b> 把它們轉成 <b>Type 3</b>，也可以在這裡做路由摘要。', { hi: ['abr1'] }, [F('r1>abr1', 'Type 1', 'g'), F('abr1>r0>abr2>r2', 'Type 3', 'b')]],
      ['ASBR 引入外部路由', 'R0 把外部路由帶進來，產生 <b>Type 5</b>，傳遍一般區域。ABR 另外用 <b>Type 4</b> 說明怎麼到 ASBR。', { hi: ['r0'], tags: { r0: 'ASBR' } }, [F('ext>r0', '外部路由', 'p'), [F('r0>abr1>r1', 'Type 5', 'p'), F('r0>abr2>r2', 'Type 5', 'p')]]],
      ['Stub 區：我不需要細節', 'Area 1 設為 <b>Totally Stubby</b>，ABR 不送 Type 3、4、5，只給一條預設路由，小型設備負擔更輕。', { tags: { r0: '', abr1: 'no-summary' }, hi: ['r1'] }, [F('r0>abr1', 'Type 5', 'p', { drop: true }), F('abr1>r1', '0.0.0.0/0', 'g')]],
      ['NSSA：Stub 但自己有外部路由', 'Area 2 是 Stub，但也要引入一段外部路由。用 <b>NSSA</b>，在區內以 <b>Type 7</b> 傳遞，ABR 再轉成 Type 5。', { tags: { abr1: '', r2: 'ASBR', abr2: '7 → 5' } }, [F('r2>abr2', 'Type 7', 'o'), F('abr2>r0>abr1', 'Type 5', 'p')]]
    ],
    keys: ['路由優先：Area 內（O）> 跨區（O IA）> 外部 E1／N1 > E2／N2。', 'Stub 擋 Type 4、5；Totally Stubby 再擋 Type 3（只留預設路由）。', 'Area 沒有直接連到 Area 0 時，可暫時用 <b>virtual link</b>，但應視為過渡做法。', 'ABR 摘要用 <code>area X range</code>；ASBR 摘要用 <code>summary-address</code>。', 'OSPFv3 的 LSA 把位址與拓樸分開（Type 8 Link、Type 9 Intra-Area Prefix），鄰居用 link-local。', '認證：OSPFv2 用 key chain（HMAC-SHA）；OSPFv3 用 IPsec 或 authentication trailer。'],
    cli: { ios: 'router ospf 1\n area 1 stub no-summary\n area 1 range 10.1.0.0 255.255.0.0\n area 2 nssa\n summary-address 172.16.0.0 255.255.0.0\nrouter ospfv3 1\n address-family ipv6 unicast\n  area 2 nssa\nshow ip ospf database\nshow ip ospf border-routers\nshow ospfv3 neighbor', cx: 'router ospf 1\n    area 0.0.0.1 stub no-summary\n    area 0.0.0.2 nssa\n    area 0.0.0.1 range 10.1.0.0/16 type inter-area\nshow ip ospf lsdb' },
    traps: ['Stub 或 NSSA 旗標兩端不同，鄰居起不來。同一區每台都要設。', '摘要範圍包含不存在的網段，封包會進到黑洞。IOS 會自動加一條指向 Null0 的路由來防止迴圈。', '兩台 ABR 只有一台做摘要，流量全走沒摘要（更具體）的那台。'],
    src: ['x-enarsi', 'c-encorpdf']
  });

  add({
    id: 'bgp2', track: 'ccnp', t: 'BGP 進階：RR、Community 與過濾', min: 14, exam: 'ENARSI 1.11',
    hook: '公司有 50 個分部，每個都要跟其他 49 個通電話，太累了。設一個總機轉達就好，這就是 Route Reflector。',
    scene: {
      nodes: { rr: ['core', 0, -3, 'RR\nRoute Reflector'], a: ['router', -5.6, 1, 'R1\nclient'], b: ['router', 0, 2.2, 'R2\nclient'], c: ['router', 5.6, 1, 'R3\nclient'], i1: ['cloud', -5.6, 4.6, 'ISP-A'], i2: ['cloud', 5.6, 4.6, 'ISP-B'] },
      links: 'rr-a rr-b rr-c a-i1 c-i2 a-b b-c', zones: { as: [0, -0.4, 15, 8, 'b', 'AS 65001（iBGP）'] }
    },
    steps: [
      ['iBGP 的水平分割', 'iBGP 學到的路由<b>不會再傳給另一個 iBGP 鄰居</b>。所以每台都要互連，n 台需要 n(n−1)/2 條連線。', { hi: ['b'] }, [F('i1>a', '路由', 'g'), F('a>b', 'iBGP', 'b'), F('b>c', '不可再傳', 'r', { drop: true })]],
      ['Route Reflector 打破規則', 'RR 可以把 client 學到的路由<b>反射</b>給其他 client。用 <b>Originator-ID</b> 與 <b>Cluster-List</b> 防迴圈。', { hi: ['rr'] }, [F('a>rr', '路由', 'b'), [F('rr>b', '反射', 'g'), F('rr>c', '反射', 'g')]]],
      ['Community：貼標籤，再依標籤處理', 'R1 給 ISP-A 的路由貼上 <b>65001:100</b>。後面的路由器看標籤決定政策，不必逐條比對前綴。', { tags: { a: 'set 65001:100', c: 'match 65001:100' } }, [F('a>rr', '65001:100', 'p'), F('rr>c', '65001:100', 'p')]],
      ['只宣告自己的網段', '沒過濾時，ISP-A 的路由會被送給 ISP-B，你變成免費的<b>過境 AS</b>。出口用 prefix-list 只放自己的網段。', { hi: ['c'], tags: { a: '', c: 'prefix-list OUT' } }, [F('c>i2', 'ISP-A 的路由', 'r', { drop: true }), F('c>i2', '自己的 /24', 'g')]],
      ['檢查外面說的話', '進來也要過濾：拒絕私有網段、預設路由、自己的網段，並設 <b>maximum-prefix</b>。再用 <b>RPKI</b> 驗證前綴來源是否合法。', { tags: { a: '過濾 + RPKI', c: '過濾 + RPKI' } }, [F('i1>a', '10.0.0.0/8', 'r', { drop: true }), F('i1>a', '合法前綴', 'g')]]
    ],
    keys: ['RR 規則：來自 client 的路由反射給所有人；來自 non-client 的只反射給 client。', '知名 Community：<code>no-export</code>（不出 AS）、<code>no-advertise</code>（不傳給任何人）、<code>local-as</code>。', '送出 community 必須加 <code>send-community</code>。', '過濾工具：prefix-list（前綴）、as-path access-list（路徑）、route-map（組合與改屬性）。', '正規式：<code>^$</code> 是本 AS 起源；<code>_100_</code> 是經過 AS 100。', '改政策後用 <code>clear ip bgp * soft</code>，不要硬重置。', 'MP-BGP 用 address-family 同時承載 IPv4、IPv6、VPNv4、EVPN。'],
    cli: { ios: 'router bgp 65001\n neighbor RR-CLIENT peer-group\n neighbor RR-CLIENT remote-as 65001\n neighbor RR-CLIENT update-source Loopback0\n address-family ipv4\n  neighbor RR-CLIENT route-reflector-client\n  neighbor RR-CLIENT send-community both\n  neighbor 203.0.113.1 prefix-list OUT out\n  neighbor 203.0.113.1 maximum-prefix 1000\nip prefix-list OUT permit 198.51.100.0/24\nshow ip bgp neighbors 203.0.113.1 advertised-routes\nshow ip bgp community 65001:100', cx: 'ip prefix-list OUT seq 10 permit 198.51.100.0/24\nrouter bgp 65001\n    neighbor 10.255.0.1 remote-as 65001\n    neighbor 10.255.0.1 update-source loopback 0\n    address-family ipv4 unicast\n        neighbor 10.255.0.1 activate\n        neighbor 10.255.0.1 route-reflector-client\n        neighbor 203.0.113.1 prefix-list OUT out\nshow bgp ipv4 unicast' },
    traps: ['route-map 最後有隱含拒絕。只想改一條路由的屬性，要在最後加一個空的 <code>permit</code>。', '只放一台 RR，它一掛全 AS 的 iBGP 都斷。至少要兩台。'],
    src: ['x-enarsi', 'c-encorpdf']
  });

  add({
    id: 'ha', track: 'ccnp', t: '堆疊與高可用：StackWise、SVL、SSO', min: 12, exam: 'ENCOR 1.1',
    hook: '兩位醫師共用一份病歷。主治醫師突然離開，另一位馬上接手，病人不用重新掛號。SSO 就是那份同步的病歷。',
    scene: {
      nodes: { a: ['core', -3.2, -2.6, 'C9500-1\nActive'], b: ['core', 3.2, -2.6, 'C9500-2\nStandby'], s: ['switch', 0, 2, '接入交換器'], p: ['pc', -4.6, 4.2, '使用者'] },
      links: 'a-b s-a s-b p-s a~b'
    },
    steps: [
      ['StackWise：接入層堆疊', 'Catalyst 9300 用專用堆疊線把最多 8 台變成一台：<b>一個管理 IP、一份設定</b>。選出 Active 與 Standby。', { links: { '*arc': 'hide' }, hi: ['s'], tags: { s: 'StackWise' } }],
      ['StackWise Virtual：核心兩台變一台', '兩台 9500／9600 用一般高速埠組成 <b>SVL</b>，對外是一台邏輯交換器，共用一個控制平面。', { links: { 'a-b': 'hot' }, tags: { a: 'SVL', b: 'SVL', s: '' } }, [[F('a>b', '狀態同步', 'p'), F('b>a', '狀態同步', 'p')]]],
      ['MEC：跨兩台的 EtherChannel', '接入交換器的兩條線分別接兩台，形成一個 Port-channel。兩條都能用，STP 不需封鎖。', { links: { 'a-b': 'up', 's-a': 'good', 's-b': 'good' } }, [[F('p>s>a', '流量 1', 'o'), F('p>s>b', '流量 2', 'b')]]],
      ['Active 故障：SSO + NSF', 'Standby 已有同步的狀態，立刻接手。<b>NSF／Graceful Restart</b> 讓鄰居在重建期間繼續用原本的路由轉送。', { off: ['a'], links: { 's-a': 'down', 'a-b': 'down' }, tags: { b: 'Active' } }, [F('p>s>b', '不中斷', 'g')]],
      ['SVL 全斷：雙主危機', '兩台都以為對方掛了，都變成 Active，用同樣的 IP 與 MAC，網路大亂。<b>Dual-Active Detection</b>（獨立線路的 Fast Hello 或 ePAgP）偵測後，舊的 Active 會進入 recovery、關閉介面。', { off: [], links: { 'a-b': 'down', '*arc': 'hot', 's-a': 'down', 's-b': 'good' }, tags: { a: 'Recovery', b: 'Active' } }, [F('a~b', 'DAD Fast Hello', 'y'), F('p>s>b', '由新的 Active 轉送', 'g')]]
    ],
    keys: ['DAD 線路<b>不能</b>和 SVL 共用同一個埠。', 'MEC 建議用 LACP 或 PAgP 協商，不要用 <code>on</code>。', 'ISSU 可在兩台之間輪流升級，減少中斷；要先查版本相容性。', 'SSO 同步狀態；NSF 需要路由協定鄰居支援 Graceful Restart。', '與 Aruba 比較：VSF 類似 StackWise；<b>VSX 是兩個控制平面，概念較接近 Nexus vPC</b>。', 'BFD 與 SSO／NSF 目標不同：一個求快速切換，一個求保持不變，不要不加思索全開。'],
    cli: { ios: '! 兩台都要設定\nswitch 1 priority 15\nstackwise-virtual\n domain 10\ninterface range TenGigabitEthernet1/0/1 - 2\n stackwise-virtual link 1\ninterface TenGigabitEthernet1/0/40\n stackwise-virtual dual-active-detection\n! 儲存後重新開機才會生效\nshow stackwise-virtual\nshow stackwise-virtual dual-active-detection\nshow redundancy states\nshow switch', cx: '! Aruba 對應：接入層 VSF、核心層 VSX\nshow vsf\nshow vsx status' },
    traps: ['只有一條 SVL 而且沒有 DAD，線一斷就雙主。', '堆疊加入舊版本韌體的成員，會卡在 version mismatch。'],
    src: ['c-svl', 'c-svlwp', 'x-encor']
  });

  add({
    id: 'pathctl', track: 'ccnp', t: '路徑控制：PBR、VRF-Lite、BFD', min: 12, exam: 'ENARSI 1.6–1.8',
    hook: '一般路由只看「你要去哪」。PBR 還會看「你是誰」：貴賓走快速通道，一般旅客走普通通道。',
    scene: {
      nodes: { a: ['pc', -7, -2.6, '主管\n10.1.10.0/24'], g: ['laptop', -7, 2.8, '訪客\n10.1.20.0/24'], r: ['router', -2.4, 0, 'R1'], m: ['router', 2.6, -2.8, '專線'], i: ['router', 2.6, 2.8, '寬頻'], s: ['server', 7, 0, '雲端服務'] },
      links: 'a-r g-r r-m r-i m-s i-s'
    },
    steps: [
      ['一般路由：大家走同一條', '路由表只有一條最佳路徑，主管和訪客擠在同一條專線。', { links: { 'r-m': 'hot', 'm-s': 'hot' } }, [[F('a>r>m>s', '主管', 'o'), F('g>r>m>s', '訪客', 'b', { at: 0.6 })]]],
      ['PBR：依來源改變下一跳', '用 route-map 比對訪客來源，<code>set ip next-hop</code> 指到寬頻。沒比對到的照原本路由走。', { links: { 'r-i': 'hot', 'i-s': 'hot' }, hi: ['r'] }, [[F('a>r>m>s', '主管走專線', 'o'), F('g>r>i>s', '訪客走寬頻', 'b')]]],
      ['加上 IP SLA 追蹤', '寬頻斷了，PBR 還是會往那裡送。用 <code>verify-availability</code> 搭配 track，不通就跳過這條規則。', { links: { 'r-i': 'down', 'i-s': 'up' }, tags: { r: 'track down' } }, [F('g>r>m>s', '自動改走專線', 'g')]],
      ['VRF-Lite：完全分開', '光改路徑還不夠，訪客跟內部要<b>看不到彼此</b>。各給一個 VRF，各有自己的介面與路由表。', { links: { 'r-i': 'good' }, tags: { r: 'VRF CORP / GUEST' }, tbl: { t: 'R1 的 VRF', h: ['VRF', '介面', '預設路由'], r: [['CORP', 'Vlan10', '專線'], ['GUEST', 'Vlan20', '寬頻']] } }, [[F('a>r>m', 'CORP', 'o'), F('g>r>i', 'GUEST', 'b')]]],
      ['BFD：毫秒級發現故障', '中間隔著電信設備，線路壞了介面卻還是 up。OSPF 要等 40 秒，<b>BFD</b> 每 50–300 毫秒互相確認一次，不到一秒就通知路由協定切換。', { tbl: null, tags: { r: 'BFD' }, links: { 'r-m': 'hot' } }, [[F('r>m', 'BFD', 'y'), F('m>r', 'BFD', 'y')]]]
    ],
    keys: ['PBR 套用在<b>進入</b>介面；路由器自己產生的流量要用 <code>ip local policy</code>。', 'route-map：permit 執行 set；deny 表示「不做 PBR，照路由表走」。', 'VRF-Lite 之間要互通，可用 route leaking（BGP import/export）或外部防火牆。', 'BFD 計時：<code>interval 300 min_rx 300 multiplier 3</code> 約 0.9 秒判定失效。', '防迴圈工具：distribute-list、prefix-list、route tag、調整 AD。'],
    cli: { ios: 'ip access-list standard GUEST\n permit 10.1.20.0 0.0.0.255\nip sla 1\n icmp-echo 203.0.113.1 source-interface GigabitEthernet0/2\n frequency 5\nip sla schedule 1 life forever start-time now\ntrack 1 ip sla 1 reachability\nroute-map PBR permit 10\n match ip address GUEST\n set ip next-hop verify-availability 203.0.113.1 10 track 1\ninterface Vlan20\n ip policy route-map PBR\ninterface GigabitEthernet0/1\n bfd interval 300 min_rx 300 multiplier 3\nrouter ospf 1\n bfd all-interfaces\nshow route-map PBR\nshow bfd neighbors', cx: 'class ip GUEST\n    10 match any 10.1.20.0/24 any\npbr-action-list TO-ISP2\n    10 nexthop 203.0.113.1\npolicy PBR\n    10 class ip GUEST action pbr TO-ISP2\ninterface vlan 20\n    apply policy PBR routed-in\nshow policy' },
    traps: ['PBR 的 ACL 寫太寬，連內部互通的流量也被送去外面。先用 deny 排除內部網段。', 'BFD 計時設太短，CPU 一忙就誤判斷線，路由反而震盪。'],
    src: ['x-enarsi', 'c-encorpdf']
  });

  add({
    id: 'svc', track: 'ccnp', t: '基礎服務：NTP、SNMP、Syslog、PoE', min: 10, exam: 'ENCOR 3.3、4.1／ENARSI 4.0',
    hook: '兩台監視器的時間差了 10 分鐘，案發經過就拼不起來。網路設備也是，時間不準，log 就失去意義。',
    scene: {
      nodes: { t: ['brain', 0, -3.8, 'NTP 時間源\nStratum 1'], c: ['core', 0, 0, '核心\nStratum 2'], a: ['switch', -4.8, 2.6, '接入 1'], b: ['switch', 4.8, 2.6, '接入 2'], n: ['server', 6.6, -2.2, '網管\nSyslog／SNMP'], ap: ['ap', -7.4, 5, 'AP'], ph: ['phone', -3, 5.4, 'IP 電話'] },
      links: 't-c c-a c-b c-n a-ap a-ph'
    },
    steps: [
      ['NTP：全網同一個時間', '<b>Stratum</b> 是離標準時間源的層數，越小越準。核心向外同步，其他設備向核心同步。', { tags: { a: 'Stratum 3', b: 'Stratum 3' } }, [F('t>c', '10:00:00', 'y'), [F('c>a', '10:00:00', 'y'), F('c>b', '10:00:00', 'y')]]],
      ['NTP 認證與 PTP', '假的時間會讓憑證失效、log 混亂，所以要設<b>認證</b>。需要微秒級精度（影音、工控）則用 <b>PTP（IEEE 1588）</b>。', { hi: ['c'] }, [F('t>c', '帶認證的時間', 'g')]],
      ['Syslog 與 SNMP', 'Syslog 是設備<b>主動說</b>發生什麼事。SNMP 是網管<b>定時去問</b>；Trap／Inform 則是設備主動通知。請用 <b>SNMPv3 authPriv</b>。', { hi: ['n'], tags: { a: '', b: '' } }, [F('a>c>n', 'Syslog 介面 down', 'r'), F('n>c>b', 'SNMP GET', 'b'), F('b>c>n', '回應', 'g')]],
      ['PoE：用網路線供電', 'af 15.4 W（Type 1）、at 30 W（Type 2）、bt 60 W 與 90 W（Type 3、4）。LLDP 讓設備講清楚需要多少電。', { tags: { ap: 'at 30 W', ph: 'af 15.4 W' }, tbl: { t: 'PoE 供電端功率', h: ['標準', '功率'], r: [['802.3af', '15.4 W'], ['802.3at', '30 W'], ['802.3bt Type 3', '60 W'], ['802.3bt Type 4', '90 W']] } }, [[F('a>ap', '電力', 'y'), F('a>ph', '電力', 'y')]]],
      ['電力預算用完會怎樣', '交換器總供電有上限。超過時，<b>低優先權</b>的埠會先斷電。把 AP 與電話設為高優先權，並預留 20% 以上。', { hi: ['a'], tags: { a: '740 W 預算', ap: 'critical' } }]
    ],
    keys: ['NTP 用 UDP 123；SNMP 用 UDP 161、Trap 用 162；Syslog 預設 UDP 514（也有 TCP、TLS）。', 'log 加上 <code>service timestamps log datetime msec localtime show-timezone</code>。', 'Wi-Fi 6E／7 的 AP 常需要 at 或 bt。電力不足時會<b>關閉部分無線電</b>或降低效能。', 'DHCP 伺服器也能設在 IOS：先排除位址，再建 pool。', '線路超過 100 公尺或線材太細，PoE 壓降會讓設備不停重開。'],
    cli: { ios: 'ntp authenticate\nntp authentication-key 1 hmac-sha2-256 <請自訂金鑰>\nntp trusted-key 1\nntp server 10.1.99.5 key 1\nsnmp-server group NMS v3 priv\nsnmp-server user nms NMS v3 auth sha <密碼> priv aes 256 <密碼>\nlogging host 10.1.99.30\ninterface GigabitEthernet1/0/10\n power inline auto max 30000\n power inline port priority high\nshow ntp associations\nshow power inline', cx: 'ntp server 10.1.99.5 iburst\nntp enable\nsnmpv3 user nms auth sha auth-pass plaintext <密碼> priv aes priv-pass plaintext <密碼>\nlogging 10.1.99.30\ninterface 1/1/10\n    power-over-ethernet priority critical\nshow ntp associations\nshow power-over-ethernet' },
    traps: ['SNMP community 還是 public／private。這是最常見的稽核缺失之一。', '新 AP 接上去能開機但很慢，查一下是不是 PoE 只給到 15.4 W。'],
    src: ['x-encor', 'a-hard', 'x-enarsi']
  });

  /* ================= Aruba 有線 ================= */
  add({
    id: 'vsf', track: 'asw', t: 'VSF 堆疊：多台接入變一台', min: 11, exam: 'HPE6-A85／A01：Resiliency',
    hook: '一層樓有 5 台交換器，要記 5 個 IP、改 5 次設定。把它們手牽手圍成一圈，就變成一台大交換器。',
    scene: {
      nodes: { m1: ['cx', -3.6, -2.6, '成員 1\nConductor'], m2: ['cx', 3.6, -2.6, '成員 2\nStandby'], m3: ['cx', 3.6, 2.4, '成員 3\nMember'], m4: ['cx', -3.6, 2.4, '成員 4\nMember'], p: ['pc', -7.6, 2.4, 'PC'], n: ['cloud', 7.8, -2.6, '核心'] },
      links: 'm1-m2 m2-m3 m3-m4 m4-m1 m4-p m2-n m1~m2'
    },
    steps: [
      ['三種角色', '<b>Conductor</b> 負責控制與管理；<b>Standby</b> 同步狀態、隨時接手；其他是 <b>Member</b>，只負責轉送。成員 1 固定是首選 Conductor。', { links: { '*arc': 'hide' }, hi: ['m1', 'm2'] }],
      ['用環狀連接', '環狀讓任一條 VSF 線斷掉都不會分裂。鏈狀中間一斷，後面就孤立了。', { links: { 'm1-m2': 'good', 'm2-m3': 'good', 'm3-m4': 'good', 'm4-m1': 'good' } }, [F('p>m4>m1>m2>n', '走上方', 'o')]],
      ['斷一條線：反方向繞過去', '成員 4 到成員 1 斷線，流量改走成員 3，不需要 STP。', { links: { 'm4-m1': 'down' } }, [F('p>m4>m3>m2>n', '反方向', 'g')]],
      ['Conductor 故障：Standby 接手', '成員 2 變成 Conductor，管理 IP 不變。上行鏈路記得分散在不同成員上。', { off: ['m1'], links: { 'm4-m1': 'down', 'm1-m2': 'down' }, tags: { m2: 'Conductor' } }, [F('p>m4>m3>m2>n', '繼續服務', 'g')]],
      ['堆疊分裂與 Split Detection', '環斷成兩半時，可能出現兩個 Conductor。把成員 1、2 的<b>管理埠（OOBM）</b>接在同一個 L2 網路，啟用 <code>vsf split-detect mgmt</code>，沒有主要成員的那一半會關閉前面板的埠。', { off: [], links: { 'm1-m2': 'down', 'm3-m4': 'down', 'm4-m1': 'good', 'm2-m3': 'good', '*arc': 'hot' }, tags: { m2: '分裂片段' } }, [F('m1~m2', '管理埠偵測', 'y')]]
    ],
    keys: ['VSF 用於 6200、6300 等接入機種，最多 8～10 台依機種而定，請查該版本文件。', '官方建議：環狀拓樸、指定 secondary member、啟用 split detection。', '介面名稱第一碼是成員編號：<code>3/1/12</code> 是成員 3 的第 12 埠。', '可用 <code>vsf start-auto-stacking</code> 自動堆疊，但交換器必須是出廠設定。', 'VSF 是單一控制平面；VSX 是兩個。接入用 VSF，核心用 VSX。', 'VSF 連結使用一般高速埠，所有連結的速率要相同。'],
    cli: { cx: '! 成員 1\nvsf member 1\n    link 1 1/1/25\n    link 2 1/1/26\nvsf secondary-member 2\nvsf split-detect mgmt\n! 其他成員：先設定連結，再重新編號（會重新開機並清除設定）\nvsf renumber-to 2\nshow vsf\nshow vsf detail\nshow vsf link', ios: '! Cisco 對應：StackWise\nshow switch\nswitch 1 priority 15' },
    traps: ['沒有指定 secondary，Conductor 故障時沒有 Standby 可以接手，整個堆疊會重新開機。', '<code>renumber-to</code> 會重開機並清掉設定，別在上線的設備上執行。', '兩條上行都接在成員 1，它一掛整個堆疊都斷。'],
    src: ['a-vsf', 'a-vsfbp']
  });

  add({
    id: 'aossw', track: 'asw', t: 'AOS-Switch 與 AOS-CX 對照', min: 11, exam: '實務：2530／2930／3810 維運', lab: 'cxbasic',
    hook: '同一家公司的兩代車，方向盤位置一樣，但排檔方式不同。很多客戶現場還有舊款，兩種都要會開。',
    scene: {
      nodes: { o: ['switch', -4.4, 0, '2930F\nArubaOS-Switch'], n: ['cx', 1.4, 0, '6200\nAOS-CX'], p: ['pc', -7.6, 3, 'PC'], ph: ['phone', -4.4, 4, 'IP 電話'], a: ['ap', 1.4, 4, 'AP'], r: ['cloud', 6, 0, '核心'] },
      links: 'o-n n-r p-o ph-o a-n'
    },
    steps: [
      ['思考方式不同', '舊款（ProVision）是<b>站在 VLAN 裡，把埠加進來</b>；CX 是<b>站在埠上，指定 VLAN</b>，跟 Cisco 一樣。', { hi: ['o', 'n'], tbl: { t: '設定的出發點', h: ['系統', '在哪裡設定'], r: [['ArubaOS-Switch', 'vlan 10 → untagged 1'], ['AOS-CX', 'interface 1/1/1 → vlan access 10']] } }],
      ['Untagged 與 Tagged', '舊款的 <b>untagged</b> 等於 access 或 native；<b>tagged</b> 等於 trunk 上帶標籤的 VLAN。一個埠只能 untagged 在一個 VLAN。', { tags: { o: 'untagged 10' } }, [F('p>o', 'untagged', 'o', { L: ['ETH', 'DATA'] }), F('o>n', 'tagged 10', 'o', { L: ['ETH', 'TAG', 'DATA'] })]],
      ['電話加電腦', '電話串接電腦：資料 VLAN 用 untagged，語音 VLAN 用 tagged。舊款在 VLAN 下加 <code>voice</code>，並用 LLDP-MED 告訴電話。', { tags: { o: 'untagged 10 / tagged 20' } }, [[F('ph>o', '語音 tagged 20', 'p', { L: ['ETH', 'TAG', 'DATA'] }), F('p>o', '資料 untagged', 'o', { L: ['ETH', 'DATA'] })]]],
      ['Trunk 這個字會害死人', '在 ArubaOS-Switch，<b>trunk 是指鏈路聚合</b>（Cisco 叫 EtherChannel），不是載多個 VLAN！建立後介面叫 <code>Trk1</code>。', { links: { 'o-n': 'good' }, tags: { o: 'Trk1', n: 'lag 1' }, tbl: { t: '同一個字，不同意思', h: ['廠牌', 'trunk 是'], r: [['Cisco／AOS-CX', '載多個 VLAN 的埠'], ['ArubaOS-Switch', '鏈路聚合']] } }, [[F('o>n', '線 1', 'g'), F('o>n', '線 2', 'g', { at: 0.4 })]]],
      ['互通檢查清單', '兩代互接時確認四件事：native／untagged VLAN 一致、LACP 模式、STP 模式（舊款預設可能<b>沒開 STP</b>）、速率雙工。', { tbl: null, hi: ['o', 'n'] }, [F('p>o>n>r', '互通', 'g')]]
    ],
    keys: ['舊款機種：2530、2540、2930F／M、3810、5400R。新專案應選 AOS-CX。', '舊款存檔 <code>write memory</code>；CX 同樣可用，或 <code>copy running-config startup-config</code>。', '舊款堆疊：2930F 用 VSF、2930M 與 3810 用背板堆疊（BPS）。', 'Comware（FlexFabric、5130 等）是另一套系統，指令是 <code>display</code>、<code>undo</code>，不要混淆。', '韌體有 primary／secondary 兩個分割區。升級到非使用中的那個，再指定開機。'],
    cli: { ios: '! 用 Cisco 說法對照\ninterface GigabitEthernet1/0/1\n switchport access vlan 10\n switchport voice vlan 20\ninterface range GigabitEthernet1/0/23 - 24\n channel-group 1 mode active', cx: 'vlan 10\nvlan 20\n    voice\ninterface 1/1/1\n    no routing\n    vlan trunk native 10\n    vlan trunk allowed 10,20\ninterface lag 1\n    no routing\n    vlan trunk allowed 10,20\n    lacp mode active', old: '; ArubaOS-Switch（2530／2930／3810）\nvlan 10\n   name "DATA"\n   untagged 1-20\n   tagged Trk1\n   exit\nvlan 20\n   voice\n   tagged 1-20,Trk1\n   exit\ntrunk 23-24 trk1 lacp\nspanning-tree\nshow vlans\nshow trunks\nshow interfaces brief\ncopy tftp flash 10.1.99.50 image.swi secondary\nboot system flash secondary' },
    traps: ['把埠從 VLAN 1 移走卻沒加到新 VLAN，埠會變成孤兒。', '在舊款上看到「trunk」以為是 802.1Q，結果把兩條線聚合起來。', '更換設備時逐行翻譯設定。應該先整理成 VLAN 對照表再重寫。'],
    src: ['a-cxsec', 'a-hard']
  });

  add({
    id: 'cxsec', track: 'asw', t: 'AOS-CX 接入安全與加固', min: 11, exam: 'HPE7-A01：Security', lab: 'cxsec',
    hook: '新房子不會只裝大門鎖。窗戶、後門、對講機都要檢查一遍。交換器上線前也要走一次加固清單。',
    scene: {
      nodes: { u: ['pc', -6.6, -2.8, '員工'], h: ['laptop', -6.6, 0.8, '私接設備'], l: ['switch', -6.6, 4.2, '接錯的小交換器'], sw: ['cx', -0.8, 0.8, 'CX 6300'], c: ['cx', 4.2, 0.8, '核心'], m: ['server', 7.8, -2.6, '管理網路'] },
      links: 'u-sw h-sw l-sw sw-c c-m'
    },
    steps: [
      ['DHCPv4 Snooping', '全域開一次、每個 VLAN 再開一次，上行埠設 trust。', { hi: ['sw'], tags: { sw: 'dhcpv4-snooping' } }, [F('h>sw', '假 DHCP Offer', 'r', { drop: true }), F('c>sw>u', '真的回應', 'g')]],
      ['Dynamic ARP Inspection', '在 <b>VLAN</b> 下開啟 <code>arp inspection</code>。所有介面預設都是 untrusted，上行要設 trust。', { tags: { sw: 'arp inspection' } }, [F('h>sw', '假 ARP', 'r', { drop: true })]],
      ['Port Security 與 Loop Protect', '限制每埠的用戶端數量；<b>Loop Protect</b> 送出探測封包，偵測下游的小交換器是否接成迴圈，發現就關閉該埠。', { hi: ['l'], tags: { sw: 'loop-protect' } }, [F('sw>l', '探測封包', 'y'), F('l>sw', '收到自己的封包', 'r', { drop: true })]],
      ['管理平面加固', '管理流量走獨立的 <b>mgmt VRF</b>，只開 SSH 與 HTTPS，用 TACACS+ 或 RADIUS 登入，並限制來源。', { hi: ['m'], tags: { sw: 'mgmt VRF' } }, [F('m>c>sw', 'SSH', 'g'), F('h>sw', 'SSH 嘗試', 'r', { drop: true })]],
      ['UBT 與 Snooping 不能同時用', '官方文件指出：<b>UBT 與 DHCPv4／v6 Snooping 互斥</b>。走通道的 VLAN 不要開 Snooping，防護改由 Gateway 執行。', { hi: ['sw'], tags: { sw: 'UBT 或 Snooping 二選一' } }]
    ],
    keys: ['Snooping 全域與 VLAN 兩處都要啟用。', 'DAI 使用 Snooping 綁定表與靜態 IP 綁定來判斷。', '兩台接入交換器串接都開 Snooping 時，Option 82 預設政策可能讓 DHCP 封包被丟棄。', '官方提供 AOS-CX <b>Hardening Guide</b>，上線前逐項檢查。', '關閉沒用到的埠，放進隔離 VLAN；設定登入橫幅與閒置登出。', 'RadSec（RADIUS over TLS）可保護 RADIUS 流量。'],
    cli: { cx: 'dhcpv4-snooping\nvlan 10\n    dhcpv4-snooping\n    arp inspection\ninterface 1/1/24\n    dhcpv4-snooping trust\n    arp inspection trust\ninterface 1/1/1\n    loop-protect\n    port-access port-security enable\n    port-access port-security client-limit 2\nssh server vrf mgmt\nno ssh server vrf default\nhttps-server vrf mgmt\nshow dhcpv4-snooping binding\nshow loop-protect', ios: '! Cisco 對應指令\nip dhcp snooping vlan 10\nip arp inspection vlan 10\nswitchport port-security maximum 2' },
    traps: ['只開了全域 Snooping、忘了在 VLAN 開，完全沒有效果。', '先關掉 default VRF 的 SSH，才發現管理線沒接，把自己鎖在外面。'],
    src: ['a-hard', 'a-ubt', 'a-cxsec']
  });

  add({
    id: 'cxops', track: 'asw', t: 'AOS-CX 維運：Checkpoint、NAE、REST、Central', min: 11, exam: 'HPE7-A01：Managing',
    hook: '打電動前先存檔，輸了可以重來。CX 每次改設定都能自動存檔，還有小助手 24 小時幫你盯著看。',
    scene: {
      nodes: { c: ['cloud', 0, -4, 'HPE Aruba\nNetworking Central'], sw: ['cx', 0, 0.4, 'CX 交換器'], me: ['laptop', -6, 0.4, '你'], n: ['brain', 5.6, 0.4, 'NAE 代理程式\n在交換器內'], s: ['server', 0, 4.6, '舊韌體／新韌體'] },
      links: 'c-sw me-sw sw-n sw-s'
    },
    steps: [
      ['Checkpoint：設定的存檔點', 'CX 會自動建立存檔點。先看差異再回復：<code>checkpoint diff</code> → <code>checkpoint rollback</code>。', { hi: ['sw'], tags: { sw: 'checkpoint 1' } }, [F('me>sw', '改設定', 'o'), F('me>sw', 'rollback', 'g')]],
      ['自動回復：遠端改設定的保險', '<code>checkpoint auto 10</code>：10 分鐘內沒有確認，就自動回到原設定。改錯把自己鎖在外面也不怕。', { tags: { sw: 'auto 10 分鐘' } }, [F('me>sw', '改到斷線', 'r', { drop: true }), F('sw>me', '10 分鐘後自動復原', 'g')]],
      ['NAE：住在交換器裡的分析師', '<b>Network Analytics Engine</b> 監看資料庫中的指標，例如 CPU 或介面錯誤。異常時自動執行指令並保存證據。', { hi: ['n'], tags: { sw: '' } }, [F('sw>n', 'CPU 95%', 'r'), F('n>sw', '收集診斷資訊', 'g')]],
      ['REST API：每個功能都有', 'CX 的設定存在資料庫，CLI 與 REST 操作的是同一份。可用 Python、Ansible（官方有 AOS-CX collection）管理。', { hi: ['me'] }, [F('me>sw', 'GET /rest/…/system', 'o'), F('sw>me', 'JSON', 'g')]],
      ['Central 與零接觸部署', '新交換器插上網路，經由 HPE GreenLake 指派到 Central，自動套用群組設定與韌體。現場人員只要接線。', { hi: ['c'] }, [F('sw>c', '我是新設備', 'o'), F('c>sw', '設定 + 韌體', 'g')]]
    ],
    keys: ['升級：映像放到非使用中的分割區（primary／secondary），再 <code>boot system secondary</code>。', 'VSX 升級用 <code>vsx update-software</code>，由系統安排兩台先後重開機。', 'NAE agent 由 Python 腳本產生，可從官方 GitHub 或 Central 取得。', 'REST 預設建議走 mgmt VRF 並設為唯讀，需要時才開讀寫。', '常用診斷：<code>show tech</code>、<code>show events</code>、<code>diag cable-diagnostic</code>。'],
    cli: { cx: 'checkpoint auto 10\nconfigure terminal\n! …修改設定…\nend\ncheckpoint auto confirm\nshow checkpoint\ncheckpoint diff running-config startup-config\ncopy sftp://admin@10.1.99.50/image.swi secondary vrf mgmt\nboot system secondary\nhttps-server vrf mgmt\nhttps-server rest access-mode read-only\nshow nae-agent\nshow events -r', ios: '! Cisco 對應\nconfigure terminal revert timer 10\nconfigure confirm\narchive\ninstall add file flash:image.bin activate commit' },
    traps: ['改完忘了 <code>checkpoint auto confirm</code>，時間到設定全部退回。', 'Central 納管後又在 CLI 手動改設定，兩邊不同步，可能被覆寫。'],
    src: ['a-hard', 'a-vsx', 'a-vsg']
  });
}
