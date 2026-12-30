'use strict';
/* 學習引導：新手路線、每課的先備課程、基本名詞。改課程順序或新增課程時，請一起更新這裡。 */
window.NL = window.NL || {};
{
  /* 新手路線。每一關：[名稱, 說明, 項目]；項目寫成「種類:代號」，種類是 lesson、lab、exam。
     先備課程一定要排在前面，由 tests/content.test.js 檢查。 */
  NL.path = [
    ['認識網路', '設備、地址、資料怎麼走。還不用打指令。', 'lesson:start lesson:osi lesson:mac lesson:ipaddr lesson:arp'],
    ['第一次動手設定', '學會命令列，設定第一台路由器與交換器。', 'lesson:cli lab:basic lesson:subnet lesson:vlan lab:vlan lesson:route lab:static lesson:dhcp exam:base'],
    ['蓋一個辦公室網路', '線路、備援、讓全公司一起上網，也學會幫用戶排錯。', 'lesson:cable lesson:edge lesson:client lesson:stp lesson:lacp lab:lacp lesson:fhrp lab:hsrp lesson:nat lab:nat'],
    ['路由與安全', '讓很多台設備自動交換路線，並擋掉不該進來的人。', 'lesson:ospf lab:ospf lab:floating lesson:ipv6 lesson:dnsrec lesson:mgmt lab:ssh lesson:sec lab:acl lesson:l2sec lab:l2sec'],
    ['無線網路入門', '電波、連線過程與加密。', 'lesson:rf lesson:wifistd lesson:wconn lesson:wsec'],
    ['準備 CCNA', '補齊維運與 AI 主題，再用模擬考檢查。', 'lesson:virtual lesson:svc lesson:aiops exam:ccna']
  ].map(([t, d, s]) => ({ t, d, items: s.split(' ').map(x => { const [kind, id] = x.split(':'); return { kind, id }; }) }));

  /* 每一課的先備課程，顯示在課程頁最上方 */
  NL.pre = Object.fromEntries(Object.entries({
    osi: 'start', mac: 'osi', ipaddr: 'start', arp: 'mac ipaddr', cli: 'start', subnet: 'ipaddr', vlan: 'mac cli', route: 'arp subnet cli', dhcp: 'arp', ipv6: 'subnet arp',
    cable: 'mac cli', edge: 'vlan', client: 'arp dhcp', dnsrec: 'dhcp', mgmt: 'cli', virtual: 'vlan', aiops: 'mgmt',
    stp: 'vlan', lacp: 'stp', ospf: 'route', ospf2: 'ospf', eigrp: 'route', bgp: 'route', bgp2: 'bgp', fhrp: 'arp vlan', ha: 'lacp fhrp', nat: 'route', pathctl: 'route', mcast: 'mac route', qos: 'vlan route', vpn: 'route', l2ops: 'vlan', l2sec: 'vlan dhcp', nacw: 'l2sec', sec: 'route', svc: 'mgmt', upgrade: 'mgmt', patch: 'upgrade', assure: 'svc', auto: 'cli',
    sda: 'ospf vpn', sdwan: 'vpn', mpls: 'ospf bgp', dmvpn: 'vpn eigrp', redis: 'ospf eigrp bgp', nxvpc: 'lacp fhrp', design: 'stp ospf fhrp',
    rf: 'start', wifistd: 'rf', wconn: 'rf dhcp', wdesign: 'wifistd', wsec: 'wconn',
    c9800: 'wconn vlan', tags: 'c9800', flex: 'tags', wguest: 'wsec tags', rrm: 'rf c9800', mobility: 'c9800', wqos: 'qos c9800', cmesh: 'c9800', meraki: 'wconn', wtrbl: 'wconn c9800', aireos: 'c9800',
    cx: 'vlan cli', vsf: 'cx', cxroute: 'ospf cx', cxqos: 'qos cx', aossw: 'vlan cli', cxsec: 'l2sec cx', dot1x: 'cx', evpn: 'bgp cx', cxops: 'cx',
    aos10: 'wconn', central: 'aos10', aos8: 'wconn', iap: 'wconn', arole: 'aos10', cppm: 'arole', roam: 'wconn', awip: 'wsec', awqos: 'qos wconn', awts: 'aos8'
  }).map(([k, v]) => [k, v.split(' ')]));

  /* 基本名詞：[名詞, 白話解釋, 其他寫法]。課文裡第一次出現時會加上虛線底線，點一下顯示解釋。
     進階名詞在 reference.js 的 NL.terms。 */
  NL.basics = [
    ['封包', '網路上傳送的一小包資料，外面寫著從哪裡來、要到哪裡去。', 'Packet'], ['訊框', '在同一段網路裡傳送的單位，外層寫著 MAC 位址，裡面裝著封包。', 'Frame'], ['區段', 'TCP 把資料切成的一段一段。', 'Segment'], ['標頭', '加在資料前面的說明欄位，像包裹上的貨運單。'], ['封裝', '一層一層把標頭包在資料外面。'],
    ['IP 位址', '設備在網路上的地址，例如 10.1.10.5。跨網路傳送時靠它找到目的地。', 'IPv4 位址'], ['MAC 位址', '網路卡的識別碼，共 48 位元。只用來決定這一段路先交給誰。'], ['連接埠', '用號碼區分同一台設備上的不同程式，例如 HTTPS 是 443。'], ['子網路遮罩', '指出 IP 位址的哪一段是網段、哪一段是主機。', '遮罩'], ['網段', '前半段位址相同的一群設備，彼此可以直接傳送，不必經過路由器。'], ['預設閘道', '要去其他網段時，先交給誰。通常是路由器的 IP。', '閘道'], ['位元', '電腦最小的單位，只有 0 或 1。8 個位元是 1 個位元組（byte）。'],
    ['廣播網域', '一個廣播能傳到的範圍。一個 VLAN 就是一個廣播網域。'], ['廣播', '送給同一個網段裡的所有設備。'], ['單播', '只送給一台設備。'], ['群播', '只送給有訂閱的一群設備。'], ['泛洪', '交換器不知道目的在哪個埠時，從其他所有埠都送一份。'],
    ['交換器', '連接同一個網路裡的設備，看 MAC 位址決定從哪個埠送出。'], ['路由器', '連接不同的網路，看 IP 位址決定下一站。'], ['防火牆', '依規則決定哪些流量可以通過。'], ['伺服器', '提供服務的電腦，例如網站、郵件、DNS。'], ['WLC', '無線控制器：集中管理多台 AP 的設備。', '無線控制器'], ['SSID', 'Wi-Fi 的名稱，就是手機搜尋到的那個。'], ['介面', '設備上收發資料的插孔，也包含軟體建立的虛擬介面。'],
    ['LAN', '區域網路：同一棟樓或同一個據點內，自己管理的網路。'], ['WAN', '廣域網路：連接不同據點，通常向電信商租用。'], ['拓樸', '設備之間怎麼連接的樣子。'], ['頻寬', '一秒最多能傳多少資料。'], ['協定', '雙方約定好的溝通規則。'], ['韌體', '設備上的作業系統。'], ['冗餘', '多準備一份，壞掉時可以接手。'],
    ['ARP', '用 IP 位址問出 MAC 位址的協定。'], ['DHCP', '自動分配 IP、遮罩、閘道與 DNS 給電腦。'], ['DNS', '把網址換成 IP 位址的服務。'], ['ICMP', '用來測試與回報錯誤的協定，ping 就是用它。'], ['ping', '測試連不連得到對方的指令。'], ['TCP', '會確認對方有收到、沒收到就重傳的傳輸方式。'], ['UDP', '直接送出、不確認的傳輸方式，適合語音與查詢。'], ['SSH', '加密的遠端登入方式，用來管理設備。'], ['Telnet', '沒有加密的遠端登入方式，密碼會被看到，不建議使用。'],
    ['路由表', '路由器的指路牌：去哪個網段，要走哪裡。'], ['下一跳', '封包接下來要交給的那一台設備。'], ['靜態路由', '由人手動設定的路線。'], ['預設路由', '其他路線都不符合時使用的路線，寫成 0.0.0.0/0。'], ['Metric', '同一種路由協定用來比較路線好壞的數值，越小越好。'],
    ['STP', '防止交換器之間形成迴圈的協定，會先封鎖一條備用的線。', 'Spanning Tree'], ['迴圈', '交換器接成一圈，廣播會不停繞行並癱瘓網路。'], ['OSPF', '讓路由器自動交換路線、算出最短路徑的協定。'], ['BGP', '不同公司或電信商之間交換路線的協定。'], ['EtherChannel', '把多條實體線綁成一條邏輯線。', 'Port-channel'], ['Overlay', '建在實體網路上面的一層虛擬網路。'], ['Underlay', '承載虛擬網路的實體網路。'], ['控制平面', '設備負責做決定的部分，例如計算路由。'], ['資料平面', '設備負責實際轉送封包的部分。'],
    ['PoE', '用網路線同時供電，AP 與網路電話常用。'], ['SNMP', '監控系統用來讀取設備狀態的協定。'], ['Syslog', '把設備的事件紀錄集中送到一台伺服器。'], ['NTP', '讓所有設備的時間一致。'], ['802.1X', '接上網路前先驗證身分的標準。'], ['802.1Q', '在訊框裡加上 VLAN 編號的標準。'], ['AAA', '驗證你是誰、授權能做什麼、記錄做過什麼。']
  ];
}
