'use strict';
/* 課程資料：基礎與 CCNP。步驟格式 [標題, 說明, 場景狀態, 封包動畫] */
window.NL = window.NL || {};
NL.lessons = [];
NL.F = (p, n, c, o) => ({ p, n, c, ...o });
{
  const F = NL.F, add = l => NL.lessons.push(l);

  /* ================= 基礎 ================= */
  add({
    id: 'osi', track: 'base', t: '封包的旅程：分層與封裝', min: 10,
    hook: '寄包裹時，你把信放進信封、信封放進紙箱，再貼上貨運單。網路送資料也是一層一層包起來，到了對方再一層一層拆開。',
    scene: {
      nodes: { pc: ['pc', -7, 0, '你的電腦\n10.1.10.5'], sw: ['switch', -2.4, 0, '交換器\n只看 L2'], r: ['router', 2.4, 0, '路由器\n看到 L3'], srv: ['server', 7, 0, '網站伺服器\n203.0.113.80'] },
      links: 'pc-sw sw-r r-srv'
    },
    steps: [
      ['資料從應用程式出發', '你按下 Enter，瀏覽器產生一段 HTTP 資料。這時它只是「資料」，還不知道要怎麼送出去。', { hi: ['pc'] }, [F('pc>pc', '資料', 'w', { L: ['DATA'] })]],
      ['第 4 層：加上 TCP 標頭', 'TCP 標頭寫著來源與目的<b>連接埠</b>（例如 443），讓對方知道要交給哪個程式，並負責編號、確認與重傳。這一包叫<b>區段 Segment</b>。', { hi: ['pc'] }, [F('pc>pc', '區段 Segment', 'y', { L: ['TCP', 'DATA'] })]],
      ['第 3 層：加上 IP 標頭', 'IP 標頭寫著來源與目的 <b>IP 位址</b>，就像包裹的寄件與收件地址，全程不變（除非經過 NAT）。這一包叫<b>封包 Packet</b>。', { hi: ['pc'] }, [F('pc>pc', '封包 Packet', 'g', { L: ['IP', 'TCP', 'DATA'] })]],
      ['第 2 層：加上乙太網路標頭', 'MAC 位址只管「這一段路」要交給誰。電腦把目的 MAC 填成<b>預設閘道</b>，因為伺服器不在同一個網段。這一包叫<b>訊框 Frame</b>。', { hi: ['pc', 'sw'] }, [F('pc>sw>r', '訊框：目的 MAC＝路由器', 'b', { L: ['ETH', 'IP', 'TCP', 'DATA'] })]],
      ['路由器拆掉舊信封，換上新信封', '路由器拆掉 L2 標頭，看 IP 決定下一站，把 TTL 減 1，再包上<b>新的 MAC 標頭</b>。記住：<b>每一跳 MAC 都換，IP 不換</b>。', { hi: ['r'] }, [F('pc>sw>r', '舊的 L2 標頭', 'b', { L: ['ETH', 'IP', 'TCP', 'DATA'] }), F('r>srv', '新的 L2 標頭', 'o', { L: ['ETH2', 'IP', 'TCP', 'DATA'] })]],
      ['伺服器一層層拆開', '伺服器依序拆掉 L2、L3、L4，把資料交給網站程式，再用同樣的方法把回應送回來。', { hi: ['srv'] }, [F('srv>r>sw>pc', '回應', 'g', { L: ['ETH', 'IP', 'TCP', 'DATA'] })]]
    ],
    keys: ['由上往下封裝：資料 → 區段（L4）→ 封包（L3）→ 訊框（L2）→ 位元（L1）。', '交換器看 MAC（L2），路由器看 IP（L3），防火牆可以看到 L4 甚至 L7。', '跨網段時，目的 MAC 是「下一跳」，目的 IP 是「最終目的地」。', '排錯時由下往上查：線有沒有接好 → VLAN／MAC → IP／路由 → 連接埠 → 應用程式。'],
    cli: { ios: 'show interfaces status\nshow mac address-table\nshow ip interface brief\nshow ip route', cx: 'show interface brief\nshow mac-address-table\nshow ip interface brief\nshow ip route' },
    traps: ['以為 MAC 位址會從頭到尾不變。它只在同一個 L2 網段有效。', '看到 ping 不通就先懷疑防火牆，結果只是線沒插好。先看介面燈號與狀態。']
  });

  add({
    id: 'mac', track: 'base', t: '交換器怎麼學會 MAC 位址', min: 8,
    hook: '新來的大樓管理員不認識住戶。第一次有信，他只好每層都問；看到誰寄信出來，就把「誰住幾樓」記在本子上。',
    scene: {
      nodes: { a: ['pc', -6, -2.2, 'A\nport 1'], b: ['pc', -6, 2.6, 'B\nport 2'], sw: ['switch', 0, 0, 'SW1'], c: ['pc', 6, -2.2, 'C\nport 3'], d: ['pc', 6, 2.6, 'D\nport 4'] },
      links: 'a-sw b-sw c-sw d-sw'
    },
    steps: [
      ['一開始，MAC 表是空的', '交換器剛開機，還不知道任何電腦接在哪個埠。', { tbl: { t: 'SW1 的 MAC 位址表', h: ['MAC', 'VLAN', '埠'], r: [] } }],
      ['A 送訊框給 C：先學來源', '訊框從 port 1 進來。交換器看<b>來源 MAC</b>，記下「A 在 port 1」。', { hi: ['a', 'sw'] }, [F('a>sw', 'A → C', 'o', { s: { tbl: { t: 'SW1 的 MAC 位址表', h: ['MAC', 'VLAN', '埠'], r: [['A', '1', 'port 1']] } } })]],
      ['不認識 C：泛洪到其他所有埠', '目的 MAC 查不到，叫做 <b>Unknown Unicast</b>。交換器從除了來源以外、同一 VLAN 的所有埠送出去。B 和 D 發現不是給自己的，就丟掉。', { hi: ['sw'], tbl: { t: 'SW1 的 MAC 位址表', h: ['MAC', 'VLAN', '埠'], r: [['A', '1', 'port 1']] } }, [[F('sw>b', '不是我', 'b', { drop: true }), F('sw>c', 'A → C', 'o'), F('sw>d', '不是我', 'b', { drop: true })]]],
      ['C 回應：這次就學會了', 'C 回覆時，交換器學到「C 在 port 3」，而且已經知道 A 在哪裡，所以只送到 port 1。', { hi: ['c'] }, [F('c>sw>a', 'C → A', 'g', { s: { tbl: { t: 'SW1 的 MAC 位址表', h: ['MAC', 'VLAN', '埠'], r: [['A', '1', 'port 1'], ['C', '1', 'port 3']] } } })]],
      ['之後就精準轉送', '兩邊都學會後，A 與 C 的流量不會再打擾 B 和 D。紀錄預設 300 秒沒用到就刪除（老化）。', { hi: ['sw'] }, [F('a>sw>c', 'A → C', 'o'), F('c>sw>a', 'C → A', 'g')]]
    ],
    keys: ['學習看<b>來源</b> MAC，轉送看<b>目的</b> MAC。', '三種會被泛洪的訊框：廣播、未知單播、（沒開 IGMP snooping 時的）群播。', 'Cisco IOS 與 AOS-CX 的預設老化時間都是 300 秒。', '同一個 MAC 一直在兩個埠之間跳動（MAC flapping），通常代表有迴圈或接錯線。'],
    cli: { ios: 'show mac address-table\nshow mac address-table dynamic interface GigabitEthernet0/1\nclear mac address-table dynamic', cx: 'show mac-address-table\nshow mac-address-table port 1/1/1' },
    traps: ['把學習方向記反。口訣：「學來源、送目的」。', '以為交換器會改 MAC。L2 轉送時訊框的 MAC 不會變。']
  });

  add({
    id: 'subnet', track: 'base', t: 'IP 與子網路切割', min: 12,
    hook: '一整條巧克力可以掰成 4 塊分給 4 個部門。掰越多塊，每塊就越小。子網路切割就是在掰巧克力。',
    scene: {
      nodes: {
        w: ['bar', 0, 0, '10.1.1.0/24\n254 台可用', { arg: [12.4, 'b'] }],
        h1: ['bar', -3.15, 0, '.0/25\n126 台', { arg: [6.1, 'b'] }], h2: ['bar', 3.15, 0, '.128/25\n126 台', { arg: [6.1, 'o'] }],
        q1: ['bar', -4.75, 0, '.0/26\n62 台', { arg: [2.95, 'b'] }], q2: ['bar', -1.6, 0, '.64/26\n62 台', { arg: [2.95, 'g'] }], q3: ['bar', 1.6, 0, '.128/26\n62 台', { arg: [2.95, 'o'] }], q4: ['bar', 4.75, 0, '.192/26\n62 台', { arg: [2.95, 'p'] }]
      }, links: ''
    },
    steps: [
      ['一個 /24 有 256 個位址', '/24 代表前 24 個位元是「網段」，剩下 8 個位元給主機，2<sup>8</sup> = 256。扣掉頭（網路位址 .0）尾（廣播位址 .255），可用 254 台。', { hide: ['h1', 'h2', 'q1', 'q2', 'q3', 'q4'], hi: ['w'] }],
      ['借 1 個位元：切成兩塊 /25', '網段多借 1 個位元，區塊大小變成 128。第一塊 .0 到 .127，第二塊 .128 到 .255。', { hide: ['w', 'q1', 'q2', 'q3', 'q4'] }],
      ['借 2 個位元：切成四塊 /26', '遮罩變 255.255.255.192。<b>區塊大小 = 256 − 192 = 64</b>，所以網段從 0、64、128、192 開始。', { hide: ['w', 'h1', 'h2'] }],
      ['快速算法：10.1.1.77/26 在哪一塊？', '用區塊大小 64 去數：0、64、128。77 落在 64 到 127 之間，所以網段是 <b>10.1.1.64</b>，廣播是 <b>10.1.1.127</b>，可用 .65 到 .126。', { hide: ['w', 'h1', 'h2'], hi: ['q2'], tags: { q2: '77 在這裡' } }],
      ['VLSM：依需求切不同大小', '100 人的部門給 /25，50 人的部門給 /26。先從<b>最大的需求</b>開始分，就不會浪費也不會重疊。點對點連線常用 /30 或 /31。', { hide: ['w', 'h2', 'q1', 'q2'], tags: { h1: '100 人部門', q3: '50 人部門', q4: '保留', q2: '' } }]
    ],
    keys: ['可用主機數 = 2<sup>主機位元</sup> − 2（/31 點對點與 /32 例外）。', '區塊大小 = 256 − 遮罩中不是 255 的那一段。', '常用區塊大小：/25 是 128、/26 是 64、/27 是 32、/28 是 16、/29 是 8、/30 是 4。', 'Wildcard（反向遮罩）= 255.255.255.255 − 子網路遮罩，OSPF 與 ACL 會用到。', '私有位址：10.0.0.0/8、172.16.0.0/12、192.168.0.0/16。'],
    cli: { ios: 'interface GigabitEthernet0/0\n ip address 10.1.1.65 255.255.255.192\n no shutdown', cx: 'interface 1/1/1\n routing\n ip address 10.1.1.65/26\n no shutdown' },
    traps: ['把網路位址或廣播位址設給主機。', '172.32.x.x 不是私有位址，私有範圍只到 172.31.255.255。'],
    more: ['tools', '到「工具」頁做子網路隨機練習']
  });

  add({
    id: 'arp', track: 'base', t: 'ARP 與預設閘道', min: 8,
    hook: '你知道同事叫「王小明」（IP），但不知道他坐哪（MAC）。你在辦公室喊一聲：「誰是王小明？」他舉手回答，這就是 ARP。',
    scene: {
      nodes: { a: ['pc', -6.5, -2, 'PC-A\n10.1.10.5'], b: ['pc', -6.5, 2.6, 'PC-B\n10.1.10.6'], sw: ['switch', -1.6, 0, 'SW1'], r: ['router', 3, 0, 'R1 閘道\n10.1.10.1'], s: ['server', 7, 0, '伺服器\n10.1.99.10'] },
      links: 'a-sw b-sw sw-r r-s'
    },
    steps: [
      ['先判斷：對方跟我同網段嗎？', 'PC-A 用自己的遮罩比對。10.1.10.6 同網段，直接找對方；10.1.99.10 不同網段，要交給<b>預設閘道</b>。', { hi: ['a'] }, [F('a>sw>b', '同網段：直接找對方', 'g'), F('a>sw>r', '不同網段：交給閘道', 'o')]],
      ['ARP 請求是廣播', 'PC-A 送出廣播：「誰是 10.1.10.6？請告訴 10.1.10.5」。同一個 VLAN 的所有人都會收到。', { hi: ['a'] }, [F('a>sw', '誰是 10.1.10.6？', 'o'), [F('sw>b', '廣播 FF:FF', 'o'), F('sw>r', '廣播 FF:FF', 'o', { drop: true })]]],
      ['ARP 回應是單播', 'PC-B 直接回給 PC-A：「是我，我的 MAC 是 BB」。PC-A 存進 ARP 表。', { hi: ['b'], tbl: { t: 'PC-A 的 ARP 表', h: ['IP', 'MAC'], r: [] } }, [F('b>sw>a', '是我，MAC＝BB', 'g', { s: { tbl: { t: 'PC-A 的 ARP 表', h: ['IP', 'MAC'], r: [['10.1.10.6', 'BB']] } } })]],
      ['跨網段：ARP 問的是閘道', '要去 10.1.99.10 時，PC-A 問的是「誰是 <b>10.1.10.1</b>？」，不會去問伺服器的 MAC，因為廣播過不了路由器。', { hi: ['a', 'r'] }, [F('a>sw>r', '誰是 10.1.10.1？', 'o'), F('r>sw>a', '是我，MAC＝R1', 'g', { s: { tbl: { t: 'PC-A 的 ARP 表', h: ['IP', 'MAC'], r: [['10.1.10.6', 'BB'], ['10.1.10.1', 'R1']] } } })]],
      ['交給閘道，由它接力', '訊框的目的 MAC 是 R1，封包的目的 IP 是伺服器。R1 再到另一邊做一次自己的 ARP。', { hi: ['r'] }, [F('a>sw>r>s', '給 10.1.99.10', 'b', { L: ['ETH', 'IP', 'DATA'] })]]
    ],
    keys: ['同網段：ARP 問對方。跨網段：ARP 問閘道。', 'ARP 請求是廣播，回應是單播。', '廣播不會跨過路由器，所以每個 VLAN 是一個廣播網域。', 'IPv6 沒有 ARP，改用 ICMPv6 的鄰居探索 NDP（NS／NA）。'],
    cli: { ios: 'show ip arp\nclear ip arp 10.1.10.6', cx: 'show arp\nclear arp' },
    traps: ['PC 的遮罩設錯，把遠端當成同網段，一直 ARP 卻沒人回。', 'ARP 沒有認證，容易被偽冒。用 DHCP Snooping 加 Dynamic ARP Inspection（DAI）防護。']
  });

  add({
    id: 'vlan', track: 'base', t: 'VLAN 與 Trunk', min: 12, lab: 'vlan',
    hook: '同一棟大樓裡，業務部和財務部各有自己的門禁。人在同一層，卻進不了對方的門。VLAN 就是交換器裡的隱形隔間。',
    scene: {
      nodes: { a: ['pc', -7, -2.6, '業務 A\nVLAN 10'], b: ['pc', -7, 2.8, '財務 B\nVLAN 20'], s1: ['switch', -2.6, 0, 'SW1'], s2: ['switch', 2.6, 0, 'SW2'], c: ['pc', 7, -2.6, '業務 C\nVLAN 10'], d: ['pc', 7, 2.8, '財務 D\nVLAN 20'] },
      links: 'a-s1 b-s1 s1-s2 c-s2 d-s2'
    },
    steps: [
      ['沒有 VLAN：廣播吵到所有人', '全部在同一個 VLAN 時，A 的一個廣播，B、C、D 都得處理。', { noz: [] }, [F('a>s1', '廣播', 'o'), [F('s1>b', '廣播', 'o', { drop: true }), F('s1>s2>c', '廣播', 'o'), F('s1>s2>d', '廣播', 'o', { drop: true })]]],
      ['Access port：把埠指派給 VLAN', '接電腦的埠設成 <b>access</b>，A、C 屬於 VLAN 10，B、D 屬於 VLAN 20。電腦送的是一般訊框，不知道 VLAN 的存在。', { tags: { a: 'access 10', b: 'access 20', c: 'access 10', d: 'access 20' } }, [F('a>s1', '沒有標籤', 'o', { L: ['ETH', 'DATA'] })]],
      ['Trunk：一條線走多個 VLAN', '兩台交換器中間的線要載所有 VLAN。送出時插入 4 bytes 的 <b>802.1Q 標籤</b>，裡面寫著 VLAN ID。', { links: { 's1-s2': 'hot' }, tags: { s1: 'trunk', s2: 'trunk' } }, [[F('s1>s2', 'VLAN 10', 'o', { L: ['ETH', 'TAG', 'DATA'] }), F('s1>s2', 'VLAN 20', 'b', { L: ['ETH', 'TAG', 'DATA'], at: 0.8 })]]],
      ['對面拆掉標籤，送到正確的埠', 'SW2 看標籤是 10，就只送往 VLAN 10 的埠，並在送出 access port 前拆掉標籤。', { hi: ['c'] }, [F('a>s1>s2>c', 'VLAN 10', 'o'), F('b>s1>s2>d', 'VLAN 20', 'b')]],
      ['不同 VLAN 不能直接互通', 'A 想找 B？即使接在同一台交換器也不行。要經過<b>路由器或 L3 交換器</b>（SVI）才能跨 VLAN。', { hi: ['s1'] }, [F('a>s1', '找 VLAN 20？', 'r', { drop: true })]]
    ],
    keys: ['一個 VLAN = 一個廣播網域 = 通常一個 IP 網段。', '802.1Q 標籤 4 bytes，VLAN ID 12 bits，可用 1–4094。', 'Native VLAN 的訊框<b>不加標籤</b>，兩端必須一致，否則會有 native VLAN mismatch。', '跨 VLAN 三種做法：Router-on-a-stick、L3 交換器 SVI、防火牆當閘道。', 'AOS-CX 的 trunk 用 <code>vlan trunk allowed</code>，access 用 <code>vlan access</code>。'],
    cli: { ios: 'vlan 10\n name SALES\ninterface GigabitEthernet0/1\n switchport mode access\n switchport access vlan 10\ninterface GigabitEthernet0/24\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk allowed vlan 10,20\nshow vlan brief\nshow interfaces trunk', cx: 'vlan 10\n    name SALES\ninterface 1/1/1\n    no routing\n    vlan access 10\ninterface 1/1/24\n    no routing\n    vlan trunk native 1\n    vlan trunk allowed 10,20\nshow vlan' },
    traps: ['新增 VLAN 時用 <code>switchport trunk allowed vlan 30</code> 會<b>蓋掉</b>原本清單。要用 <code>switchport trunk allowed vlan add 30</code>。', 'VLAN 沒有在交換器上建立，trunk 允許了也不會通。', '讓使用者埠自動協商成 trunk，會有 VLAN hopping 風險。access 埠請固定模式並關閉 DTP。']
  });

  add({
    id: 'route', track: 'base', t: '路由表與最長前綴匹配', min: 10, lab: 'static',
    hook: '路口的指標寫著「台灣 → 直走」、「台北 → 右轉」、「台北 101 → 下個路口」。你會挑寫得最具體的那個，路由器也是。',
    scene: {
      nodes: { pc: ['pc', -7, 0, 'PC\n10.1.10.5'], r1: ['router', -2.6, 0, 'R1'], r2: ['router', 2.4, -2.8, 'R2'], r3: ['router', 2.4, 2.8, 'R3'], n1: ['server', 7, -2.8, '172.16.5.10'], net: ['cloud', 7, 2.8, '網際網路'] },
      links: 'pc-r1 r1-r2 r1-r3 r2-n1 r3-net'
    },
    steps: [
      ['路由器靠路由表決定方向', '每一筆路由都是「要去哪個網段，走哪個下一跳」。', { hi: ['r1'], tbl: { t: 'R1 路由表', h: ['來源', '目的網段', '下一跳'], r: [['C', '10.1.10.0/24', '直連'], ['S', '172.16.0.0/16', 'R3'], ['O', '172.16.5.0/24', 'R2'], ['S*', '0.0.0.0/0', 'R3']] } }, [F('pc>r1', '要去 172.16.5.10', 'o')]],
      ['最長前綴匹配優先', '要去 172.16.5.10，符合的有 /16、/24 和 /0。<b>遮罩最長（最具體）的 /24 獲勝</b>，走 R2。', { hi: ['r2'], links: { 'r1-r2': 'hot' } }, [F('pc>r1>r2>n1', '172.16.5.10 → /24', 'o')]],
      ['都不符合？走預設路由', '要去 8.8.8.8，只有 0.0.0.0/0 符合，走 R3 出網際網路。沒有預設路由的話，封包會被丟棄。', { hi: ['r3'], links: { 'r1-r2': 'up', 'r1-r3': 'hot' } }, [F('pc>r1>r3>net', '8.8.8.8 → /0', 'b')]],
      ['同樣的前綴：比 AD，再比 Metric', '兩種來源都學到同一個 /24 時，<b>管理距離（AD）</b>小的進路由表：直連 0、靜態 1、eBGP 20、EIGRP 90、OSPF 110、iBGP 200。', { links: { 'r1-r3': 'up' }, tbl: { t: 'Cisco 管理距離', h: ['來源', 'AD'], r: [['直連', '0'], ['靜態', '1'], ['eBGP', '20'], ['EIGRP', '90'], ['OSPF', '110'], ['iBGP', '200']] } }],
      ['回程路由也要有', '新手最常忘記：去得了，還要<b>回得來</b>。R2 如果沒有 10.1.10.0/24 的路由，回應就會被丟掉。', { hi: ['r2'] }, [F('pc>r1>r2>n1', 'ping 請求', 'o'), F('n1>r2', '不知道怎麼回去', 'r', { drop: true })]]
    ],
    keys: ['選路順序：最長前綴 → 最小 AD → 最小 Metric。', '浮動靜態路由：把 AD 調大（例如 250），平常不生效，主線路斷了才接手。', '路由是單向的，兩邊都要設。', 'AOS-CX 的 OSPF 預設距離同樣是 110，靜態是 1。'],
    cli: { ios: 'ip route 172.16.0.0 255.255.0.0 10.0.13.3\nip route 0.0.0.0 0.0.0.0 10.0.13.3\nip route 0.0.0.0 0.0.0.0 10.0.12.2 250\nshow ip route 172.16.5.10', cx: 'ip route 172.16.0.0/16 10.0.13.3\nip route 0.0.0.0/0 10.0.13.3\nip route 0.0.0.0/0 10.0.12.2 distance 250\nshow ip route' },
    traps: ['以為 AD 比前綴長度先比較。前綴長度永遠最優先。', '在乙太網路上只寫出介面、不寫下一跳，路由器會對每個目的地都做 ARP。']
  });

  add({
    id: 'dhcp', track: 'base', t: 'DHCP 與 DNS：上網前的準備', min: 8,
    hook: '入住飯店，櫃台給你房號、樓層圖和總機號碼。DHCP 就是那個櫃台，DNS 則是幫你查電話號碼的總機。',
    scene: {
      nodes: { pc: ['laptop', -6.5, 0, '筆電\n還沒有 IP'], sw: ['core', -1.6, 0, 'L3 閘道\nDHCP relay'], d: ['server', 4, -2.6, 'DHCP 伺服器\n10.1.99.10'], n: ['server', 4, 2.6, 'DNS 伺服器\n10.1.99.53'] },
      links: 'pc-sw sw-d sw-n'
    },
    steps: [
      ['D：Discover', '筆電還沒有 IP，只能廣播：「有沒有 DHCP 伺服器？」', { hi: ['pc'] }, [F('pc>sw', 'Discover（廣播）', 'o')]],
      ['Relay：幫忙跨網段轉送', '廣播過不了 L3，所以閘道設定 <code>ip helper-address</code>，把廣播改成<b>單播</b>送到 DHCP 伺服器，並填上 giaddr 讓伺服器知道要配哪個網段。', { hi: ['sw'] }, [F('sw>d', 'Discover（單播）', 'o')]],
      ['O：Offer', '伺服器提供一個位址：10.1.10.50。', { hi: ['d'] }, [F('d>sw>pc', 'Offer 10.1.10.50', 'g')]],
      ['R、A：Request 與 Ack', '筆電正式請求這個位址，伺服器確認。這四步合稱 <b>DORA</b>。', { hi: ['pc'] }, [F('pc>sw>d', 'Request', 'o'), F('d>sw>pc', 'Ack', 'g', { s: { tags: { pc: '10.1.10.50/24' } } })]],
      ['DNS：把名字變成 IP', '有了 IP 之後，筆電問 DNS：「www.example.com 是多少？」拿到 IP 才能開始連線。', { hi: ['n'], tags: { pc: '10.1.10.50/24' } }, [F('pc>sw>n', 'www 是多少？', 'b'), F('n>sw>pc', '203.0.113.80', 'g')]]
    ],
    keys: ['DORA：Discover、Offer、Request、Ack。伺服器用 UDP 67，用戶端用 UDP 68。', 'DHCP relay 設在<b>用戶端所在的 SVI</b> 上。', '拿到 169.254.x.x 代表沒收到 DHCP 回應（APIPA）。', 'DHCP Snooping 只信任接伺服器與上行的埠，擋掉私接的分享器亂發 IP。'],
    cli: { ios: 'interface Vlan10\n ip address 10.1.10.1 255.255.255.0\n ip helper-address 10.1.99.10\nip dhcp snooping\nip dhcp snooping vlan 10\ninterface GigabitEthernet0/24\n ip dhcp snooping trust', cx: 'interface vlan 10\n    ip address 10.1.10.1/24\n    ip helper-address 10.1.99.10\ndhcpv4-snooping\nvlan 10\n    dhcpv4-snooping\ninterface 1/1/24\n    dhcpv4-snooping trust' },
    traps: ['開了 DHCP Snooping 卻忘記把上行埠設成 trust，全公司都拿不到 IP。', '能 ping IP 卻打不開網頁，通常是 DNS，不是路由。']
  });

  /* ================= CCNP ================= */
  add({
    id: 'stp', track: 'ccnp', t: 'Spanning Tree：防止迴圈', min: 14, exam: 'ENCOR 3.1',
    hook: '廣播訊框沒有 TTL，走進迴圈就永遠轉不完，幾秒鐘就能癱瘓整個網路。STP 會主動擋住一條路，等需要時再打開。',
    scene: {
      nodes: { s1: ['core', 0, -3.4, 'SW1\npriority 4096'], s2: ['switch', -4.4, 2.4, 'SW2\npriority 32768'], s3: ['switch', 4.4, 2.4, 'SW3\npriority 32768'] },
      links: 's1-s2 s1-s3 s2-s3'
    },
    steps: [
      ['沒有 STP：廣播風暴', '三台接成三角形有備援，但廣播會不停繞圈、不斷複製，直到 CPU 和頻寬被吃光。', { links: { '*cable': 'hot' } }, [[F('s1>s2>s3>s1', '廣播', 'r'), F('s1>s3>s2>s1', '廣播', 'r'), F('s2>s3>s1>s2', '廣播', 'r', { at: 0.4 })]]],
      ['選出 Root Bridge', '每台送出 BPDU，比較 <b>Bridge ID（priority + MAC）</b>，數字最小的當老大。SW1 的 4096 最小。', { links: { '*cable': 'up' }, hi: ['s1'], tags: { s1: 'Root Bridge' } }, [[F('s1>s2', 'BPDU 4096', 'b'), F('s1>s3', 'BPDU 4096', 'b')]]],
      ['每台非 Root 選一個 Root Port', '離 Root 成本最低的埠當 <b>Root Port</b>。SW2、SW3 直接連 SW1 的埠勝出。', { links: { 's1-s2': 'good', 's1-s3': 'good' }, tags: { s2: 'Root Port ↑', s3: 'Root Port ↑' } }, [[F('s1>s2', 'BPDU：到 Root 成本 0', 'y'), F('s1>s3', 'BPDU：到 Root 成本 0', 'y')]]],
      ['剩下的線：一邊指定，一邊封鎖', 'SW2–SW3 這條線成本相同，比 Bridge ID，MAC 較小的 SW2 當 <b>Designated</b>，SW3 這端變成 <b>Alternate</b>，不轉送資料。迴圈解除。', { links: { 's2-s3': 'block' }, tags: { s3: 'Alternate 封鎖' } }, [F('s2>s1>s3', '資料只走一條路', 'g')]],
      ['線路斷了：RSTP 快速接手', 'SW1–SW3 斷線。RSTP 的 Alternate port 早就準備好，幾乎立刻變成 Root Port，不必像舊 802.1D 等 30 到 50 秒。', { links: { 's1-s3': 'down', 's2-s3': 'good' }, tags: { s3: '新的 Root Port' } }, [F('s3>s2>s1', '改走備援', 'g')]]
    ],
    keys: ['Root 選舉：priority 最小 → MAC 最小。priority 必須是 4096 的倍數，預設 32768。', 'RSTP 狀態只有三種：Discarding、Learning、Forwarding。', 'PortFast：接終端設備的埠立刻轉送。<b>BPDU Guard</b>：這種埠收到 BPDU 就 err-disable。', '<b>Root Guard</b>：不讓下游設備搶走 Root 身分。', 'MST 把多個 VLAN 對應到少數 instance；region 名稱、revision、對應表三者都要一致。'],
    cli: { ios: 'spanning-tree mode rapid-pvst\nspanning-tree vlan 10,20 priority 4096\ninterface GigabitEthernet0/1\n spanning-tree portfast\n spanning-tree bpduguard enable\ninterface GigabitEthernet0/23\n spanning-tree guard root\nshow spanning-tree vlan 10', cx: 'spanning-tree\nspanning-tree mode mstp\nspanning-tree priority 1\ninterface 1/1/1\n    spanning-tree port-type admin-edge\n    spanning-tree bpdu-guard\nshow spanning-tree' },
    traps: ['沒有手動指定 Root，結果最舊、MAC 最小的那台變成 Root，流量繞遠路。', 'AOS-CX 的 priority 填的是「乘以 4096 的倍數」（1 代表 4096），和 Cisco 寫法不同。', '在接交換器的埠上開 PortFast 卻沒開 BPDU Guard，容易形成短暫迴圈。']
  });

  add({
    id: 'lacp', track: 'ccnp', t: 'EtherChannel 與 LACP', min: 9, exam: 'ENCOR 3.1', lab: 'lacp',
    hook: '兩條獨立的路會被 STP 擋掉一條。把它們綁成一條四線道，STP 就只看到「一條路」，兩線都能用。',
    scene: {
      nodes: { p1: ['pc', -7, -2.4, 'A'], p2: ['pc', -7, 2.6, 'B'], s1: ['switch', -2.8, 0, 'SW1'], m1: ['bar', 0.4, -1.5, 'Gi0/23', { arg: [0.5, 's'], scale: 0.4 }], m2: ['bar', 0.4, 1.5, 'Gi0/24', { arg: [0.5, 's'], scale: 0.4 }], s2: ['switch', 3.6, 0, 'SW2'], srv: ['server', 7.4, 0, '伺服器'] },
      links: 'p1-s1 p2-s1 s1-m1 m1-s2 s1-m2 m2-s2 s2-srv'
    },
    steps: [
      ['兩條線，STP 只給用一條', '沒有綁定時，STP 會封鎖其中一條，頻寬浪費一半。', { links: { 's1-m2': 'block' } }, [F('p1>s1>m1>s2>srv', 'A', 'o'), F('p2>s1>m1>s2>srv', 'B', 'b')]],
      ['LACP 協商', '兩端互送 LACPDU。至少一端要 <b>active</b>。active–active、active–passive 會成功；passive–passive 不會。', { links: { 's1-m2': 'up' }, tags: { s1: 'active', s2: 'active' } }, [[F('s1>m1>s2', 'LACPDU', 'p'), F('s2>m2>s1', 'LACPDU', 'p')]]],
      ['變成一個邏輯介面 Port-channel', '成功後 STP 看到的是一個 Po1，兩條實體線都能轉送。設定請寫在 <b>Port-channel</b> 上。', { links: { 's1-m1': 'good', 'm1-s2': 'good', 's1-m2': 'good', 'm2-s2': 'good' }, tags: { s1: 'Po1', s2: 'Po1' } }, [[F('p1>s1>m1>s2>srv', 'A 的資料', 'o'), F('p2>s1>m2>s2>srv', 'B 的資料', 'b')]]],
      ['依 Hash 分流，不是輪流', '同一條流量固定走同一條線，避免封包亂序。用來源／目的 MAC、IP 或連接埠計算 hash。', {}, [[F('p1>s1>m1>s2>srv', 'A 走上面', 'o'), F('p2>s1>m2>s2>srv', 'B 走下面', 'b')]]],
      ['斷一條，流量自動移過去', '其中一條線故障，所有流量改走剩下的線，路由與 STP 都不用重算。', { links: { 's1-m1': 'down', 'm1-s2': 'down' } }, [[F('p1>s1>m2>s2>srv', 'A', 'o'), F('p2>s1>m2>s2>srv', 'B', 'b', { at: 0.6 })]]]
    ],
    keys: ['LACP（802.3ad／802.1AX）：active／passive。PAgP（Cisco 專屬）：desirable／auto。<code>on</code> 不協商。', '成員埠的速率、雙工、模式、允許 VLAN 必須一致。', '單一流量不會超過一條成員線的頻寬。', '跨兩台交換器的鏈路聚合：Cisco 用 StackWise Virtual 或 vPC，Aruba 用 <b>VSX 的 multi-chassis LAG</b>。'],
    cli: { ios: 'interface range GigabitEthernet0/23 - 24\n channel-group 1 mode active\ninterface Port-channel1\n switchport trunk encapsulation dot1q\n switchport mode trunk\nshow etherchannel summary', cx: 'interface lag 1\n    no shutdown\n    no routing\n    vlan trunk allowed 10,20\n    lacp mode active\ninterface 1/1/23\n    lag 1\ninterface 1/1/24\n    lag 1\nshow lacp interfaces' },
    traps: ['一端設 <code>on</code>、另一端設 <code>active</code>，不會成功，還可能造成迴圈。', 'show etherchannel summary 看到 (I) 或 (s)，代表成員沒有綁進去；正常是 (P)，Po 是 (SU)。', 'AOS-CX 新建的 LAG 沒有下 <code>lacp mode</code> 時是靜態聚合。']
  });

  add({
    id: 'ospf', track: 'ccnp', t: 'OSPF：每台都有同一張地圖', min: 16, exam: 'ENCOR 3.2', lab: 'ospf',
    hook: '一群朋友各自描述自己家附近的路，拼起來就是整座城市的地圖。每個人再用這張地圖，算出自己的最短路線。',
    scene: {
      nodes: { r1: ['router', -5.6, 0, 'R1\n1.1.1.1'], r2: ['router', 0, -3.2, 'R2\n2.2.2.2'], r3: ['router', 0, 3, 'R3\n3.3.3.3'], r4: ['router', 5.6, 0, 'R4\n4.4.4.4'] },
      links: 'r1-r2 r1-r3 r2-r4 r3-r4', zones: { a0: [0, 0, 14.4, 9.6, 'b', 'Area 0'] }
    },
    steps: [
      ['先打招呼：Hello', '路由器每 10 秒送一次 Hello 到 224.0.0.5。<b>Area、網段與遮罩、Hello／Dead 計時器、認證、Stub 旗標</b>必須一致才能當鄰居。', { hi: ['r1', 'r2'] }, [[F('r1>r2', 'Hello', 'b'), F('r2>r1', 'Hello', 'g')], [F('r1>r3', 'Hello', 'b'), F('r3>r1', 'Hello', 'g')]]],
      ['鄰居狀態一路走到 Full', 'Down → Init → 2-Way → ExStart → Exchange → Loading → <b>Full</b>。在 2-Way 時，廣播網路會選出 DR 與 BDR。', { links: { 'r1-r2': 'good', 'r1-r3': 'good', 'r2-r4': 'good', 'r3-r4': 'good' }, tags: { r1: 'FULL', r2: 'FULL', r3: 'FULL', r4: 'FULL' } }, [[F('r1>r2', 'Hello', 'y'), F('r2>r1', 'Hello', 'y')], [F('r1>r2', '資料庫摘要 DBD', 'b'), F('r2>r1', '資料庫摘要 DBD', 'b')], F('r1>r2', '請求缺少的 LSR', 'o'), F('r2>r1', '補上 LSU', 'g')]],
      ['LSA 泛洪：大家交換地圖碎片', '每台把自己的介面與鄰居寫成 LSA，傳給所有人。同一個 Area 內，<b>LSDB 完全相同</b>。', { tags: { r1: '', r2: '', r3: '', r4: '' } }, [[F('r1>r2', 'LSA', 'p'), F('r1>r3', 'LSA', 'p')], [F('r2>r4', 'LSA', 'p'), F('r3>r4', 'LSA', 'p')]]],
      ['SPF：算出最短路徑', 'Cost = 參考頻寬 ÷ 介面頻寬。上方路徑 10+10 = 20，下方 1+1 = 2，所以 R1 到 R4 走 R3。', { tags: { r2: 'cost 10+10', r3: 'cost 1+1' }, links: { 'r1-r3': 'hot', 'r3-r4': 'hot', 'r1-r2': 'up', 'r2-r4': 'up' } }, [F('r1>r3>r4', '總成本 2', 'o')]],
      ['線路故障：重新計算', 'R3–R4 斷線，R3 立刻發出新的 LSA，全部重算 SPF，改走 R2。', { links: { 'r3-r4': 'down', 'r1-r3': 'up', 'r1-r2': 'hot', 'r2-r4': 'hot' } }, [F('r3>r1', '新 LSA', 'p'), F('r1>r2>r4', '總成本 20', 'o')]]
    ],
    keys: ['LSA：1 Router、2 Network、3 Summary（ABR）、4 ASBR Summary、5 External、7 NSSA External。', 'DR 選舉：interface priority 最大 → Router ID 最大；priority 0 不參選；<b>不搶占</b>。', '點對點連線設 <code>ip ospf network point-to-point</code>，省下 DR 選舉。', '預設參考頻寬 100 Mbps，100M 以上 cost 都是 1。全網要一起調整 <code>auto-cost reference-bandwidth</code>。', '所有 Area 都要連到 Area 0。路由偏好：O > O IA > E1 > E2。', 'OSPFv3 以 link-local 位址建鄰居，可同時承載 IPv4 與 IPv6 address family。'],
    cli: { ios: 'router ospf 1\n router-id 1.1.1.1\n passive-interface default\n no passive-interface GigabitEthernet0/0\n network 10.0.12.0 0.0.0.3 area 0\ninterface GigabitEthernet0/0\n ip ospf network point-to-point\nshow ip ospf neighbor\nshow ip ospf interface brief', cx: 'router ospf 1\n    router-id 1.1.1.1\n    area 0.0.0.0\ninterface 1/1/1\n    ip ospf 1 area 0.0.0.0\n    ip ospf network point-to-point\nshow ip ospf neighbors' },
    traps: ['卡在 <b>EXSTART／EXCHANGE</b>：八成是兩端 MTU 不同。', '兩端都是 DROther 時停在 2-Way 是<b>正常</b>的。', 'Router ID 重複會讓路由時有時無。', '介面設了 passive 就不會送 Hello，自然沒有鄰居。']
  });

  add({
    id: 'eigrp', track: 'ccnp', t: 'EIGRP：預先算好備援', min: 10, exam: 'ENCOR 3.2',
    hook: '出門前你查好第一路線，也先記下第二路線。塞車時不用停下來重查，直接轉彎。EIGRP 的 Feasible Successor 就是第二路線。',
    scene: {
      nodes: { r1: ['router', -5.6, 0, 'R1'], r2: ['router', 0, -3, 'R2'], r3: ['router', 0, 3, 'R3'], net: ['server', 5.6, 0, '10.9.9.0/24'] },
      links: 'r1-r2 r1-r3 r2-net r3-net'
    },
    steps: [
      ['鄰居告訴你他的距離', 'R2 說：「我到 10.9.9.0 是 10」。R3 說：「我是 15」。這叫 <b>Reported Distance（RD）</b>。', { tbl: { t: 'R1 拓樸表', h: ['經由', 'RD', 'FD'], r: [['R2', '10', '?'], ['R3', '15', '?']] } }, [[F('r2>r1', 'RD 10', 'b'), F('r3>r1', 'RD 15', 'g')]]],
      ['加上自己到鄰居的距離', 'R1 到 R2 是 10，總共 20；到 R3 是 10，總共 25。最小的 20 是 <b>Feasible Distance（FD）</b>，R2 是 <b>Successor</b>。', { hi: ['r2'], links: { 'r1-r2': 'hot', 'r2-net': 'hot' }, tbl: { t: 'R1 拓樸表', h: ['經由', 'RD', 'FD'], r: [['R2（Successor）', '10', '20'], ['R3', '15', '25']] } }, [F('r1>r2>net', '走 R2', 'o')]],
      ['可行條件 Feasibility Condition', '備援路線的 <b>RD 必須小於目前的 FD</b>。R3 的 15 < 20，保證 R3 不會把封包再送回 R1，所以是 <b>Feasible Successor</b>。', { hi: ['r3'], tags: { r3: 'RD 15 < FD 20' } }],
      ['主線斷了，立刻切換', '有 Feasible Successor 就直接啟用，不必詢問任何人，收斂非常快。', { links: { 'r1-r2': 'down', 'r2-net': 'up', 'r1-r3': 'hot', 'r3-net': 'hot' } }, [F('r1>r3>net', '立刻改走 R3', 'g')]],
      ['沒有 FS 時：進入 Active 狀態', '若 R3 的 RD 是 25（不符合條件），R1 必須送 <b>Query</b> 問所有鄰居，等到 Reply 才能決定，這時路由是 Active。', { tags: { r3: 'RD 25 ≥ FD 20', r1: 'Active' }, links: { 'r1-r3': 'up', 'r3-net': 'up' } }, [F('r1>r3', 'Query', 'r'), F('r3>r1', 'Reply', 'g')]]
    ],
    keys: ['EIGRP 是進階距離向量，使用 DUAL 演算法；內部 AD 90、外部 170。', '預設 Metric 只看<b>頻寬與延遲</b>（K1、K3）。', '<code>variance</code> 可以做<b>不等成本</b>負載平衡，這是 OSPF 做不到的，但只能用 Feasible Successor。', '鄰居條件：AS 號、K 值、認證、同網段。Hello 計時器不必相同。', '摘要路由與 stub 可以限制 Query 範圍，避免 Stuck-in-Active。'],
    cli: { ios: 'router eigrp CAMPUS\n address-family ipv4 unicast autonomous-system 100\n  network 10.0.0.0 0.255.255.255\n  af-interface default\n   passive-interface\n  exit-af-interface\n  af-interface GigabitEthernet0/0\n   no passive-interface\n  exit-af-interface\nshow ip eigrp topology\nshow ip eigrp neighbors', cx: '! AOS-CX 不支援 EIGRP。\n! 與 Aruba 設備互通時，請改用 OSPF 或 BGP。' },
    traps: ['<code>show ip eigrp topology</code> 只列出 Successor 與 FS；要看全部請加 <code>all-links</code>。', 'P 是 Passive（穩定，好的），A 是 Active（正在找路，不好的），別看反。']
  });

  add({
    id: 'bgp', track: 'ccnp', t: 'BGP：網際網路的外交官', min: 15, exam: 'ENCOR 3.2', lab: 'bgp',
    hook: 'OSPF 找的是最短的路；BGP 找的是「符合政策」的路。就像國際航線，要考慮的是邦交與合約，不只是距離。',
    scene: {
      nodes: { r1: ['router', -6, 0, 'R1\nAS 65001'], a: ['router', -0.4, -3.2, 'ISP-A\nAS 100'], b: ['router', -0.4, 3.2, 'ISP-B\nAS 200'], c: ['router', 4, 3.2, 'ISP-C\nAS 300'], d: ['server', 7, -0.6, '目的地\nAS 500'] },
      links: 'r1-a r1-b a-d b-c c-d'
    },
    steps: [
      ['手動指定鄰居，用 TCP 179', 'BGP 不會自動找鄰居，要兩邊互相設定。狀態：Idle → Connect → OpenSent → OpenConfirm → <b>Established</b>。', { hi: ['r1', 'a'] }, [F('r1>a', 'TCP 179 / OPEN', 'b'), F('a>r1', 'KEEPALIVE', 'g', { s: { links: { 'r1-a': 'good' } } })]],
      ['路由帶著 AS-Path 傳過來', '每經過一個 AS 就加上自己的號碼。看到路徑裡有自己的 AS，就丟掉，這是 BGP 的<b>防迴圈</b>機制。', { links: { 'r1-a': 'good', 'r1-b': 'good' } }, [[F('d>a>r1', 'AS-Path 100 500', 'b'), F('d>c>b>r1', 'AS-Path 200 300 500', 'g')]]],
      ['預設：AS-Path 短的贏', '其他屬性相同時，走 ISP-A，因為只經過 2 個 AS。', { links: { 'r1-a': 'hot', 'a-d': 'hot', 'r1-b': 'up' } }, [F('r1>a>d', 'AS-Path 長度 2', 'o')]],
      ['Local Preference：控制出去的路', '公司想優先用便宜的 ISP-B？把它的 <b>Local Preference 設成 200</b>（預設 100，越大越好）。它比 AS-Path 更早比較，所以改走 B。', { tags: { b: 'LP 200', a: 'LP 100' }, links: { 'r1-a': 'up', 'a-d': 'up', 'r1-b': 'hot', 'b-c': 'hot', 'c-d': 'hot' } }, [F('r1>b>c>d', 'Local Pref 200', 'o')]],
      ['影響進來的路：Prepend 或 MED', '別人怎麼進來，你只能「建議」：把自己的 AS 重複寫幾次（<b>AS-Path Prepend</b>）讓路看起來比較長，或對同一個 AS 用 MED。', { tags: { a: 'Prepend 65001 ×3', b: '' }, links: { 'r1-b': 'up', 'b-c': 'up', 'c-d': 'up' } }, [F('r1>a', '65001 65001 65001', 'p'), F('d>c>b>r1', '改走 B 進來', 'g')]]
    ],
    keys: ['選路順序（Cisco）：Weight → Local Pref → 本地起源 → AS-Path → Origin → MED → eBGP 優於 iBGP → 到下一跳的 IGP 成本 → 最舊的 eBGP 路由 → 最小 Router ID → 最短 Cluster List → 最小鄰居 IP。', 'eBGP AD 20、TTL 預設 1；iBGP AD 200。', 'iBGP 學到的路由不會再傳給其他 iBGP 鄰居，需要 Full Mesh、Route Reflector 或 Confederation。', 'iBGP 不改變 next-hop，邊界路由器常要設 <code>next-hop-self</code>。', '<code>network</code> 指令的前綴與遮罩必須和路由表<b>完全一致</b>。'],
    cli: { ios: 'router bgp 65001\n bgp router-id 1.1.1.1\n neighbor 203.0.113.1 remote-as 100\n network 198.51.100.0 mask 255.255.255.0\n neighbor 203.0.113.1 route-map FROM-A in\nroute-map FROM-A permit 10\n set local-preference 200\nshow ip bgp summary\nshow ip bgp', cx: 'router bgp 65001\n    bgp router-id 1.1.1.1\n    neighbor 203.0.113.1 remote-as 100\n    address-family ipv4 unicast\n        neighbor 203.0.113.1 activate\n        network 198.51.100.0/24\nshow bgp ipv4 unicast summary' },
    traps: ['State 欄看到 <b>Active</b> 不是好事，代表還在嘗試建立 TCP。正常會顯示數字（收到的前綴數）。', '用 Loopback 建鄰居卻忘了 <code>update-source</code>，eBGP 還要加 <code>ebgp-multihop</code>。', '對外沒有過濾，不小心把一家 ISP 的路由轉給另一家，自己變成過境 AS。']
  });

  add({
    id: 'fhrp', track: 'ccnp', t: 'HSRP／VRRP：閘道備援', min: 10, exam: 'ENCOR 3.3', lab: 'hsrp',
    hook: '公司總機有兩位接線生，對外只有一支號碼。一位請假，另一位馬上接，客戶完全沒感覺。',
    scene: {
      nodes: { pc: ['pc', -6.6, 0, 'PC\n閘道 10.1.10.1'], sw: ['switch', -2.4, 0, 'SW1'], r1: ['router', 2, -3, 'R1\n.2 priority 110'], r2: ['router', 2, 3, 'R2\n.3 priority 100'], net: ['cloud', 6.6, 0, '網際網路'] },
      links: 'pc-sw sw-r1 sw-r2 r1-net r2-net'
    },
    steps: [
      ['問題：閘道只能填一個', 'PC 的預設閘道只有一個 IP。那台路由器壞了，整個部門都斷線，即使旁邊還有另一台。', { off: ['r1'] }, [F('pc>sw>r1', '沒人接', 'r', { drop: true })]],
      ['兩台共用一個虛擬 IP', 'R1、R2 組成一組，共用 <b>虛擬 IP 10.1.10.1</b> 和虛擬 MAC。Priority 高的 R1 是 Active。', { off: [], tags: { r1: 'Active', r2: 'Standby' }, hi: ['r1'] }, [[F('r1>sw>r2', 'Hello 110', 'b'), F('r2>sw>r1', 'Hello 100', 'g')]]],
      ['平常走 Active', 'PC 用虛擬 MAC 送封包，由 R1 負責轉送。', { links: { 'sw-r1': 'hot', 'r1-net': 'hot' } }, [F('pc>sw>r1>net', '經由 R1', 'o')]],
      ['R1 故障，R2 接手', '超過 Hold time（HSRP 預設 10 秒）沒收到 Hello，R2 變成 Active，並送出 Gratuitous ARP 讓交換器更新 MAC 表。', { off: ['r1'], tags: { r2: 'Active' }, links: { 'sw-r1': 'down', 'r1-net': 'down', 'sw-r2': 'hot', 'r2-net': 'hot' } }, [F('r2>sw', 'Gratuitous ARP', 'p'), F('pc>sw>r2>net', '經由 R2', 'g')]],
      ['R1 回來了：要不要搶回來？', '設了 <b>preempt</b> 才會搶回 Active。HSRP 預設不搶，VRRP 預設會搶。建議加延遲，等路由協定收斂完再接手。', { off: [], tags: { r1: 'Active（preempt）', r2: 'Standby' }, links: { 'sw-r1': 'hot', 'r1-net': 'hot', 'sw-r2': 'up', 'r2-net': 'up' } }, [F('pc>sw>r1>net', '回到 R1', 'o')]]
    ],
    keys: ['HSRP：Cisco 專屬，Hello 3 秒／Hold 10 秒，priority 預設 100，preempt 預設關閉。', 'VRRP：開放標準，角色叫 Master／Backup，preempt 預設開啟。', 'HSRPv1 虛擬 MAC 0000.0c07.acXX；VRRP（IPv4）0000.5e00.01XX。', '搭配 <b>object tracking</b>：上行線路斷掉時降低 priority，讓另一台接手。', 'STP Root 與 HSRP Active 放在同一台，路徑最短。', 'Aruba 的 VSX 用 <b>Active Gateway</b>，兩台同時轉送，不分主備。'],
    cli: { ios: 'interface Vlan10\n ip address 10.1.10.2 255.255.255.0\n standby version 2\n standby 10 ip 10.1.10.1\n standby 10 priority 110\n standby 10 preempt delay minimum 60\n standby 10 track 1 decrement 20\nshow standby brief', cx: 'interface vlan 10\n    ip address 10.1.10.2/24\n    vrrp 10 address-family ipv4\n        address 10.1.10.1 primary\n        priority 110\n        no shutdown\nshow vrrp brief' },
    traps: ['只看下行、不追蹤上行：R1 的外線斷了卻還是 Active，流量變成黑洞。', '兩台都顯示 Active：Hello 在中間被擋掉，檢查 VLAN、trunk 或 ACL。']
  });

  add({
    id: 'nat', track: 'ccnp', t: 'NAT 與 PAT', min: 9, exam: 'CCNA v2.0：4.3／ENCOR 3.3', lab: 'nat',
    hook: '全公司共用一支對外電話號碼，靠分機號碼分辨是誰打的。PAT 就是用連接埠當分機。',
    scene: {
      nodes: { a: ['pc', -6.6, -2.6, 'A\n10.1.10.5'], b: ['pc', -6.6, 2.6, 'B\n10.1.10.6'], r: ['router', -1, 0, 'R1\n外部 203.0.113.2'], net: ['cloud', 3.4, 0, '網際網路'], s: ['server', 7.2, 0, '網站\n198.51.100.80'] },
      links: 'a-r b-r r-net net-s'
    },
    steps: [
      ['私有 IP 出不了網際網路', '10.x.x.x 在網際網路上沒有路由，伺服器就算收到也回不來。', {}, [F('a>r>net', '來源 10.1.10.5', 'r', { drop: true })]],
      ['PAT：換掉來源 IP 與連接埠', 'R1 把來源改成自己的公網 IP，並記錄對應的連接埠。', { hi: ['r'] }, [F('a>r', '10.1.10.5:50001', 'o'), F('r>net>s', '203.0.113.2:1024', 'g', { s: { tbl: { t: 'R1 NAT 轉換表', h: ['Inside local', 'Inside global'], r: [['10.1.10.5:50001', '203.0.113.2:1024']] } } })]],
      ['第二台也用同一個 IP', 'B 出去時用同一個公網 IP，但連接埠不同，所以分得出來。', { tbl: { t: 'R1 NAT 轉換表', h: ['Inside local', 'Inside global'], r: [['10.1.10.5:50001', '203.0.113.2:1024'], ['10.1.10.6:50001', '203.0.113.2:1025']] } }, [F('b>r', '10.1.10.6:50001', 'b'), F('r>net>s', '203.0.113.2:1025', 'g')]],
      ['回程：查表還原', '伺服器回到 203.0.113.2:1024，R1 查表後改回 10.1.10.5:50001。', { hi: ['r'] }, [F('s>net>r', '目的 :1024', 'g'), F('r>a', '目的 10.1.10.5', 'o')]],
      ['對外服務：靜態 NAT', '想讓外面連進來，要用靜態 NAT 或連接埠轉發，固定對應。記得同時用防火牆限制來源與連接埠。', { hi: ['b'], tags: { b: '對外網站' } }, [F('s>net>r', '目的 203.0.113.2:443', 'b'), F('r>b', '目的 10.1.10.6:443', 'o')]]
    ],
    keys: ['四個名詞：Inside local（內部真實）、Inside global（對外看到的）、Outside global（外部真實）、Outside local。', '<code>overload</code> 關鍵字才是 PAT。', '順序：inside → outside 是<b>先路由再 NAT</b>；outside → inside 是<b>先 NAT 再路由</b>。', 'NAT 不是資安機制，仍然需要防火牆或 ACL。'],
    cli: { ios: 'access-list 1 permit 10.1.10.0 0.0.0.255\ninterface GigabitEthernet0/0\n ip nat inside\ninterface GigabitEthernet0/1\n ip nat outside\nip nat inside source list 1 interface GigabitEthernet0/1 overload\nip nat inside source static tcp 10.1.10.6 443 203.0.113.2 443\nshow ip nat translations', cx: '! 園區型 AOS-CX 交換器一般不負責上網 NAT。\n! 建議由邊界防火牆、路由器或 Aruba Gateway 處理。' },
    traps: ['忘了標 <code>ip nat inside</code>／<code>outside</code>，轉換表永遠是空的。', 'VPN 流量也被 NAT，導致通道不通。要在 ACL 先排除 VPN 網段。']
  });

  add({
    id: 'mcast', track: 'ccnp', t: '群播 Multicast', min: 12, exam: 'ENCOR 3.3',
    hook: '電視台不會為每位觀眾各播一次。訊號只送一份，在需要分岔的地方才複製。',
    scene: {
      nodes: { s: ['server', -7, 0, '影像來源\n10.1.1.10'], r1: ['router', -3, 0, 'R1'], rp: ['router', 0.6, -3.2, 'RP'], r2: ['router', 1.6, 2, 'R2'], a: ['pc', 7, -2.6, 'A 想看'], b: ['pc', 7, 0.6, 'B 不看'], c: ['pc', 7, 3.8, 'C 想看'], },
      links: 's-r1 r1-rp r1-r2 rp-r2 r2-a r2-b r2-c'
    },
    steps: [
      ['單播：每人一份，浪費頻寬', '3 個人看就送 3 份一樣的影像，來源端的線路先塞爆。', {}, [[F('s>r1>r2>a', '第 1 份', 'r'), F('s>r1>r2>c', '第 2 份', 'r', { at: 0.5 })]]],
      ['接收者用 IGMP 舉手', '想看的 A、C 送出 <b>IGMP Join</b>：「我要加入 239.1.1.1」。交換器用 IGMP snooping 記住哪些埠要。', { hi: ['a', 'c'] }, [[F('a>r2', 'IGMP Join', 'b'), F('c>r2', 'IGMP Join', 'b')]]],
      ['PIM Join 走向 RP', 'R2 還不知道來源在哪，先往大家約好的集合點 <b>RP</b> 建立共享樹 <b>(*,G)</b>。', { hi: ['rp'], links: { 'rp-r2': 'hot' } }, [F('r2>rp', 'PIM Join (*,G)', 'p')]],
      ['來源經由 RP 送達', '來源端的 R1 把封包包在 <b>Register</b> 裡送給 RP，RP 沿共享樹送到 R2，只在分岔處複製。', { links: { 'r1-rp': 'hot' } }, [F('s>r1>rp>r2', '影像 1 份', 'o'), [F('r2>a', '複製', 'o'), F('r2>c', '複製', 'o')]]],
      ['切換到最短路徑樹 (S,G)', 'R2 收到後知道來源 IP，直接向來源方向送 <b>(S,G) Join</b>，不再繞道 RP。', { links: { 'r1-rp': 'up', 'rp-r2': 'up', 'r1-r2': 'hot' } }, [F('r2>r1', 'PIM Join (S,G)', 'p'), F('s>r1>r2', '影像 1 份', 'o'), [F('r2>a', '複製', 'o'), F('r2>c', '複製', 'o')]]]
    ],
    keys: ['群播位址 224.0.0.0/4；239.0.0.0/8 是組織內部使用；232.0.0.0/8 給 SSM。', '<b>RPF 檢查</b>：封包必須從「回到來源的最佳路徑」那個介面進來，否則丟掉。', 'IGMPv2 指定群組，<b>IGMPv3 可以指定來源</b>，是 SSM 的必要條件；SSM 不需要 RP。', 'RP 指定方式：靜態、Auto-RP、BSR；MSDP 讓不同 RP 交換來源資訊（Anycast RP）。', '雙向 PIM（Bidir）只用共享樹，適合多對多。'],
    cli: { ios: 'ip multicast-routing distributed\nip pim rp-address 10.255.255.1\ninterface Vlan10\n ip pim sparse-mode\nshow ip mroute\nshow ip pim neighbor\nshow ip igmp groups\nshow ip rpf 10.1.1.10', cx: 'router pim\n    enable\n    rp-address 10.255.255.1\ninterface vlan 10\n    ip pim-sparse enable\n    ip igmp enable\nshow ip mroute' },
    traps: ['路徑上有一個介面沒開 PIM，RPF 就會失敗。', '32 個群播 IP 會對應到同一個群播 MAC，挑位址時避免與 224.0.0.x 對應的位址。']
  });

  add({
    id: 'qos', track: 'ccnp', t: 'QoS：塞車時誰先走', min: 11, exam: 'ENCOR 1.4',
    hook: '塞車時，救護車走專用道，公車有公車道，其他車慢慢排。QoS 不會讓路變寬，只決定誰先走。',
    scene: {
      nodes: { v: ['phone', -6.8, -3, '語音'], d: ['pc', -6.8, 0.2, '業務系統'], g: ['laptop', -6.8, 3.4, '下載更新'], sw: ['switch', -2, 0.2, '交換器\n標記'], r: ['router', 2.4, 0.2, 'WAN 路由器\n100M'], w: ['cloud', 6.8, 0.2, 'WAN'] },
      links: 'v-sw d-sw g-sw sw-r r-w'
    },
    steps: [
      ['沒有 QoS：先到先走', '大量下載塞滿佇列，語音封包被卡住或丟掉，通話斷斷續續。', { links: { 'r-w': 'hot' } }, [[F('g>sw>r>w', '下載', 'r'), F('g>sw>r>w', '下載', 'r', { at: 0.35 }), F('v>sw>r', '語音被丟', 'o', { at: 0.7, drop: true })]]],
      ['第一步：分類與標記', '越靠近來源越好。語音標 <b>EF（DSCP 46）</b>，業務標 AF31（26），其他是 0。', { hi: ['sw'], links: { 'r-w': 'up' } }, [[F('v>sw', 'EF 46', 'o'), F('d>sw', 'AF31 26', 'b'), F('g>sw', 'BE 0', 'w')]]],
      ['第二步：LLQ 排隊', '語音進<b>優先佇列</b>，永遠先送，但有上限避免餓死別人。業務用 CBWFQ 保證頻寬，其他用剩下的。', { hi: ['r'] }, [[F('v>sw>r>w', '優先', 'o'), F('d>sw>r>w', '保證 30%', 'b', { at: 0.6 }), F('g>sw>r>w', '剩下的', 'w', { at: 1.2 })]]],
      ['Policing：超速就開罰單', '超過速率的封包直接<b>丟掉或降級標記</b>。不緩衝，常用在進入方向。', {}, [[F('g>sw>r', '符合速率', 'g'), F('g>sw>r', '超速丟棄', 'r', { at: 0.6, drop: true })]]],
      ['Shaping：超速先排隊', '超過速率的封包先<b>放進緩衝</b>慢慢送，線路平順但會增加延遲。只能用在送出方向。', { tags: { r: 'Shape 100M' } }, [[F('g>sw>r>w', '1', 'g'), F('g>sw>r>w', '2（稍後）', 'g', { at: 1 }), F('g>sw>r>w', '3（稍後）', 'g', { at: 2 })]]]
    ],
    keys: ['流程：分類 → 標記 → 排隊 → 擁塞避免（WRED）→ Policing／Shaping。', 'DSCP 6 bits；EF=46、CS3=24；AFxy = 8x + 2y，例如 AF41 = 34。', '語音目標：單向延遲 ≤150 ms、抖動 ≤30 ms、丟包 ≤1%。', 'MQC 三步：<code>class-map</code> → <code>policy-map</code> → <code>service-policy</code>。', '信任邊界（trust boundary）放在 IP 電話或接入交換器。'],
    cli: { ios: 'class-map match-any VOICE\n match dscp ef\nclass-map match-any BIZ\n match dscp af31\npolicy-map WAN-OUT\n class VOICE\n  priority percent 20\n class BIZ\n  bandwidth percent 30\n class class-default\n  fair-queue\ninterface GigabitEthernet0/1\n service-policy output WAN-OUT\nshow policy-map interface GigabitEthernet0/1', cx: 'qos trust dscp\ninterface 1/1/1\n    qos trust dscp\nshow qos trust\nshow interface 1/1/1 queues' },
    traps: ['以為 QoS 會增加頻寬。平均使用率長期 90% 應該加大線路。', '電信商只賣 100M，介面卻是 1G：路由器不知道要塞車。要先 shape 到 100M，再在裡面排隊。']
  });

  add({
    id: 'vpn', track: 'ccnp', t: 'VRF、GRE 與 IPsec', min: 12, exam: 'ENCOR 2.2',
    hook: 'GRE 像一條透明管子，什麼都能裝，但外面看得一清二楚。IPsec 像保險箱，安全但規矩多。把箱子放進管子，兩個優點都有。',
    scene: {
      nodes: { a: ['pc', -7.4, 0, '台北 PC\n10.1.0.5'], r1: ['router', -3.6, 0, 'R1'], net: ['cloud', 0, 1.6, '網際網路'], r2: ['router', 3.6, 0, 'R2'], b: ['server', 7.4, 0, '高雄伺服器\n10.2.0.10'] },
      links: 'a-r1 r1-net net-r2 r2-b r1~r2'
    },
    steps: [
      ['公網看不懂私有 IP', '台北要連高雄，中間是網際網路，私有位址無法直接通過。', { links: { '*arc': 'hide' } }, [F('a>r1>net', '10.1.0.5 → 10.2.0.10', 'r', { drop: true })]],
      ['GRE：外面再包一層 IP', '新的外層 IP 是兩端的公網位址。GRE 是 IP 協定 47，可載<b>群播與路由協定</b>，但<b>完全沒有加密</b>。', { links: { '*arc': 'up' }, tags: { r1: 'Tunnel0', r2: 'Tunnel0' } }, [F('a>r1', '原始封包', 'g', { L: ['IP', 'DATA'] }), F('r1>net>r2', '外層 IP + GRE', 'p', { L: ['IP2', 'GRE', 'IP', 'DATA'] }), F('r2>b', '原始封包', 'g', { L: ['IP', 'DATA'] })]],
      ['IKE：先談好鑰匙', 'IKEv2 用 UDP 500（遇到 NAT 改用 4500）。IKE_SA_INIT 協商加密與 DH 交換，IKE_AUTH 驗證身分並建立第一條 IPsec SA。', { hi: ['r1', 'r2'] }, [F('r1>net>r2', 'IKE_SA_INIT', 'y'), F('r2>net>r1', 'IKE_AUTH', 'y')]],
      ['ESP：加密後再送', 'ESP（協定 50）提供加密與完整性。駭客攔到也只看到亂碼。', { links: { '*arc': 'good' } }, [F('r1>net>r2', 'ESP 加密', 'r', { L: ['IP2', 'ESP', 'GRE', 'IP', 'DATA'] })]],
      ['VRF：一台路由器變多台', 'VRF 讓同一台設備有<b>多張獨立路由表</b>。訪客與公司都用 10.1.0.0/24 也不會衝突。', { tags: { r1: 'VRF 公司 / 訪客' }, tbl: { t: 'R1 的兩張路由表', h: ['VRF', '目的', '走向'], r: [['CORP', '10.2.0.0/24', 'Tunnel0'], ['GUEST', '0.0.0.0/0', '網際網路']] } }, [[F('a>r1', 'CORP', 'g'), F('a>r1', 'GUEST', 'b', { at: 0.7 })]]]
    ],
    keys: ['GRE 額外負擔 24 bytes（20 外層 IP + 4 GRE），記得調整 MTU 與 <code>ip tcp adjust-mss</code>。', 'ESP = 協定 50（加密 + 完整性）；AH = 協定 51（只有完整性，無法穿越 NAT）。', '現代做法：Tunnel 介面加 <code>tunnel protection ipsec profile</code>，不用舊的 crypto map。', 'VRF-Lite 用在單一設備或逐跳延伸；電信級用 MPLS L3VPN。'],
    cli: { ios: 'vrf definition GUEST\n address-family ipv4\n exit-address-family\ncrypto ikev2 keyring KR\n peer HQ\n  address 203.0.113.2\n  pre-shared-key <請自訂強式金鑰>\ncrypto ikev2 profile IKEP\n match identity remote address 203.0.113.2 255.255.255.255\n authentication remote pre-share\n authentication local pre-share\n keyring local KR\ncrypto ipsec transform-set TS esp-gcm 256\n mode transport\ncrypto ipsec profile PROF\n set transform-set TS\n set ikev2-profile IKEP\ninterface Tunnel0\n ip address 172.16.0.1 255.255.255.252\n ip mtu 1400\n ip tcp adjust-mss 1360\n tunnel source GigabitEthernet0/1\n tunnel destination 203.0.113.2\n tunnel protection ipsec profile PROF\nshow crypto ikev2 sa\nshow crypto ipsec sa', cx: 'vrf GUEST\ninterface 1/1/5\n    vrf attach GUEST\n    ip address 10.9.0.1/24\nshow ip route vrf GUEST' },
    traps: ['Tunnel 的目的位址又從 Tunnel 本身學到，造成<b>遞迴路由</b>，Tunnel 一直 up/down。', '介面加入 VRF 時，<b>原本的 IP 會被清掉</b>，要重設。', '小封包會通、大檔案卡住，通常是 MTU／MSS 問題。']
  });

  add({
    id: 'sec', track: 'ccnp', t: 'ACL、CoPP 與 AAA', min: 13, exam: 'ENCOR 5.1、5.2', lab: 'acl',
    hook: 'ACL 是門口的訪客名單，警衛從第一行往下看，看到符合的就照辦，後面不再看。名單最後有一行隱形字：「其他人一律不准進」。',
    scene: {
      nodes: { u: ['pc', -7, -2.6, '員工\n10.1.10.5'], g: ['laptop', -7, 2.8, '訪客\n10.1.20.5'], r: ['core', -1.6, 0, 'L3 交換器'], f: ['fw', 2.8, 0, '防火牆'], s: ['server', 7, -2.6, '財務主機\n10.1.99.10'], t: ['brain', 7, 2.8, 'AAA 伺服器\nISE'] },
      links: 'u-r g-r r-f f-s f-t'
    },
    steps: [
      ['ACL 由上往下比對', '第一條符合就執行並停止。所以<b>具體的規則要放上面</b>。', { hi: ['r'], tbl: { t: 'ACL GUEST-IN', h: ['序', '動作', '來源', '目的'], r: [['10', 'deny', '10.1.20.0/24', '10.1.99.0/24'], ['20', 'permit', '10.1.20.0/24', 'any'], ['—', 'deny', 'any', 'any（隱含）']] } }, [F('g>r', '去財務主機：符合第 10 條', 'r', { drop: true }), F('g>r>f', '去外面：符合第 20 條', 'g')]],
      ['訪客被擋在財務主機外', '符合第 10 條，丟棄。延伸型 ACL 盡量放在<b>靠近來源</b>的地方，早丟早省頻寬。', {}, [F('g>r', '→ 10.1.99.10', 'r', { drop: true }), F('u>r>f>s', '員工可通行', 'g')]],
      ['CoPP：保護設備的大腦', '打向路由器自己（SSH、OSPF、ICMP）的封包由 CPU 處理。被灌爆時路由協定會斷。<b>CoPP</b> 限制這類流量的速率。', { tags: { r: 'CPU 保護中' }, tbl: null }, [[F('g>r', 'ICMP 洪水', 'r', { drop: true }), F('g>r', 'ICMP', 'r', { at: 0.3, drop: true }), F('u>r', 'SSH 正常', 'g', { at: 0.6 })]]],
      ['AAA：誰、能做什麼、做了什麼', 'Authentication 驗證身分、Authorization 給權限、Accounting 留紀錄。設備管理用 <b>TACACS+</b>（逐條指令授權），網路接入用 <b>RADIUS</b>。', { hi: ['t'], tags: { r: '' } }, [F('u>r', 'SSH 登入', 'o'), F('r>f>t', '這個人可以嗎？', 'b'), F('t>f>r', '可以，權限 15', 'g')]],
      ['802.1X：插上網路線也要驗證', '交換器在驗證前只放行 EAP。通過後 AAA 伺服器下發 VLAN、dACL 或 SGT。', { hi: ['u'] }, [F('u>r', 'EAP', 'o'), F('r>f>t', 'RADIUS Access-Request', 'b'), F('t>f>r', 'Access-Accept + VLAN 10', 'g'), F('u>r>f>s', '放行', 'g')]]
    ],
    keys: ['標準 ACL（1–99、1300–1999）只看來源，放靠近目的；延伸 ACL（100–199、2000–2699）放靠近來源。', '結尾有隱含的 <code>deny ip any any</code>。', 'TACACS+：TCP 49、整包加密、AAA 分開。RADIUS：UDP 1812／1813、只加密密碼。', 'MACsec（802.1AE）在 L2 逐段加密；TrustSec 用 SGT 標籤做群組政策。', '設備加固：只開 SSH、限制來源、關閉不用的服務、集中 AAA 並留本機備援帳號。'],
    cli: { ios: 'ip access-list extended GUEST-IN\n deny ip 10.1.20.0 0.0.0.255 10.1.99.0 0.0.0.255\n permit ip 10.1.20.0 0.0.0.255 any\ninterface Vlan20\n ip access-group GUEST-IN in\naaa new-model\ntacacs server ISE\n address ipv4 10.1.99.20\n key <請自訂強式金鑰>\naaa authentication login default group tacacs+ local\npolicy-map COPP\n class ICMP\n  police 32000 conform-action transmit exceed-action drop\ncontrol-plane\n service-policy input COPP\nshow ip access-lists', cx: 'access-list ip GUEST-IN\n    10 deny any 10.1.20.0/24 10.1.99.0/24 count\n    20 permit any 10.1.20.0/24 any\ninterface vlan 20\n    apply access-list ip GUEST-IN routed-in\nshow access-list hitcounts ip GUEST-IN interface vlan 20 routed-in' },
    traps: ['只寫 deny 沒寫 permit，隱含拒絕會把全部擋掉。', '遠端改 ACL 把自己鎖在外面。先設 <code>reload in 10</code>，確認沒問題再 <code>reload cancel</code>。', 'AAA 沒有設 <code>local</code> 備援，伺服器一掛，誰都登不進去。']
  });

  add({
    id: 'assure', track: 'ccnp', t: '監控：SPAN、NetFlow、IP SLA', min: 10, exam: 'ENCOR 4.1–4.4',
    hook: 'SPAN 是監視錄影，看得到每個畫面；NetFlow 是通話明細，知道誰打給誰、多久；IP SLA 是定時試打的測試電話。',
    scene: {
      nodes: { a: ['pc', -6.8, -2, 'A'], sw: ['switch', -2.2, 0, 'SW1'], r: ['router', 2.2, 0, 'R1'], w: ['laptop', -6.8, 3, 'Wireshark'], c: ['server', 2.2, 4, 'NetFlow\n收集器'], b: ['server', 6.8, 0, 'B'] },
      links: 'a-sw sw-r r-b w-sw r-c'
    },
    steps: [
      ['先看 Syslog 與 SNMP', 'Syslog 等級 0–7，<b>數字越小越嚴重</b>（0 Emergency、3 Error、7 Debug）。SNMPv3 支援認證與加密，v1、v2c 是明碼。', { hi: ['c'] }, [F('r>c', 'Syslog %OSPF-5-ADJCHG', 'y')]],
      ['SPAN：複製一份給分析器', '把某個埠或 VLAN 的流量複製到監看埠，用 Wireshark 看細節，正常流量不受影響。', { hi: ['w'] }, [[F('a>sw>r>b', '正常流量', 'o'), F('sw>w', '複製品', 'p', { at: 1 })]]],
      ['RSPAN 與 ERSPAN', '分析器在別台交換器用 <b>RSPAN</b>（專用 VLAN）；隔著 L3 網路用 <b>ERSPAN</b>（包在 GRE 裡）。', { hi: ['c'] }, [F('sw>r>c', 'ERSPAN（GRE）', 'p', { L: ['IP2', 'GRE', 'ETH', 'DATA'] })]],
      ['Flexible NetFlow：流量明細', '記錄來源、目的、連接埠、用量。設定三件事：<b>Record、Exporter、Monitor</b>，再套用到介面。', { tbl: { t: 'NetFlow 紀錄', h: ['來源', '目的', '埠', '用量'], r: [['A', 'B', '443', '1.2 GB'], ['C', 'B', '22', '3 MB']] } }, [F('a>sw>r>b', '流量', 'o'), F('r>c', '匯出 Flow', 'g')]],
      ['IP SLA：主動測試', 'R1 定時送測試封包量測延遲與可達性，搭配 <b>track</b> 就能在線路不通時自動切換路由。', { tbl: null, hi: ['r'] }, [F('r>b', 'SLA 探測', 'b'), F('b>r', '12 ms', 'g')]]
    ],
    keys: ['Flexible NetFlow：<code>match</code> 是關鍵欄位（決定一個 flow），<code>collect</code> 是附加資訊。', 'IP SLA 的 UDP jitter 測試需要對端設 <code>ip sla responder</code>。', '<b>條件式除錯</b> <code>debug condition interface</code> 可避免 debug 洗版。', 'Catalyst Center 提供健康分數、根因分析與 AI 分析；NETCONF 用 830 埠（SSH）、RESTCONF 用 HTTPS。', 'AOS-CX 的 <b>NAE</b> 可以在交換器上跑監控腳本，異常時自動收集資訊。'],
    cli: { ios: 'monitor session 1 source interface GigabitEthernet0/1\nmonitor session 1 destination interface GigabitEthernet0/10\nflow record FR\n match ipv4 source address\n match ipv4 destination address\n match transport destination-port\n collect counter bytes long\nflow exporter FE\n destination 10.1.99.30\n transport udp 2055\nflow monitor FM\n record FR\n exporter FE\ninterface GigabitEthernet0/1\n ip flow monitor FM input\nip sla 1\n icmp-echo 203.0.113.1\n frequency 5\nip sla schedule 1 life forever start-time now\ntrack 1 ip sla 1 reachability', cx: 'mirror session 1\n    source interface 1/1/1 both\n    destination interface 1/1/10\n    enable\nshow mirror 1\nlogging 10.1.99.30' },
    traps: ['在忙碌的正式設備上直接 <code>debug all</code>，可能讓設備當機。', 'SPAN 目的埠預設不再轉送一般流量，別拿使用中的埠來用。']
  });

  add({
    id: 'auto', track: 'ccnp', t: '自動化與 AI：用程式管網路', min: 13, exam: 'ENCOR 6.0',
    hook: '手動改 200 台交換器要兩個晚上，還會打錯字。寫一次程式，讓它改 200 台，每台都一樣。',
    scene: {
      nodes: { me: ['laptop', -6.8, 0, '你的程式'], c: ['brain', -1.4, 0, '控制器\nCatalyst Center'], s1: ['switch', 4.6, -3.4, 'SW1'], s2: ['switch', 5.6, 0, 'SW2'], s3: ['switch', 4.6, 3.4, 'SW3'] },
      links: 'me-c c-s1 c-s2 c-s3 me.s3'
    },
    steps: [
      ['北向與南向 API', '你的程式對控制器說話叫<b>北向</b>（REST API）；控制器對設備說話叫<b>南向</b>（NETCONF、CLI、SNMP）。', { links: { '*air': 'hide' } }, [F('me>c', 'REST（北向）', 'o'), [F('c>s1', '南向', 'b'), F('c>s2', '南向', 'b'), F('c>s3', '南向', 'b')]]],
      ['先登入，拿 Token', '第一次用帳密換 Token，之後每次請求都帶 Token。帳密請放在環境變數或密碼管理工具，<b>不要寫死在程式裡</b>。', { hi: ['c'] }, [F('me>c', 'POST /auth/token', 'o'), F('c>me', '200 + Token', 'g')]],
      ['HTTP 方法與狀態碼', 'GET 讀、POST 新增、PUT 整個取代、PATCH 部分修改、DELETE 刪除。', { tbl: { t: '常見狀態碼', h: ['碼', '意思'], r: [['200／201／204', '成功／已建立／成功無內容'], ['400', '格式錯誤'], ['401／403', '沒登入／沒權限'], ['404', '找不到'], ['500', '伺服器錯誤']] } }, [F('me>c', 'GET /devices', 'o'), F('c>me', '200 + JSON', 'g')]],
      ['RESTCONF 直接管設備', '設備用 <b>YANG</b> 模型描述設定長什麼樣子。RESTCONF 走 HTTPS，用 JSON 或 XML；NETCONF 走 SSH 830，只用 XML。', { tbl: null, links: { '*air': 'up' } }, [F('me>s3', 'PATCH interface', 'p'), F('s3>me', '204', 'g')]],
      ['Agentless 與 Agent', '<b>Ansible</b> 用 SSH 推送、不必裝 agent；Puppet、Chef 傳統上要裝 agent。EEM 則在設備本機反應事件，例如介面斷線時自動收集資訊。', { links: { '*air': 'hide' }, hi: ['me'] }, [[F('me>c>s1', 'Playbook', 'o'), F('me>c>s2', 'Playbook', 'o'), F('me>c>s3', 'Playbook', 'o')]]],
      ['AI 助手：建議要驗證', 'AI 可以解釋 log、產生設定草稿、比對異常。但它可能寫錯指令。流程是：<b>AI 起草 → 人審查 → 實驗室測試 → 正式變更</b>，而且不要貼上機密設定。', { hi: ['me'], tags: { me: '人審查後才送出' } }, [F('me>c', '已審查的變更', 'g')]]
    ],
    keys: ['JSON：鍵要用雙引號、最後一項不能有逗號、布林是小寫 <code>true</code>。', 'NETCONF 資料庫：running、candidate、startup；candidate 要 <code>commit</code> 才生效。', 'SD-WAN Manager 與 Catalyst Center 的 API 都是 HTTPS + JSON，但登入方式不同。', 'EEM applet：<code>event</code> 觸發、<code>action</code> 依標籤排序執行。', '自動化要做到<b>冪等</b>（idempotent）：跑十次和跑一次結果相同。'],
    cli: { ios: 'netconf-yang\nrestconf\nip http secure-server\nevent manager applet LINK-DOWN\n event syslog pattern "Interface GigabitEthernet0/1, changed state to down"\n action 1.0 cli command "enable"\n action 2.0 cli command "show interfaces GigabitEthernet0/1"\n action 3.0 syslog msg "Gi0/1 down, check cable"', cx: 'https-server rest access-mode read-write\nhttps-server vrf mgmt\nssh server vrf mgmt\nshow https-server', py: 'import os, requests\n\nurl = "https://10.1.99.1/restconf/data/ietf-interfaces:interfaces"\nresp = requests.get(\n    url,\n    headers={"Accept": "application/yang-data+json"},\n    auth=(os.environ["NET_USER"], os.environ["NET_PASS"]),\n    verify="/etc/ssl/certs/corp-ca.pem",  # 不要用 verify=False\n    timeout=10,\n)\nresp.raise_for_status()\nfor i in resp.json()["ietf-interfaces:interfaces"]["interface"]:\n    print(i["name"], i["enabled"])' },
    traps: ['401 是「你是誰？」（沒驗證），403 是「我知道你是誰，但不行」（沒權限）。', 'PUT 會整個取代。只想改描述卻用 PUT，其他設定可能被清掉。', '範例常見的 <code>verify=False</code> 會關掉憑證檢查，正式環境不要用。']
  });
}
