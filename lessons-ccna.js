'use strict';
/* 課程資料：CCNA 200-301 v2.0（2027-02-03 起）新增或加重的主題，以及資安公告判讀。來源列在每課的 src。 */
{
  const F = NL.F, add = l => NL.lessons.push(l);

  add({
    id: 'cable', track: 'ccna', t: '線路與介面健康：銅線、光纖、雙工', min: 11, exam: 'CCNA v2.0：1.1',
    hook: '兩個人用對講機，一個以為可以同時講話，另一個以為要輪流講。結果話一直被切斷。網路上這叫雙工不一致，燈是亮的，但就是很慢。',
    scene: {
      nodes: { p: ['pc', -6.8, 0, '電腦'], a: ['switch', -2.4, 0, 'SW1'], b: ['switch', 2.6, 0, 'SW2'], s: ['server', 7, 0, '伺服器'] },
      links: 'p-a a-b b-s'
    },
    steps: [
      ['先看介面狀態', '<code>show interfaces status</code> 一行就能分辨：<b>connected</b> 正常、<b>notconnect</b> 沒接好或對端關機、<b>disabled</b> 被人 shutdown、<b>err-disabled</b> 被保護機制關閉。', { hi: ['a'], tbl: { t: 'SW1 介面狀態', h: ['埠', '狀態', '先檢查'], r: [['Gi1/0/1', 'connected', '看錯誤計數'], ['Gi1/0/2', 'notconnect', '線、對端電源'], ['Gi1/0/3', 'err-disabled', 'log 裡的原因']] } }],
      ['雙工不一致：燈亮但很慢', '一端寫死全雙工，另一端自動協商。自動的那端收不到協商訊號，只好退回<b>半雙工</b>。流量一大就出錯。', { tbl: null, tags: { a: '寫死 100/Full', b: 'auto → Half' }, links: { 'a-b': 'block' } }, [[F('a>b', '全雙工：直接送', 'o'), F('b>a', '半雙工：撞到了', 'r', { drop: true })]]],
      ['計數器會說話', '全雙工那端看到 <b>CRC</b>，半雙工那端看到 <b>late collision</b>。兩邊對照，就能確定是雙工問題。只有 CRC 增加，比較像線材、接頭或干擾。', { tbl: { t: '錯誤計數怎麼看', h: ['計數', '常見原因'], r: [['CRC／input errors', '線材、接頭、干擾、雙工不一致'], ['late collision', '雙工不一致、線太長'], ['runts', '碰撞後的碎片'], ['giants', 'MTU 設定不一致'], ['output drops', '壅塞，不是線壞']] } }],
      ['銅線：等級決定速度與距離', 'Cat5e 可跑 1 Gb/s 到 100 公尺；Cat6 跑 10 Gb/s 只到約 55 公尺；<b>Cat6A</b> 才能把 10 Gb/s 拉到 100 公尺。', { links: { 'a-b': 'up' }, tags: { a: '', b: '' }, tbl: { t: '銅線', h: ['線材', '1 Gb/s', '10 Gb/s'], r: [['Cat5e', '100 m', '不保證'], ['Cat6', '100 m', '約 55 m'], ['Cat6A', '100 m', '100 m']] } }, [F('p>a', '1 Gb/s', 'g')]],
      ['光纖：兩端要同一種', '<b>多模</b>（SR）跑大樓內，<b>單模</b>（LR）跑大樓間。兩端光模組的波長、速率與光纖類型必須相同。收光功率要落在規格範圍內：太弱會斷，太強也會出錯。', { tbl: { t: '10G 光模組', h: ['類型', '光纖', '距離'], r: [['SR', '多模 OM3／OM4', '300／400 m'], ['LR', '單模 OS2', '10 km']] }, links: { 'a-b': 'good' } }, [F('a>b', 'Tx → Rx', 'g'), F('b>a', 'Tx → Rx', 'g')]],
      ['換線之前先隔離', '一次只換一樣：換到好的埠 → 換好的線 → 換好的光模組。每換一次就<b>清除計數器</b>再觀察，不然會被舊的數字誤導。', { tbl: null, hi: ['a', 'b'] }, [F('p>a>b>s', '清除後重測', 'g')]]
    ],
    keys: ['兩端設定要一致：都 auto，或都寫死同樣的速率與雙工。1000BASE-T 一定要自動協商。', '現在的交換器有 Auto-MDIX，直通線與跳線都能用。', '光纖要<b>交叉</b>：這端的 Tx 接對端的 Rx。沒亮先對調兩芯試試。', '<code>show interfaces transceiver</code> 可以看收發光功率（dBm）。', '<code>test cable-diagnostics tdr</code> 能估計銅線斷在幾公尺處，測試時該埠會短暫中斷。', '清除計數器：<code>clear counters</code>，再用 <code>show interfaces counters errors</code> 觀察。'],
    cli: { ios: 'show interfaces status\nshow interfaces GigabitEthernet1/0/1\nshow interfaces counters errors\nclear counters GigabitEthernet1/0/1\nshow interfaces TenGigabitEthernet1/1/1 transceiver detail\ntest cable-diagnostics tdr interface GigabitEthernet1/0/1\nshow cable-diagnostics tdr interface GigabitEthernet1/0/1\ninterface GigabitEthernet1/0/1\n speed auto\n duplex auto', cx: 'show interface brief\nshow interface 1/1/1\nshow interface error-statistics\nshow interface 1/1/49 transceiver detail\nclear interface 1/1/1 statistics' },
    traps: ['看到燈亮就認定線沒問題，沒有看錯誤計數。', '只在一端把速率寫死，另一端留 auto。', '計數器是從開機累積的，沒清除就拿來判斷現在的狀況。', '把 output drops 當成線材故障去換線，其實是頻寬不夠。'],
    src: ['x-ccna', 'c-duplex', 'c-intf']
  });

  add({
    id: 'edge', track: 'ccna', t: '接電話、AP、虛擬主機：邊緣埠怎麼設', min: 10, exam: 'CCNA v2.0：2.1、2.2',
    hook: '同樣是門，家門、電梯門和倉庫門的設計不一樣。交換器的埠也要看後面接的是誰。',
    scene: {
      nodes: { s: ['switch', 0, -1, '接入交換器'], pc: ['pc', -6.6, -2.6, '桌機'], ph: ['phone', -6.6, 1.6, 'IP 電話'], ap: ['ap', -1.6, 4, 'AP'], vm: ['server', 6.6, -2.6, '虛擬主機'], pr: ['bar', 4.4, 3.2, '印表機', { arg: [1.4, 's'], scale: 0.7 }] },
      links: 's-pc s-ph s-ap s-vm s-pr'
    },
    steps: [
      ['桌機與印表機：access 埠', '只屬於一個 VLAN，訊框不帶標籤。加上 <b>PortFast</b> 與 <b>BPDU Guard</b>：接上就能用，有人誤接交換器就關閉。', { hi: ['pc', 'pr'], tags: { pc: 'VLAN 10', pr: 'VLAN 40' } }, [[F('pc>s', '不帶標籤', 'g'), F('pr>s', '不帶標籤', 'g')]]],
      ['IP 電話：一個埠兩個 VLAN', '電腦串在電話後面，共用一條線。語音走 <b>Voice VLAN</b>（帶標籤），電腦走 access VLAN（不帶標籤）。電話靠 CDP 或 LLDP-MED 得知 Voice VLAN。', { hi: ['ph'], tags: { ph: 'Voice 100＋Data 10' } }, [[F('ph>s', '語音：標籤 100', 'o', { L: ['ETH', 'TAG', 'DATA'] }), F('ph>s', '電腦：無標籤', 'b', { at: 0.3 })]]],
      ['AP：看流量在哪裡轉送', '流量全部回到控制器（<b>集中轉送</b>）時，AP 埠用 access 就夠了。流量在現場轉送（<b>FlexConnect、Meraki、AOS 10 bridge</b>）時，埠要設 <b>trunk</b>，放行每個 SSID 的 VLAN。', { hi: ['ap'], tags: { ap: '本地轉送 → trunk' } }, [F('ap>s', '員工 VLAN 10', 'g', { L: ['ETH', 'TAG', 'DATA'] }), F('ap>s', '訪客 VLAN 30', 'y', { L: ['ETH', 'TAG', 'DATA'] })]],
      ['虛擬主機：一條線載很多台 VM', '每台 VM 可能在不同 VLAN，所以用 <b>trunk</b>，只放行需要的 VLAN。主機是終端，不會形成迴圈，要用 <code>portfast trunk</code> 才不會每次重開機都等 30 秒。', { hi: ['vm'], tags: { vm: 'trunk 10,20,30' } }, [[F('vm>s', 'VM-A：VLAN 10', 'g', { L: ['ETH', 'TAG', 'DATA'] }), F('vm>s', 'VM-B：VLAN 20', 'b', { at: 0.3, L: ['ETH', 'TAG', 'DATA'] })]]],
      ['供電：先算再接', 'AP、電話、攝影機都靠 PoE。接新 AP 前先看它要多少瓦、這台交換器<b>還剩多少</b>。Wi-Fi 6E／7 的 AP 常需要 30 W 以上。', { hi: ['ap', 'ph'], tags: { ap: '30 W', ph: '7 W', vm: '' }, tbl: { t: 'PoE 預算', h: ['項目', '瓦數'], r: [['交換器總預算', '370 W'], ['已使用', '310 W'], ['還能再接的 30 W AP', '2 台']] } }, [[F('s>ap', '電力', 'y'), F('s>ph', '電力', 'y')]]]
    ],
    keys: ['預設拒絕：用不到的埠放進沒人用的 VLAN 並 shutdown。', '虛擬主機要不要 LACP 由<b>兩端共同</b>決定。主機端用雙網卡各自獨立時，交換器<b>不可以</b>綁 EtherChannel。', 'Trunk 一律寫明允許的 VLAN，不要用預設的「全部」。', '用 <code>show cdp neighbors detail</code> 或 <code>show lldp neighbors detail</code> 核對文件和實際接線是否一致。', '<code>show power inline</code> 看每個埠與剩餘的 PoE。'],
    cli: { ios: 'interface GigabitEthernet1/0/5\n description PHONE+PC\n switchport mode access\n switchport access vlan 10\n switchport voice vlan 100\n spanning-tree portfast\n spanning-tree bpduguard enable\ninterface GigabitEthernet1/0/20\n description AP-LOCAL-SWITCHING\n switchport mode trunk\n switchport trunk native vlan 50\n switchport trunk allowed vlan 10,30,50\n spanning-tree portfast trunk\ninterface TenGigabitEthernet1/1/1\n description HYPERVISOR-1\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30\n spanning-tree portfast trunk\nshow power inline\nshow lldp neighbors detail', cx: 'vlan 100\n    voice\ninterface 1/1/5\n    description PHONE+PC\n    no routing\n    vlan trunk native 10\n    vlan trunk allowed 10,100\n    spanning-tree port-type admin-edge\n    spanning-tree bpdu-guard\ninterface 1/1/20\n    description AP-BRIDGED\n    no routing\n    vlan trunk native 50\n    vlan trunk allowed 10,30,50\nshow power-over-ethernet brief' },
    traps: ['AP 改成本地轉送，交換器卻還是 access 埠。SSID 看得到，用戶拿不到 IP。', '交換器設了 LACP，虛擬主機沒有設，網路時好時壞。', '在接交換器的埠開 PortFast，拔插時可能短暫形成迴圈。'],
    src: ['x-ccna', 'c-voice', 'x-encor']
  });

  add({
    id: 'client', track: 'ccna', t: '用戶說不能上網：三種電腦的排錯', min: 12, exam: 'CCNA v2.0：1.3、1.4、1.6、1.7',
    hook: '醫生不會一見面就開刀，先量體溫、血壓。用戶說「不能上網」時，也先量四個數字：IP、遮罩、閘道、DNS。',
    scene: {
      nodes: { w: ['pc', -6.8, -3, 'Windows'], m: ['laptop', -6.8, 0.4, 'macOS'], l: ['laptop', -6.8, 3.8, 'Linux'], s: ['core', -1, 0.4, '閘道\n10.1.10.1'], d: ['server', 4.4, -2.6, 'DHCP／DNS'], n: ['cloud', 5.6, 2.4, '網際網路'] },
      links: 'w-s m-s l-s s-d s-n'
    },
    steps: [
      ['第一步：看拿到什麼 IP', '<b>169.254.x.x</b> 代表沒有收到 DHCP 回應，往 VLAN、relay、位址池查。有正常 IP 再往下。', { hi: ['w'], tags: { w: '169.254.7.9' } }, [F('w>s', 'Discover', 'o'), F('s>d', '沒有轉送？', 'r', { drop: true })]],
      ['第二步：ping 閘道', '通了，表示這一段的線路、VLAN 與無線都正常。不通就查 VLAN、ARP 與無線驗證。注意有些設備會擋 ping，所以也要看 ARP 表。', { tags: { w: '10.1.10.5' } }, [F('w>s', 'ping 閘道', 'o'), F('s>w', '回應', 'g')]],
      ['第三步：ping 外面的 IP', '閘道通、外面不通，問題在路由、NAT 或防火牆。用 <code>tracert</code>／<code>traceroute</code> 找出停在哪一跳。', { hi: ['n'] }, [F('w>s>n', 'ping 外部 IP', 'o'), F('n>s>w', '回應', 'g')]],
      ['第四步：查名稱', 'IP 通、網址不通，就是 DNS。用 <code>nslookup</code> 指定另一台 DNS 再查一次，就知道是伺服器還是用戶端的問題。', { hi: ['d'] }, [F('w>s>d', 'www 是多少？', 'b'), F('d>s>w', '沒有回應', 'r', { drop: true })]],
      ['三種系統，問同樣的問題', '指令不同，但要看的東西一樣。記不得時，下面的「實際指令」可以切換系統。', { hi: ['w', 'm', 'l'], tbl: { t: '看 IP 設定', h: ['系統', '指令'], r: [['Windows', 'ipconfig /all'], ['macOS', 'ifconfig、networksetup'], ['Linux', 'ip addr、ip route']] } }, [[F('w>s', '', 'o'), F('m>s', '', 'b'), F('l>s', '', 'g')]]],
      ['無線再多看三項', '<b>SSID 對不對、安全模式合不合、訊號夠不夠</b>。舊筆電連不上純 WPA3，或存了舊密碼，畫面都只會顯示「無法連線」。', { tbl: null, hi: ['m'], tags: { w: '', m: 'RSSI −82 dBm' } }, [F('m>s', '重傳', 'y', { drop: true })]]
    ],
    keys: ['問三個問題縮小範圍：<b>只有你，還是大家？什麼時候開始？改過什麼？</b>', '遮罩設錯的症狀：同網段部分設備連得到、部分連不到。', 'IPv6 的 Link-local（fe80::）一定會有，不代表 IPv6 正常。要看有沒有 Global 位址與預設路由。', '<b>Modified EUI-64</b>：把 48 位元 MAC 從中間切開，插入 <code>FFFE</code>，再把第 7 個位元反轉。', 'DHCP 伺服器在 IOS 上時，用 <code>show ip dhcp binding</code>、<code>show ip dhcp pool</code>、<code>show ip dhcp conflict</code> 檢查。'],
    cli: {
      win: 'ipconfig /all\nipconfig /release\nipconfig /renew\nipconfig /flushdns\nping 10.1.10.1\ntracert -d 203.0.113.80\nnslookup www.example.com 10.1.99.53\narp -a\nroute print\nnetsh wlan show interfaces\nTest-NetConnection www.example.com -Port 443',
      mac: 'ifconfig en0\nipconfig getpacket en0\nnetworksetup -getinfo Wi-Fi\nnetstat -rn\nping -c 4 10.1.10.1\ntraceroute -n 203.0.113.80\nscutil --dns\nnslookup www.example.com 10.1.99.53\nsudo wdutil info',
      lin: 'ip addr show\nip route show\nip neigh show\nping -c 4 10.1.10.1\ntraceroute -n 203.0.113.80\nresolvectl status\ndig www.example.com @10.1.99.53\nnmcli device show\niw dev wlan0 link',
      ios: 'show ip dhcp binding\nshow ip dhcp pool\nshow ip dhcp conflict\nshow ip arp 10.1.10.5\nshow mac address-table interface GigabitEthernet1/0/5\nshow interfaces Vlan10\nshow running-config interface Vlan10'
    },
    traps: ['一開始就重設網卡，把線索清掉了。先截圖，再動手。', '看到 ping 閘道失敗就斷定斷線，其實是防火牆擋 ICMP。', '用戶開著 VPN，DNS 與路由都被改寫，查了半天查錯方向。'],
    src: ['x-ccna', 'x-wlcor']
  });

  add({
    id: 'dnsrec', track: 'ccna', t: 'DNS 記錄：A、AAAA、CNAME、MX、NS、PTR', min: 9, exam: 'CCNA v2.0：4.4',
    hook: '電話簿不只有電話號碼，還寫著「收包裹請找管理室」、「這本簿子由誰負責」。DNS 也有好幾種記錄，各回答不同的問題。',
    scene: {
      nodes: { u: ['laptop', -6.8, 0, '用戶'], r: ['server', -2.2, 0, '公司 DNS\n（遞迴）'], a: ['server', 3, -2.8, '權威 DNS\nexample.com'], w: ['server', 7, 0.4, '網站\n203.0.113.80'], m: ['server', 3, 3.4, '郵件主機\n203.0.113.25'] },
      links: 'u-r r-a u~w r-m'
    },
    steps: [
      ['A 與 AAAA：名稱變位址', '<b>A</b> 回答 IPv4，<b>AAAA</b> 回答 IPv6。作業系統通常兩個都問。AAAA 設錯時，用戶會覺得「先卡一下才開」。', { hi: ['a'], tbl: { t: 'example.com 的記錄', h: ['名稱', '類型', '內容'], r: [['www', 'A', '203.0.113.80'], ['www', 'AAAA', '2001:db8::80']] } }, [F('u>r>a', 'www 的 A？', 'b'), F('a>r>u', '203.0.113.80', 'g'), F('u~w', '開始連線', 'o')]],
      ['CNAME：這是別名，去問本名', '<b>CNAME</b> 指向另一個名稱，而不是 IP。常用在 CDN。同一個名稱有了 CNAME，就<b>不能</b>再有其他記錄，所以網域本身（example.com）不能用 CNAME。', { tbl: { t: 'example.com 的記錄', h: ['名稱', '類型', '內容'], r: [['shop', 'CNAME', 'www.example.com'], ['www', 'A', '203.0.113.80']] } }, [F('u>r>a', 'shop？', 'b'), F('a>r>u', '去問 www', 'y')]],
      ['MX：信要寄到哪裡', '<b>MX</b> 指出收信主機，數字<b>越小越優先</b>。MX 要指向有 A 記錄的名稱，不能直接寫 IP，也不該指向 CNAME。', { hi: ['m'], tbl: { t: 'example.com 的記錄', h: ['名稱', '類型', '內容'], r: [['@', 'MX', '10 mail.example.com'], ['@', 'MX', '20 backup.example.com'], ['mail', 'A', '203.0.113.25']] } }, [F('r>a', 'MX？', 'b'), F('a>r', '10 mail', 'g'), F('r>m', '寄信', 'o')]],
      ['NS：誰負責這個網域', '<b>NS</b> 列出權威伺服器。NS 設錯，整個網域都查不到，影響比單一筆記錄大得多。', { hi: ['a'], tbl: { t: 'example.com 的記錄', h: ['名稱', '類型', '內容'], r: [['@', 'NS', 'ns1.example.com'], ['@', 'NS', 'ns2.example.com']] } }, [F('r>a', '誰負責？', 'b'), F('a>r', 'ns1、ns2', 'g')]],
      ['PTR：從 IP 反查名稱', '<b>PTR</b> 放在反向區域（<code>in-addr.arpa</code>）。很多收信伺服器會檢查寄件 IP 有沒有 PTR，沒有就當成垃圾信。', { hi: ['m'], tbl: { t: '反向區域', h: ['名稱', '類型', '內容'], r: [['25.113.0.203.in-addr.arpa', 'PTR', 'mail.example.com']] } }, [F('r>a', '203.0.113.25 是誰？', 'b'), F('a>r', 'mail.example.com', 'g')]]
    ],
    keys: ['查詢走 UDP 53；回應太大或做區域傳送時改用 TCP 53。防火牆兩個都要開。', '<b>TTL</b> 決定別人記住舊答案多久。換 IP 前一天先把 TTL 調低。', '<b>NXDOMAIN</b> 是「沒有這個名稱」；<b>SERVFAIL</b> 是「伺服器處理失敗」；<b>逾時</b>通常是網路或防火牆。', '網站打不開：查 A、AAAA、CNAME。收不到信：查 MX 與它指到的 A。寄出去變垃圾信：查 PTR。', '先問公司 DNS，再直接問權威 DNS。答案不同，就是快取還沒更新。'],
    cli: { win: 'nslookup www.example.com\nnslookup -type=aaaa www.example.com\nnslookup -type=cname shop.example.com\nnslookup -type=mx example.com\nnslookup -type=ns example.com\nnslookup 203.0.113.25\nipconfig /displaydns', lin: 'dig www.example.com A\ndig www.example.com AAAA\ndig example.com MX\ndig example.com NS\ndig -x 203.0.113.25\ndig www.example.com @ns1.example.com +norecurse\ndig www.example.com +trace', ios: 'ip domain lookup\nip name-server 10.1.99.53\nip domain name corp.example.com\nshow hosts\nping www.example.com' },
    traps: ['改了 A 記錄馬上測試，看到舊 IP 就以為沒改成功。那是快取。', '把 MX 直接指到 IP 位址。', '搬移網站只改 A，忘了 AAAA 還指著舊主機，只有部分用戶打不開。'],
    src: ['x-ccna', 'r-dns', 'r-dnserr']
  });

  add({
    id: 'mgmt', track: 'ccna', t: '設備登入與檔案：AAA、SSH、SCP', min: 11, exam: 'CCNA v2.0：4.1、4.2', lab: 'aaa',
    hook: '公司大門用員工證，不會每扇門各配一把鑰匙。離職時停掉一張卡就好。設備登入也應該集中管理，再留一把備用鑰匙放保險箱。',
    scene: {
      nodes: { e: ['laptop', -6.8, 0, '工程師'], s: ['switch', -1.4, 0, 'SW1'], t: ['brain', 4.6, -2.8, 'TACACS+\n伺服器'], f: ['server', 4.6, 2.8, '檔案伺服器'] },
      links: 'e-s s-t s-f'
    },
    steps: [
      ['集中驗證：問 TACACS+', '工程師用 SSH 登入，交換器把帳號送去 <b>TACACS+</b> 問。它能逐條指令授權，也會記錄誰做了什麼。', { hi: ['t'] }, [F('e>s', 'SSH 登入', 'o'), F('s>t', '這個人可以嗎？', 'b'), F('t>s', '可以，權限 15', 'g')]],
      ['備用鑰匙：本機帳號', '方法清單寫 <code>group tacacs+ local</code>。伺服器<b>沒有回應</b>時，才會改用本機帳號。', { off: ['t'], links: { 's-t': 'down' }, tags: { s: '改用 local' } }, [F('e>s', '本機帳號', 'y')]],
      ['「拒絕」不等於「沒回應」', '伺服器說「密碼錯」時，流程就<b>到此為止</b>，不會再試本機帳號。這是考試與現場都常混淆的地方。', { off: [], links: { 's-t': 'up' }, tags: { s: '拒絕，結束' } }, [F('s>t', '驗證', 'b'), F('t>s', '密碼錯誤', 'r'), F('s>e', '登入失敗', 'r')]],
      ['檔案傳輸：別再用 TFTP', 'TFTP 與 FTP 是<b>明碼</b>，設定檔裡的帳號和金鑰會被看光。改用走 SSH 的 <b>SCP</b> 或 <b>SFTP</b>。', { hi: ['f'], tags: { s: '' } }, [F('s>f', 'TFTP：看得到內容', 'r', { drop: true }), F('s>f', 'SCP：加密', 'g', { L: ['ETH', 'IP', 'ESP', 'DATA'] })]],
      ['傳完要核對', '映像檔傳完先比對官方公布的 <b>SHA-512</b>，再安裝。設定檔傳出去前，想一想裡面有沒有金鑰，存放的地方誰看得到。', { hi: ['s'], tags: { s: 'SHA-512 相符' } }, [F('f>s', '映像檔', 'b'), F('s>s', '計算雜湊', 'g')]]
    ],
    keys: ['<b>TACACS+</b>：TCP 49，整包加密，驗證與授權分開，適合管設備。<b>RADIUS</b>：UDP 1812／1813，適合使用者上網。', '一輸入 <code>aaa new-model</code> 就立即生效。<b>先建好本機帳號</b>，並保留一個已登入的視窗，再測試。', 'IOS XE 當 SCP 伺服器：<code>ip scp server enable</code>，登入者需要權限 15。', '較新的 OpenSSH 用戶端，<code>scp</code> 預設改走 SFTP。連舊設備失敗時加上 <code>-O</code>。', 'Cisco 已提供 <b>TACACS+ over TLS 1.3</b>，傳統 TACACS+ 的混淆方式強度不足，管理網段仍要隔離。', '本機密碼用 <code>secret</code>，不要用 <code>password</code>。'],
    cli: { ios: 'username rescue privilege 15 secret <請自訂強式密碼>\naaa new-model\ntacacs server TAC1\n address ipv4 10.1.99.21\n key <請自訂金鑰>\naaa authentication login default group tacacs+ local\naaa authorization exec default group tacacs+ local\naaa accounting exec default start-stop group tacacs+\nip ssh version 2\nip scp server enable\n! 從設備往外備份\ncopy running-config scp://backup@10.1.99.40/sw1.cfg\n! 下載映像檔並核對\ncopy scp://backup@10.1.99.40/<映像檔> flash:\nverify /sha512 flash:<映像檔>', cx: 'user rescue group administrators password\ntacacs-server host 10.1.99.21 key plaintext <請自訂金鑰>\naaa authentication login default group tacacs local\naaa authorization commands default group tacacs none\nssh server vrf mgmt\ncopy running-config sftp://backup@10.1.99.40/cx1.cfg cli vrf mgmt', lin: '# 從電腦上傳到 IOS XE\nscp -O image.bin admin@10.1.99.11:flash:image.bin\nsha512sum image.bin' },
    traps: ['先打 aaa new-model 才建帳號，把自己鎖在門外。', '以為 TACACS+ 拒絕後會自動改用本機帳號。', '把含有 SNMP、RADIUS 金鑰的設定檔放在沒有權限控管的共用資料夾。'],
    src: ['x-ccna', 'c-tacacs', 'c-tactls']
  });

  add({
    id: 'virtual', track: 'ccna', t: '虛擬機與容器：網路人要懂的部分', min: 9, exam: 'CCNA v2.0：1.2／ENCOR 2.1',
    hook: '虛擬機像獨棟房子，各有自己的水電；容器像同一棟大樓的套房，共用水電管線，蓋得快、也省空間。',
    scene: {
      nodes: { sw: ['switch', -5.6, 0, '實體交換器'], h: ['server', -0.6, 0, '實體主機\nHypervisor'], a: ['bar', 4.4, -3.2, 'VM-A\nVLAN 10', { arg: [2, 'b'], scale: 0.8 }], b: ['bar', 4.4, 0, 'VM-B\nVLAN 20', { arg: [2, 'g'], scale: 0.8 }], c: ['bar', 4.4, 3.2, '容器主機\nVLAN 30', { arg: [2, 'o'], scale: 0.8 }] },
      links: 'sw-h h-a h-b h-c'
    },
    steps: [
      ['Hypervisor：一台變很多台', '<b>Type 1</b> 直接裝在硬體上，用在機房。<b>Type 2</b> 裝在 Windows 或 macOS 上，適合自己練習。', { hi: ['h'], tags: { h: 'Type 1' } }],
      ['虛擬交換器：主機裡也有交換器', 'Hypervisor 內建 <b>vSwitch</b>。同一台主機、同一個 VLAN 的 VM 互通，流量<b>不會經過實體交換器</b>，你在外面抓不到封包。', { hi: ['h'], tags: { h: 'vSwitch' } }, [F('a>h>a', '同 VLAN：在主機內轉送', 'g')]],
      ['不同 VLAN 還是要出來', 'VM-A 找 VM-B 屬於跨網段，封包會帶著標籤走 trunk 出來，經過 L3 閘道再回去。所以主機的上行埠要放行兩個 VLAN。', { tags: { h: 'trunk 10,20,30' }, links: { 'sw-h': 'hot' } }, [F('a>h>sw', 'VLAN 10', 'b', { L: ['ETH', 'TAG', 'IP', 'DATA'] }), F('sw>h>b', 'VLAN 20', 'g', { L: ['ETH', 'TAG', 'IP', 'DATA'] })]],
      ['容器：共用同一個核心', '容器<b>共用主機的作業系統核心</b>，幾秒就能啟動，但隔離性比 VM 弱。Catalyst 9000 與 AOS-CX 部分機種也能直接在交換器上跑容器。', { hi: ['c'], links: { 'sw-h': 'up' }, tags: { h: '', c: '共用核心' }, tbl: { t: 'VM 與容器', h: ['', 'VM', '容器'], r: [['作業系統', '每台各自一份', '共用主機核心'], ['啟動', '數十秒到數分鐘', '數秒'], ['隔離', '較強', '較弱'], ['大小', 'GB', 'MB 起']] } }],
      ['VM 會搬家', 'VM 可以在不斷線的情況下移到另一台主機。新主機的 trunk <b>少放一個 VLAN</b>，搬過去就斷網。所以同一群主機的埠設定要完全一致。', { tbl: null, tags: { c: '', a: '搬移中' }, links: { 'h-a': 'hot' } }, [F('a>h', '遷移', 'y')]]
    ],
    keys: ['VM 之間的流量叫<b>東西向</b>流量，傳統防火牆看不到，要靠微分段。', '虛擬網卡也有 MAC。交換器的一個埠看到很多 MAC 是正常的，<b>port security 上限要跟著調整</b>。', '容器預設常用 NAT 對外，所以外面看到的是主機 IP。', 'NFV 就是把路由器、防火牆做成 VM，例如 Catalyst 8000V、Aruba 的虛擬 Gateway。'],
    cli: { ios: 'interface TenGigabitEthernet1/1/1\n description HYPERVISOR-1\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30\n spanning-tree portfast trunk\nshow mac address-table interface TenGigabitEthernet1/1/1\nshow interfaces trunk\n! 在交換器上執行容器（需支援的機種與授權）\niox\nshow app-hosting list', lin: 'ip link show\nbridge vlan show\ndocker network ls\ndocker inspect <容器名稱>' },
    traps: ['VM 不通就只查實體交換器，沒看虛擬交換器的 VLAN 設定。', '主機的埠設了 port security 上限 1，第二台 VM 開機就把整台主機斷線。', '同一群主機的 trunk 設定不一致，平常沒事，VM 搬移後才出問題。'],
    src: ['x-ccna', 'x-encor', 'c-9000']
  });

  add({
    id: 'aiops', track: 'ccna', t: 'AI 與網路維運：代理、提示詞、IaC', min: 12, exam: 'CCNA v2.0：5.0／CCIE AI 模組',
    hook: '新同事很會查資料、手腳很快，但偶爾會很有自信地講錯。你會讓他先寫草稿、你簽名後才動手。AI 代理也該這樣用。',
    scene: {
      nodes: { e: ['laptop', -6.8, 0, '工程師'], ai: ['brain', -1.6, 0, 'AI 代理'], g: ['server', 3, -3.2, 'Git\n設定版本庫'], c: ['brain', 3, 2.6, '控制器'], s1: ['switch', 7.2, 0.8, 'SW1'], s2: ['cx', 7.2, 4.2, 'CX1'] },
      links: 'e-ai ai-g ai-c c-s1 c-s2'
    },
    steps: [
      ['聊天機器人與代理的差別', '聊天機器人只回答。<b>代理式 AI（Agentic AI）</b>會自己拆解目標、呼叫工具、看結果，再決定下一步。能力越大，權限越要管好。', { hi: ['ai'] }, [F('e>ai', '目標：找出 AP 斷線原因', 'o'), F('ai>c>s1', '查 PoE', 'b'), F('s1>c>ai', '供電不足', 'g'), F('ai>e', '原因＋建議', 'g')]],
      ['權限分級：先唯讀', '第一階段只給<b>唯讀</b>。要改設定時，由人核准。高風險動作（刪 VLAN、重開機、改路由）永遠要人按下同意，並留下紀錄。', { tags: { ai: '唯讀' } }, [F('ai>c>s1', '讀取狀態', 'g'), F('ai>c', '修改設定', 'r', { drop: true })]],
      ['好提示詞的五個零件', '<b>角色、任務、背景、輸出格式、資料分級</b>。最後一項最重要：先判斷這些資料能不能給這個 AI 看。', { tags: { ai: '' }, hi: ['e'], tbl: { t: '提示詞零件', h: ['零件', '例子'], r: [['角色', '你是資深網路工程師'], ['任務', '找出 OSPF 鄰居中斷的原因'], ['背景', 'IOS XE 17.15，昨晚換過光模組'], ['輸出格式', '表格：可能原因、驗證指令'], ['資料分級', '已移除 IP、密碼與客戶名稱']] } }, [F('e>ai', '結構化的提示', 'o')]],
      ['AI 說的要驗證', 'AI 可能編出<b>不存在的指令</b>，或用錯版本的語法。先在模擬器或測試設備跑過，再比對官方文件。', { tbl: null, tags: { ai: '草稿' } }, [F('ai>e', '設定草稿', 'y'), F('e>e', '審查與測試', 'g')]],
      ['IaC：設定寫成檔案，放進 Git', '<b>Infrastructure as Code</b>：設定放在版本庫，每次修改都有人審查、有紀錄、能還原。再由 <b>Ansible</b> 這類工具套用到設備。', { hi: ['g'], tags: { ai: '', g: '審查通過' } }, [F('ai>g', '提出修改', 'o'), F('g>ai>c', '核准後套用', 'g'), [F('c>s1', 'Ansible', 'g'), F('c>s2', 'Ansible', 'g')]]],
      ['Ansible 先問再改', '先用 <code>ios_command</code> 執行 show 指令收集現況，再用 <code>--check --diff</code> 預覽會改什麼，最後才真的套用。', { hi: ['s1', 's2'], tags: { g: '' } }, [[F('c>s1', 'show version', 'b'), F('c>s2', 'show version', 'b')], [F('s1>c', '結果', 'g'), F('s2>c', '結果', 'g')]]]
    ],
    keys: ['管理方式五種：逐台設備、雲端、控制器、自動化、IaC。規模越大越往後走。', '<b>MCP</b>（Model Context Protocol）是讓 AI 連接工具的開放協定。AOS-CX 10.18.1002 已加入 MCP 端點。', '控制器帶來的文字（例如設備名稱、log）也可能藏有誘導 AI 的內容，叫<b>提示詞注入</b>。代理不該把資料當成命令。', 'Playbook 裡的密碼用 <b>Ansible Vault</b> 或環境變數，不要寫死。', 'CCIE 實作的新 AI 模組為 1 小時。Data Center 從 2027 年 6 月開始；Enterprise Infrastructure 預定 2028 年 2 月（Cisco 標示待確認）。'],
    cli: { yml: '# 收集版本：只讀，不會改設定\n- name: Collect version\n  hosts: access_switches\n  gather_facts: false\n  connection: ansible.netcommon.network_cli\n  tasks:\n    - name: Run show commands\n      cisco.ios.ios_command:\n        commands:\n          - show version\n          - show interfaces status err-disabled\n      register: result\n\n    - name: Print output\n      ansible.builtin.debug:\n        var: result.stdout_lines', lin: 'ansible-inventory --graph\nansible-playbook collect.yml --limit SW1\nansible-playbook vlan.yml --check --diff\nansible-vault encrypt group_vars/all/secrets.yml\ngit diff\ngit log --oneline' },
    traps: ['把含有密碼、公網 IP、客戶名稱的完整設定貼進公開的 AI 服務。', '給 AI 代理最高權限的帳號，出事時分不清是人還是 AI 改的。', 'AI 的語氣很肯定，就跳過測試直接套用。'],
    src: ['x-ccna', 'x-aidoo', 'n-ansible', 'a-1018']
  });

  add({
    id: 'patch', track: 'ccnp', t: '資安公告怎麼讀：從 CVE 到更新完成', min: 11, exam: '實務：弱點與更新管理',
    hook: '車廠公布召回，你不會馬上把全公司的車都開去修，也不會裝作沒看到。先查自己的車在不在名單上、危不危險，再排時間。',
    scene: {
      nodes: { v: ['cloud', -6.6, -2, '原廠公告'], e: ['laptop', -6.6, 2.6, '工程師'], l: ['server', -1.6, 2.6, '測試環境'], w: ['wlc', 2, -1.8, '無線控制器'], a: ['ap', 6.6, -3.4, 'AP 1'], b: ['ap', 6.6, 1.4, 'AP 2'] },
      links: 'v~e e-l e-w w-a w-b'
    },
    steps: [
      ['第一眼：我有沒有中', '先看<b>受影響產品</b>與<b>版本</b>，再比對自己的設備清單。沒有清單，就回答不了這個問題，所以平常就要維護。', { hi: ['e'], tbl: { t: '判斷順序', h: ['問題', '去哪裡看'], r: [['型號有沒有在內？', 'Affected Products'], ['版本有沒有在內？', '設備上的 show version'], ['要登入才能攻擊嗎？', 'CVSS 的 PR 欄位'], ['有人在利用嗎？', '公告的 Exploitation'], ['不能更新怎麼辦？', 'Workaround']] } }, [F('v~e', '新公告', 'r')]],
      ['案例一：Aruba 無線，2026 年 10 月', 'HPE 公告 <b>HPESBNW05162</b> 涵蓋 AOS-8 與 AOS-10 的控制器、Gateway、AP，包含多個 CVSS 10.0、<b>不需登入</b>就能攻擊的弱點。', { tbl: { t: '受影響版本（含以下）', h: ['分支', '到這版為止都受影響'], r: [['AOS 10.8', '10.8.1.1'], ['AOS 10.7', '10.7.2.6'], ['AOS 10.4', '10.4.1.13'], ['AOS 8.13', '8.13.3.0'], ['AOS 8.10', '8.10.0.23']] }, hi: ['w'] }],
      ['還不能更新時：先縮小門', '公告的暫時做法是把 CLI 與網頁管理介面<b>限制在專用網段</b>，再用防火牆控管並留紀錄。這件事不管有沒有公告都該做。', { tbl: null, tags: { w: '只允許管理網段' } }, [F('e>w', '管理網段', 'g'), F('a>w', '其他來源', 'r', { drop: true })]],
      ['案例二：修補版也有 bug', 'Cisco 2026 年 8 月發布 IOS XE 強化版本。之後發現，<b>9800 控制器</b>裝了強化版，用到 WPA3、802.11r 等功能時可能連線或漫遊失敗，要再裝一個 <b>APSP</b> 修補。', { tags: { w: '強化版＋APSP' }, tbl: { t: '第一個強化版本', h: ['分支', '版本'], r: [['17.9', '17.9.10'], ['17.12', '17.12.8'], ['17.15', '17.15.6'], ['17.18', '17.18.4、17.18.4a'], ['26.1', '26.1.2']] } }, [F('e>w', '強化版', 'b'), F('e>w', '同一時段再裝 APSP', 'g')]],
      ['先測試，再分批', '測試環境先跑一輪，用<b>自己公司的</b>終端測連線、漫遊、語音與列印。再挑一小區上線，觀察後才全面更新。', { tbl: null, hi: ['l'], tags: { w: '', a: '第一批', b: '第二批' } }, [F('e>l', '先測試', 'o'), F('e>w>a', '試點', 'y'), F('e>w>b', '全面', 'g')]]
    ],
    keys: ['CVSS 向量：<b>AV:N</b> 可從網路攻擊、<b>PR:N</b> 不需登入、<b>UI:N</b> 不需使用者操作。三個都中就優先處理。', '嚴重度 ≠ 急迫性：看有沒有人在利用、你的設備碰不碰得到網際網路。', '公告會<b>改版</b>。HPESBNW05162 在 2026-11-18 更新到第 2 版，處理前先看最新版。', '升級前備份設定、確認回退方式，AP 映像檔可先預先下載以縮短中斷。', '已停止支援的版本不會有修補，只能換到還有支援的分支。'],
    cli: { ios: 'show version\nshow install summary\nshow ap image\nshow ap summary\n! 只允許管理網段登入\nip access-list standard MGMT-ONLY\n permit 10.1.99.0 0.0.0.255\nline vty 0 15\n access-class MGMT-ONLY in\n transport input ssh', cx: '! AOS 8 控制器\nshow version\nshow image version\nshow ap active\n! AOS-CX 交換器\nshow version\nshow images' },
    traps: ['看到 CVSS 10.0 就半夜直接更新，沒看版本說明，結果無線全斷。', '看到「需要特定條件」就放著不管，三個月後忘記了。', '只更新控制器，忘了 Instant AP、備援控制器和倉庫裡的備品。'],
    src: ['h-sb05162', 'c-hard26', 'c-xe26']
  });
}
