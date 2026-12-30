'use strict';
/* 自編題庫（非真實考題）。格式：q(題目, 選項[正確答案放最前面], 解析, 對應課程, 正確選項數)
   顯示時選項會重新排列。新題請加在各領域最後，避免改變既有題號。 */
window.NL = window.NL || {};
{
  const bank = [];
  let dom = '', no = 0;
  const D = d => { dom = d; no = 0; };
  /* 回到既有領域繼續編號，不影響已存的錯題紀錄 */
  const D2 = d => { dom = d; no = bank.filter(x => x.d === d).length; };
  const q = (t, o, x, l, n = 1, p = 0) => bank.push({ id: `${dom}-${++no}`, d: dom, q: t, o, n, x, l, p });

  /* ---------- 基礎 ---------- */
  D('base');
  q('PC 要連到不同網段的伺服器，送出的訊框中，目的 MAC 位址是誰的？', ['預設閘道', '目的伺服器', '廣播位址 FF:FF:FF:FF:FF:FF', '接入交換器'], '跨網段時，IP 目的是伺服器，但 MAC 目的是下一跳，也就是預設閘道。', 'osi');
  q('交換器收到訊框時，用哪個欄位來「學習」MAC 位址表？', ['來源 MAC', '目的 MAC', '來源 IP', 'VLAN 標籤'], '學習看來源，轉送看目的。', 'mac');
  q('10.1.1.77/26 的廣播位址是什麼？', ['10.1.1.127', '10.1.1.255', '10.1.1.95', '10.1.1.63'], '/26 的區塊大小是 64，77 落在 64–127，廣播就是 127。', 'subnet');
  q('一個部門有 50 台設備，最節省的遮罩是哪一個？', ['255.255.255.192', '255.255.255.224', '255.255.255.128', '255.255.255.240'], '/26 可用 62 台。/27 只有 30 台不夠，/25 有 126 台太多。', 'subnet');
  q('下列哪一個是私有 IP 位址？', ['172.20.5.1', '172.32.5.1', '192.169.1.1', '11.0.0.1'], '私有範圍是 10/8、172.16–172.31、192.168/16。', 'subnet');
  q('PC 拿到 169.254.10.5，最可能的原因是什麼？', ['沒有收到 DHCP 回應', 'DNS 伺服器故障', '預設閘道設錯', '網卡速率不符'], '169.254.0.0/16 是 APIPA，代表 DHCP 失敗。', 'dhcp');
  q('DHCP 四個步驟的正確順序是？', ['Discover → Offer → Request → Ack', 'Discover → Request → Offer → Ack', 'Request → Offer → Discover → Ack', 'Offer → Discover → Request → Ack'], '記住 DORA。', 'dhcp');
  q('兩台 PC 接在同一台交換器，但屬於不同 VLAN。要讓它們互通需要什麼？', ['L3 設備做路由', '把線換成跳線', '開啟 PortFast', '把 native VLAN 改成相同'], '不同 VLAN 是不同廣播網域，要經過 L3 轉送。', 'vlan');
  q('802.1Q 標籤中的 VLAN ID 有幾個位元？', ['12', '8', '16', '24'], '12 bits 可以表示 4096 個值，可用 1–4094。24 bits 是 VXLAN 的 VNI。', 'vlan');
  q('路由表同時有 10.0.0.0/8、10.1.0.0/16 與 0.0.0.0/0。前往 10.1.5.5 會使用哪一條？', ['10.1.0.0/16', '10.0.0.0/8', '0.0.0.0/0', '三條輪流使用'], '最長前綴匹配優先。', 'route');
  q('同一個前綴同時由 OSPF 與靜態路由學到（都是預設 AD），哪個會進路由表？', ['靜態路由', 'OSPF', '兩個都會', '先學到的那個'], '靜態 AD 1 小於 OSPF 的 110。', 'route');
  q('可以 ping 通 8.8.8.8，但瀏覽器打不開任何網站。先檢查什麼？', ['DNS 設定', '預設閘道', '網路線', 'STP 狀態'], 'IP 層已經通了，名稱解析是下一個嫌疑。', 'dhcp');
  q('ARP 請求與 ARP 回應分別是哪種傳送方式？', ['廣播、單播', '單播、廣播', '廣播、廣播', '群播、單播'], '不知道對方在哪，所以用廣播問；知道是誰問的，所以用單播答。', 'arp');
  q('封包每經過一台路由器，哪個欄位一定會改變？', ['TTL', '目的 IP', 'TCP 目的埠', '來源 IP'], 'TTL 每跳減 1，歸零就丟棄，避免無限繞圈。', 'osi');

  /* ---------- ENCOR 1 架構 ---------- */
  D('arch');
  q('中型企業只有一棟大樓、約 30 台接入交換器，想降低成本與複雜度。哪種設計最適合？', ['兩層式（Collapsed Core）', '三層式（Access／Distribution／Core）', 'Spine-Leaf 五層 Clos', '全網狀接入層'], '規模不大時，把 Core 與 Distribution 合併就足夠。', 'design');
  q('SSO 與 NSF 搭配使用的主要效果是什麼？', ['主控引擎切換時，資料轉送持續不中斷', '兩台路由器共用虛擬 IP，斷線時由另一台接手', '加快 STP 選舉', '自動平衡兩條 ISP 流量'], 'SSO 同步主備引擎狀態；NSF 讓鄰居在切換期間繼續沿用轉送資訊。', 'design');
  q('在 Catalyst SD-WAN 中，哪個元件負責以 OMP 發布路由與政策？', ['Controller（vSmart）', 'Validator（vBond）', 'Manager（vManage）', 'WAN Edge'], 'Controller 是控制平面，角色類似 Route Reflector。', 'sdwan');
  q('新的 WAN Edge 第一次加入 SD-WAN，最先聯絡哪個元件？', ['Validator（vBond）', 'Controller（vSmart）', 'Manager（vManage）', 'Catalyst Center'], 'Validator 負責驗證與引導，再告訴設備其他控制器的位址。', 'sdwan');
  q('SD-Access 的控制平面與資料平面分別使用什麼技術？', ['LISP、VXLAN', 'BGP EVPN、VXLAN', 'LISP、GRE', 'OSPF、MPLS'], 'SD-Access 用 LISP 查位置、VXLAN 封裝、TrustSec SGT 做政策。', 'sda');
  q('SD-Access 中，哪個角色負責把 Fabric 連到外部傳統網路？', ['Border Node', 'Edge Node', 'Control Plane Node', 'Extended Node'], 'Border 是出入口，Edge 接端點。', 'sda');
  q('語音封包在企業網路中建議的標記是？', ['EF（DSCP 46）', 'AF41（DSCP 34）', 'CS1（DSCP 8）', 'DF（DSCP 0）'], 'EF 用於語音媒體流；AF41 常用於互動視訊。', 'qos');
  q('關於 Policing 與 Shaping，哪個敘述正確？', ['Shaping 會緩衝超出速率的封包，因此可能增加延遲', 'Policing 會緩衝封包，Shaping 會直接丟棄', '兩者都只能套用在 inbound', 'Shaping 只能用在無線網路'], 'Shaping 緩衝（只能 outbound）；Policing 丟棄或重新標記（雙向皆可）。', 'qos');
  q('下列設定中，VOICE 類別在壅塞時會如何處理？\n\npolicy-map WAN\n class VOICE\n  priority percent 20', ['優先送出，但壅塞時最多使用 20% 頻寬', '保證至少 20%，沒有上限', '永遠限制在 20%，即使沒有壅塞', '隨機丟棄 20% 的封包'], 'priority 是 LLQ：優先且在壅塞時有上限，避免餓死其他類別。', 'qos');
  q('哪個 DSCP 數值對應 AF31？', ['26', '34', '31', '18'], 'AFxy = 8x + 2y = 24 + 2 = 26。', 'qos');

  /* ---------- ENCOR 2 虛擬化 ---------- */
  D('virt');
  q('Type 1 Hypervisor 的特徵是什麼？', ['直接安裝在實體硬體上', '安裝在 Windows 或 macOS 之上', '只能執行容器', '必須搭配雲端服務'], 'Type 1（裸機）例如 ESXi；Type 2 跑在作業系統上，例如 VirtualBox。', 'vpn');
  q('把已經設定 IP 的介面加入 VRF（vrf forwarding GUEST）後，會發生什麼事？', ['介面的 IP 位址被移除，需要重新設定', '介面自動 shutdown', 'IP 保留並自動移到新的 VRF', '所有 VRF 都看得到這個 IP'], 'IOS 會移除 IP 並顯示提示。遠端操作要特別小心。', 'vpn');
  q('為什麼常把 GRE 和 IPsec 一起使用？', ['GRE 能載群播與路由協定，IPsec 提供加密', 'GRE 提供加密與完整性，IPsec 提供動態路由功能', '兩者合用可以省下標頭', 'IPsec 只能載運 GRE'], '傳統 IPsec 不載群播；GRE 不加密。兩者互補。', 'vpn');
  q('GRE over IPv4 會增加多少標頭負擔（沒有 key 等選項）？', ['24 bytes', '20 bytes', '50 bytes', '8 bytes'], '外層 IP 20 + GRE 4 = 24 bytes。', 'vpn');
  q('LISP 中，EID 與 RLOC 分別代表什麼？', ['端點的身分、端點所在的位置', '端點所在的位置、端點的身分', '加密金鑰、驗證金鑰', 'VLAN 編號、VNI 編號'], 'Endpoint ID 是「誰」，Routing Locator 是「在哪」。', 'sda');
  q('VXLAN 使用哪個傳輸協定與連接埠？', ['UDP 4789', 'TCP 4789', 'UDP 500', '協定 47'], 'VXLAN 是 MAC-in-UDP，目的埠 4789。', 'sda');
  q('Tunnel 介面一直 up/down 跳動，log 顯示 recursive routing。原因是什麼？', ['往 Tunnel 目的位址的路由是從 Tunnel 本身學到的', '兩端的 Tunnel key 不一致，封包被對方丟棄', 'IPsec 金鑰過期後沒有自動重新協商', 'MTU 設太大'], '要避免把 Tunnel 目的地宣告進 Tunnel 內的路由協定，或加上更具體的靜態路由。', 'vpn');
  q('IPsec 的 ESP 與 AH 有什麼差別？', ['ESP 可以加密，AH 只提供完整性與來源驗證', 'AH 可以加密，ESP 只提供完整性與來源驗證', '兩者都加密，但演算法不同', 'ESP 用 TCP，AH 用 UDP'], 'ESP 是協定 50，AH 是協定 51。', 'vpn');

  /* ---------- ENCOR 3 基礎設施 ---------- */
  D('infra');
  q('SW1 priority 32768、MAC 0011；SW2 priority 28672、MAC 00AA；SW3 priority 32768、MAC 0001。誰是 Root Bridge？', ['SW2', 'SW3', 'SW1', '由管理者手動核准'], '先比 priority，28672 最小，不必比到 MAC。', 'stp');
  q('接使用者的埠要立刻轉送，且收到 BPDU 時要關閉。應該設定哪些功能？（選 2 項）', ['PortFast', 'BPDU Guard', 'Root Guard', 'Loop Guard'], 'PortFast 加快轉送；BPDU Guard 防止有人接上交換器。', 'stp', 2);
  q('在 RSTP 中，Alternate port 的作用是什麼？', ['提供到 Root 的備援路徑，主路徑失效時快速接手', '提供到同一網段的第二條下行路徑，屬於指定埠的備援', '永遠保持轉送以平衡流量', '用來連接終端設備'], 'Alternate 是 Root Port 的備援；Backup 才是同網段的備援。', 'stp');
  q('SW1 與 SW2 要屬於同一個 MST region，哪些項目必須一致？（選 3 項）', ['Region 名稱', 'Revision 編號', 'VLAN 與 instance 的對應', 'Bridge priority'], '三者有一個不同，就會被視為不同 region。', 'stp', 3);
  q('哪一種組合可以成功建立 EtherChannel？', ['active – passive', 'passive – passive', 'active – desirable', 'on – active'], 'LACP 至少一端 active；desirable 屬於 PAgP；on 不協商。', 'lacp');
  q('show etherchannel summary 顯示 Po1(SD)，成員為 Gi0/1(I)。代表什麼？', ['成員獨立運作，沒有綁進通道', '通道正常運作', '成員處於熱備援，等待其他線路故障', '介面被管理者關閉'], 'I 是 stand-alone。正常應該是 Po1(SU) 與 (P)。', 'lacp');
  q('OSPF 鄰居卡在 EXSTART／EXCHANGE，最常見的原因是什麼？', ['兩端 MTU 不一致', 'Hello 計時器不同', 'Area 編號不同', '其中一端是 passive'], 'Hello 能互通才會到這一步。DBD 封包太大被拒絕，就卡在這裡。', 'ospf');
  q('在廣播網路上，兩台 DROther 之間的狀態停在 2-WAY。應該怎麼處理？', ['不用處理，這是正常狀態', '調整 MTU', '重新啟動 OSPF', '把兩台 priority 調高'], 'DROther 只跟 DR、BDR 建立 Full。', 'ospf');
  q('哪些參數不一致會讓 OSPF 無法成為鄰居？（選 2 項）', ['Area ID', 'Hello／Dead 計時器', 'OSPF process ID', 'Interface cost'], 'Process ID 只在本機有意義，cost 不影響鄰居關係。', 'ospf', 2);
  q('OSPF 哪一種 LSA 由 ABR 產生，用來描述其他 Area 的網段？', ['Type 3', 'Type 1', 'Type 2', 'Type 5'], 'Type 3 是 Summary LSA；Type 5 是外部路由，由 ASBR 產生。', 'ospf');
  q('路由表顯示 O E2 10.5.0.0/16 [110/20]。其中 20 代表什麼？', ['重分發時的外部 metric，不含內部成本', '到 ASBR 的內部成本加上外部 metric 的總和', '管理距離', '經過的路由器數量'], 'E2 不累加內部成本；E1 才會。', 'ospf');
  q('EIGRP：FD 為 3000，鄰居 X 的 RD 為 2800，鄰居 Y 的 RD 為 3200。誰可以是 Feasible Successor？', ['只有 X', '只有 Y', 'X 與 Y', '都不行'], '可行條件：RD < FD。', 'eigrp');
  q('EIGRP 與 OSPF 比較，哪個敘述正確？', ['EIGRP 支援不等成本負載平衡，OSPF 不支援', 'OSPF 支援不等成本負載平衡，EIGRP 不支援', '兩者都是鏈路狀態協定', 'EIGRP 需要 Area 0'], 'EIGRP 的 variance 可以做到不等成本負載平衡。', 'eigrp');
  q('show ip bgp summary 中，State/PfxRcd 欄顯示 Active。代表什麼？', ['還沒建立連線，正在嘗試 TCP', '連線正常並收到路由', '鄰居被管理者關閉', '正在交換 OPEN 訊息'], '正常時會顯示數字。Active 時檢查可達性、TCP 179、AS 號與更新來源。', 'bgp');
  q('公司有兩條 ISP，想讓「出去」的流量優先走 ISP-A。在公司 AS 內應該調整哪個屬性？', ['對 ISP-A 學到的路由提高 Local Preference', '對 ISP-A 學到的路由提高 MED', '對宣告給 ISP-A 的路由做 AS-Path prepend 三次', '降低 ISP-A 路由的 Weight'], 'Local Preference 越大越好，會在整個 AS 內傳遞。Prepend 影響的是進來的流量。', 'bgp');
  q('下列 BGP 屬性，哪一個最先比較（Cisco）？', ['Weight', 'Local Preference', 'AS-Path 長度', 'MED'], 'Weight 是 Cisco 專屬、只在本機有效，最先比較。', 'bgp');
  q('HSRP 的預設行為中，哪一項正確？', ['Priority 100、preempt 關閉', 'Priority 100、preempt 開啟', 'Priority 110、preempt 關閉', 'Priority 1、preempt 開啟'], 'VRRP 的 preempt 才是預設開啟。', 'fhrp');
  q('R1 是 HSRP Active，但它的 WAN 線路斷了，流量仍送往 R1。最好的解法是？', ['用 object tracking 在線路斷線時降低 priority', '縮短 hello 與 hold 計時器，讓 R2 更快發現 R1 故障', '把兩台 priority 設成一樣', '關閉 R2 的 preempt'], '追蹤上行介面或 IP SLA，讓 R2（需設 preempt）接手。', 'fhrp');
  q('ip nat inside source list 1 interface g0/1 overload 做了什麼？', ['讓多個內部位址共用 g0/1 的 IP，用連接埠區分', '把每個內部位址固定對應到位址池中不同的公網 IP', '把 g0/1 的 IP 轉成內部位址', '只允許 ACL 1 的流量通過防火牆'], 'overload 就是 PAT。', 'nat');
  q('群播封包從某介面進來，路由器做 RPF 檢查。通過的條件是什麼？', ['該介面是回到「來源」的最佳單播路徑', '該介面是通往 RP 的唯一路徑', '該介面有接收者', '目的位址在 239.0.0.0/8'], 'RPF 查的是來源位址（在共享樹上則是 RP）。失敗就丟棄，避免迴圈。', 'mcast');
  q('SSM 需要哪個版本的 IGMP？需要 RP 嗎？', ['IGMPv3，不需要 RP', 'IGMPv2，需要 RP', 'IGMPv3，需要 RP', 'IGMPv1，不需要 RP'], '接收者直接指定來源 (S,G)，不必靠 RP 尋找。', 'mcast');
  q('policy-based routing 的主要用途是什麼？', ['依來源位址或應用決定下一跳，而不只看目的位址', '加快最長前綴匹配的查詢速度，降低路由器的 CPU 負擔', '把路由協定加密', '自動調整 OSPF cost'], '用 route-map 比對流量，再 set ip next-hop。', 'route');
  q('從外部連進來的流量，經過設有靜態 NAT 的 Cisco 路由器（outside → inside）。處理順序是什麼？', ['先 NAT，再查路由', '先查路由，再 NAT', '只查路由，不做 NAT', '先過出方向 ACL，再 NAT'], '目的位址要先還原成內部位址，才查得到正確的路由。inside → outside 則是先路由再 NAT。', 'nat');

  /* ---------- ENCOR 4 網路監控 ---------- */
  D('assure');
  q('Syslog 訊息 %LINEPROTO-5-UPDOWN 中的 5 代表什麼？', ['嚴重等級 5（Notification）', '介面編號 5', '這個事件第 5 次發生的計數', '設施代碼（Facility）'], '0 最嚴重、7 是 debug。5 是 Notification。', 'assure');
  q('分析器在隔著 L3 網路的另一棟大樓，要把流量複製過去，應該用哪一種？', ['ERSPAN', 'SPAN', 'RSPAN', 'NetFlow'], 'ERSPAN 用 GRE 封裝，可以跨 L3。RSPAN 只能在 L2 VLAN 內。', 'assure');
  q('Flexible NetFlow 的 flow record 中，match 與 collect 的差別是什麼？', ['match 定義關鍵欄位，collect 是附加收集的資訊', 'collect 定義關鍵欄位，match 是附加資訊', 'match 用於 IPv4，collect 用於 IPv6', '兩者完全相同'], '關鍵欄位都相同的封包會被視為同一個 flow。', 'assure');
  q('要量測兩台路由器之間的語音抖動，IP SLA 應該怎麼設定？', ['來源設 udp-jitter，對端啟用 responder', '來源設 icmp-echo，對端不用設', '兩端都設 http get', '來源設 dns，對端啟用 responder'], 'udp-jitter 需要對端 ip sla responder 才能準確計算單向數據。', 'assure');
  q('SNMP 哪個安全等級同時提供認證與加密？', ['SNMPv3 authPriv', 'SNMPv3 authNoPriv', 'SNMPv2c', 'SNMPv3 noAuthNoPriv'], 'authPriv = 認證 + 隱私（加密）。', 'assure');
  q('NETCONF 預設使用哪個連接埠與傳輸方式？', ['TCP 830，SSH', 'TCP 443，HTTPS', 'UDP 161，SNMP', 'TCP 22，Telnet'], 'RESTCONF 才是 HTTPS。', 'auto');
  q('正式環境要除錯單一介面的封包，如何降低對設備的影響？', ['先設 debug condition interface，再開啟 debug', '直接 debug all，再用 logging discriminator 過濾輸出', '把 logging console 調到 debugging', '先把設備重新開機'], '條件式除錯只輸出符合條件的內容。', 'assure');
  q('Catalyst Center Assurance 的「健康分數」主要幫助管理者做什麼？', ['快速找出表現異常的設備、用戶與應用', '自動把所有設備升級到最新的軟體版本', '取代所有的 Syslog', '計算子網路'], '把遙測資料彙整成分數與問題清單，並提供建議動作。', 'assure');

  /* ---------- ENCOR 5 資安 ---------- */
  D('sec');
  q('ACL 只有一行：deny tcp any host 10.1.1.10 eq 23，並套用在介面上。結果是什麼？', ['所有流量都被擋下', '只有 Telnet 到 10.1.1.10 被擋', '沒有任何流量被擋', '只有 TCP 流量被擋'], '結尾隱含 deny ip any any。沒有 permit，全部都擋。', 'sec');
  q('延伸 ACL 一般建議放在哪裡？', ['靠近來源', '靠近目的', '只能放在核心', '只能放在 VTY'], '可以精準比對目的，越早丟越省頻寬。標準 ACL 才放靠近目的。', 'sec');
  q('只允許從 10.1.99.0/24 用 SSH 管理設備，應該在 line vty 下使用哪個指令？', ['access-class', 'ip access-group', 'service-policy', 'ip policy route-map'], 'VTY 使用 access-class；介面才用 access-group。', 'sec');
  q('CoPP 保護的是什麼？', ['設備的控制平面（CPU）', '使用者的資料加密', '交換器的電源', 'DHCP 位址池'], '限制送往 CPU 的流量，避免路由協定與管理連線被癱瘓。', 'sec');
  q('要對每一條管理指令做授權，應該使用哪個協定？', ['TACACS+', 'RADIUS', 'LDAP', 'Kerberos'], 'TACACS+ 把 AAA 分開，可以逐條指令授權。', 'sec');
  q('關於 TACACS+ 與 RADIUS，哪些正確？（選 2 項）', ['TACACS+ 使用 TCP 49', 'RADIUS 只加密密碼欄位', 'RADIUS 加密整個封包內容', 'TACACS+ 使用 UDP 1812'], 'TACACS+ 加密整個本文；RADIUS 使用 UDP 1812／1813。', 'sec', 2);
  q('aaa authentication login default group tacacs+ local 中，local 何時生效？', ['TACACS+ 伺服器都沒有回應時', 'TACACS+ 拒絕密碼時', '永遠先檢查 local', '只在 console 登入時'], '被拒絕就是拒絕，不會往下試。只有伺服器沒回應才用下一個方法。', 'sec');
  q('MACsec（802.1AE）提供什麼保護？', ['L2 鏈路逐段加密與完整性', '端到端的 L7 加密', '只有 MAC 位址過濾', '無線網路的金鑰交換'], 'MACsec 在每段乙太網路上加解密，交換器內部是明文。', 'sec');
  q('TrustSec 中，SGT 的主要好處是什麼？', ['政策依身分群組決定，不受 IP 或 VLAN 變動影響', '自動加密園區內所有流量，不需要另外設定 MACsec', '取代路由協定', '讓交換器不需要管理 IP'], '使用者移動後 IP 改變，SGT 仍相同。', 'sda');
  q('保護 REST API 的做法，哪些正確？（選 2 項）', ['使用 HTTPS 並驗證伺服器憑證', '使用有期限的 Token 並限制權限', '把帳密寫在程式碼中方便維護', '用 HTTP 減少延遲'], '機密應放在環境變數或密碼保管庫，傳輸要加密。', 'auto', 2);
  q('次世代防火牆（NGFW）比傳統狀態防火牆多了什麼能力？', ['辨識應用程式與使用者，並整合入侵防禦', '只能依 IP 與連接埠過濾', '取代所有端點防毒軟體，並自動修補主機漏洞', '不需要維護政策'], 'NGFW 具備 L7 應用辨識、IPS、URL 過濾等功能。', 'sec');
  q('攻擊者在使用者網段私接一台 DHCP 伺服器。哪個功能可以阻擋？', ['DHCP Snooping', 'BPDU Guard', 'Storm Control', 'uRPF'], '未信任埠送出的 DHCP Offer、Ack 會被丟棄。', 'dhcp');
  q('Dynamic ARP Inspection 依據什麼判斷 ARP 是否合法？', ['DHCP Snooping 綁定表', '路由表', 'MAC 位址表的老化時間與埠號', 'STP 拓樸'], '比對 IP 與 MAC 的對應。靜態 IP 設備需要另外用 ARP ACL。', 'arp');

  /* ---------- ENCOR 6 自動化與 AI ---------- */
  D('auto');
  q('下列哪一段是合法的 JSON？', ['{"vlan": 10, "active": true}', "{'vlan': 10, 'active': true}", '{"vlan": 10, "active": True}', '{"vlan": 10, "active": true,}'], '鍵與字串要雙引號；布林是小寫；最後一項不能有逗號。', 'auto');
  q('RESTCONF 請求回應 401。最可能的原因是什麼？', ['沒有提供有效的帳密或 Token', '帳號有效，但沒有存取這個資源的權限', '網址打錯', '伺服器內部錯誤'], '401 未驗證；403 沒有權限；404 找不到；500 伺服器錯誤。', 'auto');
  q('只想修改介面描述，不影響其他設定，應該用哪個 HTTP 方法？', ['PATCH', 'PUT', 'POST', 'GET'], 'PUT 會整個取代資源。', 'auto');
  q('YANG 的用途是什麼？', ['描述設定與狀態資料的結構', '加密 API 流量', '取代 Python 的程式語言', '監控封包延遲'], 'YANG 是資料模型語言；NETCONF 與 RESTCONF 依它來傳資料。', 'auto');
  q('哪個工具預設採用 agentless 架構？', ['Ansible', 'Puppet', 'Chef', 'SaltStack（minion 模式）'], 'Ansible 用 SSH 或 API 推送。Puppet 與 Chef 傳統上在被管節點安裝 agent。', 'auto');
  q('EEM applet 中，哪個指令指定觸發條件？', ['event', 'action', 'track', 'trigger'], 'event 定義何時觸發，action 定義要做什麼。', 'auto');
  q('Python：\n\nvlans = [10, 20, 30]\nprint(vlans[1])\n\n會印出什麼？', ['20', '10', '30', '錯誤訊息'], '串列索引從 0 開始。', 'auto');
  q('RESTCONF 成功建立新資源時，通常回傳哪個狀態碼？', ['201', '200', '204', '301'], '201 Created。204 是成功但沒有內容，常見於 PUT、PATCH、DELETE。', 'auto');
  q('相對於設備，「北向 API」指的是什麼？', ['控制器提供給應用程式使用的介面', '控制器用來設定設備的介面', '設備之間的路由協定', '只能用 SNMP 的介面'], '南向才是控制器對設備。', 'auto');
  q('使用生成式 AI 產生網路設定時，哪個做法最恰當？', ['先由工程師審查並在測試環境驗證，再套用', '直接套用到正式設備以節省時間', '貼上含密碼的完整設定以提高準確度', '關閉變更管理流程'], 'AI 可能產生不存在或過時的指令，機密資訊也不應外流。', 'auto');
  q('Ansible playbook 跑第二次時顯示 changed=0。代表什麼特性？', ['冪等性', '非同步', '多型', '無狀態傳輸'], '狀態已符合目標，就不再變更。', 'auto');

  /* ---------- CCIE EI ---------- */
  D('i-net');
  q('兩台重分發路由器在 EIGRP 與 OSPF 之間雙向重分發。最能避免路由回灌的做法是？', ['重分發時標記 route tag，並在反方向拒絕該 tag', '把兩邊的 Hello 計時器調短，加快發現迴圈的速度', '所有介面改成 passive', '把 OSPF process ID 設成相同'], 'Tag 標記來源，反方向過濾，就不會繞回去。', 'redis');
  q('把 OSPF 重分發進 EIGRP 後，EIGRP 鄰居看不到任何路由。最可能漏了什麼？', ['seed metric', 'route tag', 'subnets 關鍵字', 'router-id'], 'EIGRP 對重分發路由的預設 metric 是無限大，必須指定。', 'redis');
  q('iBGP 規則：從 iBGP 鄰居學到的路由，不會再傳給誰？', ['其他 iBGP 鄰居', 'eBGP 鄰居', '本機路由表', 'IGP'], '所以需要 Full Mesh、Route Reflector 或 Confederation。', 'bgp');
  q('邊界路由器 R1 從 ISP 學到路由，內部 iBGP 鄰居 R2 看到路由但標示 inaccessible。最直接的修正是？', ['R1 對 R2 設定 next-hop-self', 'R2 提高 Weight', 'R1 對 ISP 啟用 ebgp-multihop 2', 'R2 清除 ARP 表'], 'iBGP 不改 next-hop，R2 沒有到 ISP 連線網段的路由。', 'bgp');
  q('某園區在 L3 接入層設計中，希望任何單一線路故障都在 1 秒內收斂。哪種組合最合適？', ['路由到接入層，搭配 BFD 與等價多路徑', '所有 VLAN 延伸到全網並用 802.1D STP', '關閉所有備援線路避免迴圈', '用靜態路由加人工切換'], 'L3 接入沒有 STP 封鎖，BFD 提供次秒級偵測。', 'design');
  q('OSPF 大型網路中，某分公司 Area 只有一個出口，也不需要知道外部路由細節。哪種 Area 類型最精簡？', ['Totally Stubby Area', '一般 Area', 'Not-So-Stubby Area（NSSA）', 'Backbone Area'], 'Totally Stubby 只收到一條預設路由。若分公司要自己引入外部路由，才用 NSSA。', 'ospf');
  q('MST 與 PVST+ 的交換器相連，邊界埠進入 root inconsistent 或 PVST simulation 失敗。設計上最好的做法是？', ['讓 MST region 內的 IST root 成為所有 VLAN 的 root', '讓 PVST+ 端成為部分 VLAN 的 root，另一半由 MST 端負責', '關閉所有 BPDU', '把 region 名稱改成隨機'], 'PVST simulation 要求 root 的位置對所有 VLAN 一致。', 'stp');
  q('EIGRP 路由長時間停在 Active，最後出現 SIA。哪些設計能縮小 Query 範圍？（選 2 項）', ['在 Distribution 做路由摘要', '分公司設定 EIGRP stub', '加大 AS 號', '提高 variance'], '摘要與 stub 會讓 Query 提早得到回覆。', 'eigrp', 2);
  q('跨兩個 AS 的 Anycast RP 需要互相交換活躍來源資訊，應該使用什麼？', ['MSDP', 'Auto-RP', 'BSR', 'IGMP proxy'], 'MSDP 傳遞 Source-Active 訊息。', 'mcast');
  q('設計題寫到：「現有應用必須在兩棟大樓維持同一個 L2 網段，但不能擴大 STP 範圍」。最合理的方向是？', ['在 L3 Underlay 上使用 VXLAN 延伸 L2', '用 trunk 把所有 VLAN 拉到兩棟，再調整 STP priority', '把兩棟的 STP priority 設成相同', '改用 RIP'], 'Overlay 能延伸 L2，又不讓 STP 跨越大樓。', 'design');
  D('i-sdi');
  q('SD-Access 中，兩個群組在同一個 VN（VRF）但必須互相隔離，應該用什麼？', ['SGT 與 SGACL（微分段）', '再建立一個 Underlay', '不同的 VLAN 名稱', '不同的 LISP RLOC'], 'VN 之間是巨觀隔離；同 VN 內用 SGT。', 'sda');
  q('SD-Access Edge Node 收到要送往未知目的 EID 的封包，會先做什麼？', ['向 Control Plane 送 Map-Request', '在整個 Fabric 內泛洪，等待對方回應', '丟棄並回 ICMP 錯誤', '向 ISE 詢問位置'], 'LISP 是依需求查詢（pull）模型。', 'sda');
  q('Underlay MTU 為 1500，Overlay 主機也用 1500。最可能看到什麼症狀？', ['小封包正常，大封包或檔案傳輸失敗', '所有 ping 都失敗，連同一台 Edge 內也不通', '只有廣播失敗', 'LISP 註冊失敗'], 'VXLAN 多約 50 bytes，建議 Underlay 用 jumbo（例如 9100）。', 'sda');
  q('SD-WAN 的 TLOC 由哪三個元素組成？（選 3 項）', ['System IP', 'Color', '封裝類型', 'Site ID'], 'TLOC = System IP + Color + Encapsulation。', 'sdwan', 3);
  q('想讓所有分公司只能透過總部互通（hub-and-spoke），應該在哪裡套用政策？', ['在 Controller 套用集中式控制政策', '在每台分公司的 WAN 介面設定 ACL', '在 Validator 設定路由', '在 Manager 關閉 BFD'], '集中式控制政策可過濾或改寫 OMP 路由與 TLOC。', 'sdwan');
  q('WAN Edge 的控制連線無法建立，系統時間顯示 2010 年。為什麼這會有影響？', ['憑證會被判定為尚未生效', 'BFD 計時器會變慢', 'OMP 只接受同年份的路由', 'IPsec 不支援舊日期'], '憑證有效期間檢查需要正確時間，先修正 NTP。', 'sdwan');
  q('Application-Aware Routing 依據什麼決定走哪條線？', ['BFD 量測的延遲、抖動與丟包，對照 SLA class', '介面的 OSPF cost 加上靜態設定的線路權重與優先序', '最短的 AS-Path', '線路的月租費'], '不符合 SLA 的線路會被避開。', 'sdwan');
  q('SD-WAN 中 VPN 0 與 VPN 512 的用途分別是什麼？', ['傳輸網路、帶外管理', '帶外管理、傳輸網路', '訪客、語音', '業務、備援'], 'VPN 0 是 transport，512 是 management。', 'sdwan');
  D('i-tra');
  q('MPLS L3VPN 中，RD 與 RT 的用途分別是？', ['RD 讓路由唯一，RT 控制匯入匯出', 'RD 控制匯入匯出，RT 讓路由唯一', '兩者都用來選擇標籤', '兩者都由 LDP 分配'], '最常考也最容易混淆的一對。', 'mpls');
  q('PE 之間的 VPNv4 路由都收到了，但客戶 ping 不通。traceroute 停在第一台 P 路由器。先查什麼？', ['核心介面是否啟用 mpls ip，LDP 鄰居是否建立', '客戶 PC 的 DNS', 'PE 上 VRF 的 RT import 與 export 是否對應', 'CE 的 hostname'], '控制平面正常但標籤路徑（LSP）中斷。P 不認識客戶路由，標籤沒了就丟。', 'mpls');
  q('PHP（Penultimate Hop Popping）由誰移除外層標籤？', ['倒數第二台路由器', 'Egress PE', 'Ingress PE', 'CE 路由器'], 'Egress PE 宣告 implicit-null，讓上一站先拆，省一次查表。', 'mpls');
  q('DMVPN Phase 3 讓 Spoke 直連，Hub 與 Spoke 分別需要哪個指令？', ['Hub：ip nhrp redirect；Spoke：ip nhrp shortcut', 'Hub：ip nhrp shortcut；Spoke：ip nhrp redirect', '兩邊都用 ip nhrp redirect', '兩邊都用 no ip split-horizon'], 'Hub 指路，Spoke 裝捷徑。', 'dmvpn');
  q('相較於 Phase 2，DMVPN Phase 3 的主要好處是什麼？', ['Hub 可以送摘要或預設路由，仍能 Spoke 直連', '不再需要 NHRP，Spoke 之間改用 BGP 交換位址', '不需要 Hub', '自動加密，不用 IPsec'], 'Phase 2 需要保留具體路由與下一跳，擴充性較差。', 'dmvpn');
  q('DMVPN 的 EIGRP 鄰居只有 Hub 單向看到，Spoke 收不到 Hello。Hub 最可能漏了哪個設定？', ['ip nhrp map multicast dynamic', 'ip nhrp shortcut', 'tunnel protection ipsec profile DMVPN', 'ip mtu 1400'], 'Hub 不知道要把群播複製給哪些 Spoke。', 'dmvpn');
  D('i-sec');
  q('CoPP 套用後，OSPF 鄰居開始不穩。最可能的原因是什麼？', ['OSPF 流量落入速率過低的類別', 'ACL 只能用於資料平面', 'CoPP 會關閉群播', 'OSPF 改用 TCP 傳送'], '路由協定要獨立類別並給足速率，先用只計數不丟棄的方式觀察基準。', 'sec');
  q('uRPF strict 模式在哪種情況會誤丟正常封包？', ['非對稱路由', '單一上行線路', '使用 SSH 時', '啟用 NTP 時'], 'Strict 要求回程路徑是同一介面；非對稱時改用 loose。', 'sec');
  q('EF 語音在低速 WAN 仍有抖動，介面是 1G，但電信商限速 50M。該怎麼修正？', ['父政策 shape 到 50M，子政策再做 LLQ', '在 1G 介面直接套用 LLQ，並提高語音的頻寬比例', '把語音改標 AF11', '把介面 MTU 調成 9000'], '1G 介面不會覺得壅塞，要用 shaping 製造佇列（HQoS）。', 'qos');
  q('IPv6 接入層要防止未授權設備假冒路由器，應使用什麼？', ['RA Guard', 'BPDU Guard', 'DHCP Relay', 'Root Guard'], 'RA Guard 阻擋未信任埠送出的 Router Advertisement。', 'arp');
  q('要讓 HSRP 在 ISP「上游」故障時也切換（本地介面仍是 up），應該怎麼做？', ['用 IP SLA 探測遠端並由 track 物件連動', '縮短 HSRP hello', '用 track 物件追蹤本地介面的 line-protocol 狀態', '把 preempt 關閉'], '介面沒斷，只追蹤介面不夠，需要主動探測。', 'fhrp');
  q('LISP／VXLAN Fabric 內要讓不同 VN 的使用者共用 DHCP 與 DNS，通常在哪裡處理？', ['在 Border 外的 Fusion 設備做路由洩漏', '在每台 Edge 為 DHCP 與 DNS 設定靜態 ARP 與靜態路由', '把所有 VN 合併', '在 AP 上做 NAT'], '由 Fusion 路由器或防火牆控制 VRF 間的共享服務。', 'sda');
  D('i-aut');
  q('用 NETCONF 修改 candidate 資料庫後，設備行為沒有改變。漏了哪一步？', ['commit', 'get-config', 'lock', 'close-session'], 'candidate 只是草稿，commit 後才寫入 running。', 'auto');
  q('Python 腳本要同時檢查 500 台設備，逐台執行太慢。最合適的改善是？', ['使用執行緒池或非同步 I/O，並限制同時連線數', '把 timeout 設成 0，並讓所有連線同時一次建立', '拿掉所有例外處理', '改用更長的變數名稱'], '網路 I/O 適合並行處理，但要限制併發數，避免壓垮 AAA 伺服器。', 'auto');
  q('Model-driven telemetry 相對於 SNMP polling 的優勢是什麼？', ['設備主動推送，頻率高且負擔低', '不需要資料模型', '只能在有問題時使用', '使用明碼 UDP 比較簡單'], '訂閱 YANG 路徑，由設備串流推送（gRPC、NETCONF）。', 'assure');
  q('Guest Shell 的用途是什麼？', ['在設備上的隔離 Linux 環境執行 Python', '提供訪客上網登入與帳號申請的入口網頁', '遠端桌面工具', '取代 IOS XE 的 CLI'], '可在設備本機執行腳本，也能由 EEM 觸發。', 'auto');
  q('變更管線（CI/CD）用在網路設定時，哪個順序最合理？', ['語法檢查 → 測試環境驗證 → 人工核准 → 分批部署 → 驗證', '部署全網 → 測試環境驗證 → 語法檢查 → 人工核准 → 驗證', '人工核准 → 直接部署全網', '分批部署 → 語法檢查 → 核准'], '越早發現錯誤，代價越小；分批部署可限制影響範圍。', 'auto');
  q('API 每小時 Token 過期，長時間執行的腳本應該怎麼做？', ['收到 401 時重新取得 Token 並重試一次', '每次請求前都重新登入，取得全新的 Token', '改用 HTTP 免登入', '把 Token 寫死在程式碼'], '同時要避免無限重試。', 'auto');

  /* ---------- Aruba ---------- */
  D('a-stack');
  q('防火牆依 TCP 連接埠過濾，主要在 OSI 第幾層？', ['第 4 層', '第 2 層', '第 3 層', '第 7 層'], 'TCP／UDP 連接埠屬於傳輸層。', 'osi');
  q('802.3at 與 802.3bt 屬於哪一類標準？', ['乙太網路供電（PoE）', '無線加密（WPA）', '鏈路聚合（LACP）', '快速生成樹（RSTP）'], '802.3af 15.4W、at 30W、bt 最高 60–90W（供電端）。', 'osi');
  q('哪個 IEEE 標準系列定義 Wi-Fi？', ['802.11', '802.3', '802.1Q', '802.1X'], '802.3 是乙太網路，802.1Q 是 VLAN，802.1X 是連接埠驗證。', 'rf');
  q('Wi-Fi 是半雙工，它用什麼機制避免碰撞？', ['CSMA/CA', 'CSMA/CD', 'Token Ring', 'LACP'], '無線無法邊送邊偵測碰撞，所以用「避免」（CA）。', 'rf');
  D('a-conn');
  q('AOS 10 的 WLAN 選 Bridged 模式時，使用者流量在哪裡進入有線網路？', ['在 AP 所接的交換器埠', '在 Gateway', '在 Central 雲端', '在 ClearPass'], 'AP 直接把流量放進 VLAN，所以交換器埠要 trunk 使用者 VLAN。', 'aos10');
  q('AP 只有電、沒有出現在 Central。先檢查哪一組項目？', ['AP 是否有 IP 與 DNS、能否連到網際網路、是否已指派授權', '使用者的 Wi-Fi 密碼是否正確、裝置是否支援 WPA3、訊號是否足夠', 'ClearPass 角色名稱', 'AP 的 2.4 GHz 頻道'], 'AP 要先有 IP 與 DNS、對外 443 可通，並在 GreenLake 中指派應用與授權。', 'aos10');
  q('AOS 10 中，AP 與 Gateway 之間載送 Tunneled 使用者流量使用什麼？', ['GRE', 'CAPWAP', 'VXLAN over TCP', 'L2TP'], 'CAPWAP 是 Cisco 無線的做法。', 'aos10', 1, 1);
  q('CX 接入交換器要接一台 AP，AP 管理用 VLAN 5，員工 SSID（Bridged）用 VLAN 10。埠應該怎麼設？', ['trunk native 5、allowed 5,10', 'access VLAN 5', 'access VLAN 10', 'trunk native 10、allowed 10'], 'AP 本身的流量不加標籤，走 native VLAN 5；員工流量帶 VLAN 10 標籤。', 'aos10');
  D('a-res');
  q('VSX 與 VSF 的主要差別是什麼？', ['VSX 有兩個獨立控制平面，VSF 是單一控制平面', 'VSF 有兩個獨立控制平面，VSX 是單一控制平面', 'VSX 只能用在無線', '兩者只是名稱不同'], 'VSX 用於核心與聚合，可不中斷升級；VSF 是接入層堆疊。', 'cx');
  q('VSX 的 ISL 中斷，但 keepalive 仍然正常。會發生什麼事？', ['Secondary 關閉自己的 VSX LAG 成員', 'Primary 重新開機並交出角色給 Secondary', '兩台都停止轉送', '沒有任何變化'], '避免兩台各自為政造成 split-brain。', 'cx', 1, 1);
  q('VSX 中讓兩台交換器同時擔任預設閘道的功能叫什麼？', ['Active Gateway', 'VRRP Master', 'HSRP', 'Anycast RP'], '兩台共用虛擬 IP 與 MAC，都能直接路由。', 'cx');
  q('一台 Gateway 故障時，cluster 內其他 Gateway 能無縫接手使用者，主要因為什麼？', ['使用者狀態已同步到備援 Gateway', '使用者裝置自動重新輸入密碼並驗證', 'AP 重新開機', 'DHCP 租約縮短'], 'Cluster 會為每位使用者指派主要與備援 Gateway。', 'aos10', 1, 1);
  D('a-sw');
  q('AOS-CX 上，把 1/1/5 設成 VLAN 10 的 access 埠，正確的指令是？', ['no routing、vlan access 10', 'switchport access vlan 10', 'untagged vlan 10', 'port access vlan 10'], 'untagged 是 ArubaOS-Switch（ProVision）的語法；switchport 是 Cisco。', 'cx');
  q('AOS-CX 的 trunk 埠要讓 VLAN 20 不帶標籤，應該用哪個指令？', ['vlan trunk native 20', 'vlan trunk untagged 20', 'vlan access 20', 'vlan trunk allowed 20'], 'native VLAN 的訊框不加標籤。', 'cx');
  q('AOS-CX 建立 LAG 後，要讓它使用 LACP，應該在哪裡設定？', ['interface lag 1 下的 lacp mode active', '每個實體埠下的 channel-group 1 mode active', '全域的 lacp enable', 'vsx 之下'], '沒有設定 lacp mode 就是靜態 LAG。', 'lacp');
  q('AOS-CX 設定 spanning-tree priority 2，實際的 bridge priority 是多少？', ['8192', '2', '32768', '4096'], 'CX 的值要乘以 4096。', 'stp');
  q('接入埠接終端設備，希望立刻轉送並防止使用者接交換器。CX 應設定哪些？（選 2 項）', ['spanning-tree port-type admin-edge', 'spanning-tree bpdu-guard', 'spanning-tree root-guard', 'no spanning-tree'], '等同於 Cisco 的 PortFast + BPDU Guard。', 'stp', 2);
  q('有人接錯線造成同一台交換器兩個埠互連，不想依賴 STP 時，CX 的哪個功能可以偵測？', ['Loop Protect', 'DHCP Snooping', 'UDLD', 'LLDP-MED'], 'Loop Protect 送出探測封包，收到自己的封包就處理該埠。', 'stp');
  q('CX 的 MAC 位址表中，同一個 MAC 在兩個埠之間不停移動。最可能代表什麼？', ['L2 迴圈', '正常的老化', 'DNS 錯誤', 'OSPF 重新計算'], 'MAC flapping 是迴圈或重複 MAC 的典型徵兆。', 'mac');
  q('EVPN-VXLAN 中，用來宣告主機 MAC 與 IP 的路由是哪一型？', ['Type 2', 'Type 3', 'Type 5', 'Type 1'], 'Type 3 用於 BUM，Type 5 用於 IP 前綴。', 'evpn', 1, 1);
  D('a-wlan');
  q('2.4 GHz 哪一組頻道互不重疊？', ['1、6、11', '1、5、9', '2、6、10', '1、4、8'], '每個頻道寬約 20 MHz，間隔要 5 個頻道。', 'rf');
  q('RSSI 為 −65 dBm，噪音為 −90 dBm，SNR 是多少？', ['25 dB', '155 dB', '−25 dB', '65 dB'], '−65 − (−90) = 25 dB，可以支援語音。', 'rf');
  q('AP 發射功率從 17 dBm 提高到 20 dBm，實際功率變成幾倍？', ['約 2 倍', '約 3 倍', '約 1.2 倍', '約 10 倍'], '+3 dB 約為 2 倍（50 mW → 100 mW）。', 'rf');
  q('發射功率 15 dBm、纜線損耗 2 dB、天線增益 5 dBi，EIRP 是多少？', ['18 dBm', '22 dBm', '12 dBm', '8 dBm'], '15 − 2 + 5 = 18 dBm。', 'rf');
  q('大型演講廳使用者密度很高，5 GHz 頻寬應該怎麼選？', ['20 MHz，增加可重複使用的頻道', '160 MHz，讓每人速度最快', '80 MHz，減少 AP 數量', '全部改用 2.4 GHz'], '高密度的瓶頸是空中時間與同頻干擾，不是單一用戶的峰值速率。', 'rf');
  q('6 GHz SSID 必須使用哪種安全設定？', ['WPA3 或 Enhanced Open（OWE）', 'WPA2-Personal 搭配 AES 加密', '開放不加密', 'WEP'], 'Wi-Fi 6E 規範不允許在 6 GHz 使用 WPA2 或傳統開放網路。', 'rf');
  q('哪個標準讓 AP 主動建議用戶端「換到另一台 AP」？', ['802.11v', '802.11k', '802.11r', '802.11w'], '11k 給鄰居清單、11r 快速金鑰、11w 保護管理訊框。', 'roam');
  q('AirMatch 與 ClientMatch 的分工是什麼？', ['AirMatch 規劃 AP 的頻道與功率，ClientMatch 引導用戶端', 'AirMatch 引導用戶端換 AP，ClientMatch 規劃頻道與功率', '兩者都負責驗證使用者', '兩者都是有線功能'], 'AirMatch 對象是無線電，ClientMatch 對象是用戶。', 'roam');
  q('Wi-Fi 6 的哪個技術讓 AP 在同一時間服務多個小封包用戶？', ['OFDMA', 'WPA3', 'DFS', 'WMM'], '把頻道切成多個 Resource Unit 分給不同用戶。', 'rf', 1, 1);
  D('a-rt');
  q('AOS-CX 啟用 OSPF 時，要在哪裡把介面加入 area？', ['在介面下：ip ospf 1 area 0', '在 router ospf 下用 network 指令', '在 vlan 設定下', '在全域模式下'], 'CX 沒有 network 指令，要在介面下啟用，並先在 router ospf 建立 area。', 'ospf');
  q('CX 上要建立預設路由到 10.0.0.1，正確指令是？', ['ip route 0.0.0.0/0 10.0.0.1', 'ip route 0.0.0.0 0.0.0.0 10.0.0.1', 'ip default-gateway 10.0.0.1', 'route add default 10.0.0.1'], 'AOS-CX 使用斜線長度。', 'route');
  q('兩台 CX 之間的點對點連線跑 OSPF，如何省去 DR/BDR 選舉？', ['ip ospf network point-to-point', 'ip ospf priority 255（兩端都設定）', 'passive-interface', '把 area 改成 stub'], '點對點網路類型不需要選舉，收斂更快。', 'ospf');
  q('OSPF 有兩條相同成本的路徑，CX 會怎麼做？', ['兩條都用，做 ECMP 負載分擔', '只用第一條，第二條當作備援等待', '兩條都停用', '隨機每天選一條'], 'ECMP 會依 hash 分配流量。', 'ospf');
  q('iBGP EVPN 架構中，為什麼讓 Spine 擔任 Route Reflector？', ['避免所有 Leaf 之間建立 Full Mesh', '讓 Spine 做 VXLAN 封裝', '讓 Spine 提供 DHCP', '避免在 Leaf 上使用 Loopback 位址'], 'iBGP 不會轉傳 iBGP 學到的路由，RR 解決規模問題。', 'evpn', 1, 1);
  D('a-sec');
  q('WPA3-Personal 用什麼取代 WPA2 的 PSK 四向交握弱點？', ['SAE', 'TKIP', 'WPS', 'LEAP'], 'SAE（Dragonfly）可抵抗離線字典攻擊，並提供前向保密。', 'dot1x');
  q('哪種 EAP 方法需要用戶端與伺服器都有憑證？', ['EAP-TLS', 'PEAP-MSCHAPv2', 'EAP-MD5', 'EAP-FAST（無憑證模式）'], '雙向憑證驗證，沒有密碼可被竊取。', 'dot1x');
  q('User-Based Tunneling（UBT）的主要目的是什麼？', ['把有線用戶流量送到 Gateway 套用一致的角色政策', '讓 AP 之間建立通道，在 Gateway 故障時互相備援', '增加上行頻寬', '取代 802.1X'], '有線與無線共用同一套防火牆角色政策。', 'dot1x', 1, 1);
  q('攝影機不支援 802.1X，只用 MAC 驗證。哪些措施能降低風險？（選 2 項）', ['搭配設備指紋辨識（Profiling）', '給予只能連到錄影主機的最小權限角色', '把 MAC 清單公開讓使用者自助新增', '放進員工 VLAN 以方便管理'], 'MAC 可以被偽造，要多重判斷並限制權限。', 'dot1x', 2);
  q('訪客 Wi-Fi 的基本安全設計，哪個最正確？', ['獨立角色與 VLAN，只能上網，並阻擋用戶互通', '與員工共用 SSID 與 VLAN，但使用不同的密碼', '不加密也不隔離，方便使用', '給予固定 IP 即可'], '隔離內網與用戶間流量，必要時搭配 Captive Portal 與 OWE。', 'dot1x');
  D('a-aaa');
  q('802.1X 架構中，交換器或 AP 扮演什麼角色？', ['Authenticator', 'Supplicant', 'Authentication Server', 'Certificate Authority'], '它在用戶端與 RADIUS 之間轉送 EAP。', 'dot1x');
  q('使用者已經上線，ClearPass 發現設備中毒，要立刻改變權限。使用什麼機制？', ['RADIUS CoA', 'DHCP Release', 'ARP 更新', 'SNMP Trap'], 'Change of Authorization，UDP 3799（部分設備為 1700）。', 'dot1x');
  q('AAA 三個 A 中，「記錄使用者何時上線、用了多少流量」屬於哪一個？', ['Accounting', 'Authentication', 'Authorization', 'Availability'], '驗證是你是誰，授權是能做什麼，計帳是做了什麼。', 'sec');
  q('ClearPass 回傳的角色在交換器上不存在，使用者被拒絕。哪個功能可以避免逐台建立角色？', ['Downloadable User Roles（DUR）', 'Local User Roles（LUR）樣板匯出', 'VSX sync', 'Loop Protect'], 'DUR 由 ClearPass 直接把角色內容下發到交換器。', 'dot1x', 1, 1);
  D('a-mgmt');
  q('NAE（Network Analytics Engine）是什麼？', ['在 CX 交換器上執行的監控與分析腳本引擎', 'Central 上集中分析所有流量內容的雲端防毒服務', '無線干擾器', '一種路由協定'], 'NAE agent 監看狀態，異常時自動蒐集診斷資訊或採取動作。', 'assure');
  q('UXI 感測器的用途是什麼？', ['模擬使用者持續測試 Wi-Fi 與應用體驗', '偵測干擾並自動提高鄰近 AP 的發射功率', '儲存交換器設定', '產生憑證'], '從使用者角度量測連線、DHCP、DNS 與應用反應。', 'assure');
  q('在 Central 中，要對多台設備套用相同設定，應該如何組織？', ['放進同一個 Group', '放進同一個機櫃', '使用相同的管理 IP', '使用相同的主機名稱'], 'Group 決定設定；Site 代表地理位置，用於監控與可視化。', 'aos10');
  q('要在 CX 上複製 1/1/1 的流量給分析主機，應使用什麼？', ['mirror session', 'vsx-sync', 'nae-script', 'ip sla'], '等同於 Cisco 的 SPAN。', 'assure');
  D('a-ts');
  q('使用者連上 SSID、通過驗證，但拿不到 IP。Bridged 模式下最先檢查什麼？', ['AP 上行埠是否 trunk 了該使用者 VLAN', 'RADIUS 共享金鑰是否與 ClearPass 一致', 'AP 的頻道', '憑證到期日'], '驗證已經成功，問題在 VLAN 或 DHCP 路徑。', 'aos10');
  q('用戶回報「Wi-Fi 滿格但很慢」。哪個指標最值得先看？', ['頻道使用率與重傳率', 'AP 的 LED 顏色', '交換器的開機時間', 'SSID 名稱長度'], '訊號強不代表空中不塞車。', 'rf');
  q('同一時間多個用戶 802.1X 驗證失敗，ClearPass 沒有任何紀錄。最可能是什麼問題？', ['設備與 ClearPass 之間的可達性或共享金鑰', '這些用戶剛好都打錯密碼，帳號被鎖定', '用戶憑證過期', '用戶訊號太弱'], '若是密碼或憑證問題，ClearPass 的 Access Tracker 會有拒絕紀錄。', 'dot1x', 1, 1);
  D('a-perf');
  q('WMM 有四個存取類別，哪一個優先權最高？', ['Voice（AC_VO）', 'Video（AC_VI）', 'Best Effort（AC_BE）', 'Background（AC_BK）'], 'Voice 等待時間最短，最容易搶到空中時間。', 'qos');
  q('移除 1、2、5.5、11 Mbps 等低速率的主要好處是什麼？', ['減少管理訊框佔用空中時間，並促使用戶早點漫遊', '增加 AP 的覆蓋範圍，讓遠處用戶也能連線', '支援更舊的設備', '提高加密強度'], 'Beacon 用最低必要速率傳送，速率越高佔用時間越短。', 'roam');
  q('CX 交換器上，要讓 IP 電話的 DSCP 標記被採用，應該設定什麼？', ['qos trust dscp', 'qos trust none', 'no qos', 'spanning-tree bpdu-guard'], '信任邊界設在接入層；其他埠應重新標記。', 'qos');
  q('語音 Wi-Fi 設計中，格子邊緣的建議訊號是多少？', ['−67 dBm 或更強', '−85 dBm', '−90 dBm', '−75 dBm 即可，不看 SNR'], '同時 SNR 建議 25 dB 以上，並有第二台 AP 可漫遊。', 'roam', 1, 1);

  /* ---------- 基礎補充 ---------- */
  D2('base');
  q('IPv6 主機要自動產生位址（SLAAC），需要路由器送出什麼訊息？', ['Router Advertisement（RA）', 'Neighbor Advertisement（NA）', 'DHCPv6 Reply', 'ARP Reply'], 'RA 帶有網段前綴與 A 旗標。NA 是鄰居探索的回應，相當於 ARP Reply。', 'ipv6');
  q('下列哪一個是 IPv6 link-local 位址？', ['fe80::1', '2001:db8::1', 'fc00::1', 'ff02::1'], 'fe80::/10 是 link-local；fc00::/7 是 ULA；ff02::1 是所有節點群播。', 'ipv6');
  q('防火牆把所有 ICMPv6 都擋掉，最可能造成什麼問題？', ['鄰居探索與 Path MTU Discovery 失效', '只有 ping 與 traceroute 不能用，其他功能都正常', 'DNS 自動改走 IPv4', 'SLAAC 位址變成 /128'], 'NDP 取代 ARP，走的就是 ICMPv6；PMTUD 也依賴它。', 'ipv6');

  /* ---------- ENARSI ---------- */
  D('n-l3');
  q('Area 1 設為 totally stubby 後，內部路由器會看到什麼？', ['區內路由與一條預設路由', '所有外部路由與區內路由', '只有預設路由，沒有區內路由', '所有 Type 3 路由但沒有預設路由'], 'Totally stubby 擋 Type 3、4、5，由 ABR 送出預設路由；區內的 Type 1、2 仍在。', 'ospf2');
  q('某分公司 Area 是 stub，但必須引入一條外部靜態路由。應改成哪種類型？', ['NSSA', 'Totally stubby', 'Backbone', 'Virtual link'], 'NSSA 用 Type 7 在區內傳遞，ABR 轉成 Type 5。', 'ospf2');
  q('BGP Route Reflector 從 client 收到路由，會反射給誰？', ['其他 client 與 non-client 的 iBGP 鄰居', '只有 non-client 的 iBGP 鄰居，不含其他 client', '只有 eBGP 鄰居', '不會反射，只存進自己的表'], '來自 client 的路由會反射給所有人；來自 non-client 的只反射給 client。', 'bgp2');
  q('公司接兩家 ISP，不想成為過境 AS。對外應如何過濾？', ['只宣告自己的前綴，例如 as-path 符合 ^$', '宣告全部路由但提高 MED', '只宣告預設路由給兩家 ISP', '對兩家 ISP 都設 next-hop-self'], '^$ 代表由本 AS 起源。', 'bgp2');
  q('route-map 只有一段 permit 10，match 某前綴後修改屬性，套用在 BGP 鄰居 in 方向。其他前綴會怎樣？', ['被隱含拒絕，全部收不到', '不修改，照常接受', '套用同樣的屬性', '進入 BGP 表但標為 damped'], 'route-map 最後有隱含 deny。需要加一段空的 permit 20 放行其他前綴。', 'bgp2');
  q('PBR 的 route-map 中，某段是 deny，封包符合這一段的 match。會發生什麼事？', ['不做 PBR，依一般路由表轉送', '封包被丟棄，並回應 ICMP 不可達', '繼續比對下一段', '送到 Null0'], 'PBR 的 deny 是「不要套用政策」，不是丟棄。', 'pathctl');
  q('OSPF 鄰居中間隔著電信商設備，線路中斷時介面仍是 up。如何在 1 秒內偵測？', ['在介面啟用 BFD 並讓 OSPF 使用', '把 OSPF cost 調低', '改用 broadcast 網路類型', '啟用 PortFast'], 'BFD 快速偵測轉送路徑，再通知 OSPF。', 'pathctl');
  q('EIGRP 與 OSPF 重分發後出現次佳路徑：外部 EIGRP 路由（AD 170）輸給 OSPF（110）。下列哪個做法直接修正？', ['把 OSPF external 的 AD 提高到比 170 大', '降低 EIGRP 的 Hello 與 Hold 計時器來加快收斂', '把 EIGRP AS 號改成相同', '在 OSPF 使用 passive-interface'], '例如 distance ospf external 180，讓原生的 EIGRP 外部路由勝出。', 'redis');
  q('VRF-Lite 環境中，ping 172.16.1.1 失敗，但設備明明有這條路由。最可能的原因是？', ['沒有指定 VRF，查的是全域路由表', 'VRF 不支援 ICMP', 'RD 沒有設定所以介面關閉', 'VRF 的 TTL 固定為 1'], '要用 ping vrf 名稱 172.16.1.1。', 'pathctl');
  q('OSPF ABR 對 Area 1 做 area 1 range 10.1.0.0 255.255.0.0。影響的是什麼？', ['送往其他 Area 的 Type 3 LSA', '區內的 Type 1 LSA', 'ASBR 產生的 Type 5 LSA', '所有鄰居的 Hello'], '外部路由的摘要則是在 ASBR 用 summary-address。', 'ospf2');
  D('n-vpn');
  q('DMVPN 的 NHRP 主要解決什麼問題？', ['把 Tunnel IP 對應到公網（NBMA）位址', '加密 Tunnel 內的流量並驗證對端身分', '分配 Tunnel 介面的 IP', '計算到 Hub 的最短路徑'], '加密由 IPsec 負責。', 'dmvpn');
  q('LSR 收到帶標籤的封包時，主要依據什麼轉送？', ['LFIB（標籤轉送表）', 'MAC 位址表', '目的 IP 的最長前綴', 'NetFlow 快取'], '標籤交換只看標籤，不必查 IP 路由表。', 'mpls');
  q('mGRE Tunnel 的 Spoke 介面，與一般 GRE 相比少了哪個設定？', ['tunnel destination', 'tunnel source', 'ip address', 'tunnel mode'], '目的位址由 NHRP 動態得知。', 'dmvpn');
  q('MPLS L3VPN 的兩個站台，VRF 匯出 RT 65000:1，對端匯入 RT 65000:2。結果如何？', ['對端 VRF 收不到路由', '路由正常，因為 RD 相同', '標籤自動轉換 RT', '只有 IPv6 路由會通'], '匯入的 RT 必須符合對方匯出的 RT。', 'mpls');
  q('GRE over IPsec 使用 transport mode 而不是 tunnel mode 的好處是什麼？', ['省下一層外部 IP 標頭（20 bytes）', '加密強度較高，因為多保護一層標頭', '可以不需要金鑰', '讓 GRE 支援群播'], 'GRE 已經提供外層 IP，不必再加一層。', 'vpn');
  D('n-isec');
  q('先啟用 DAI，但沒有啟用 DHCP Snooping，也沒有靜態綁定。使用者會怎樣？', ['ARP 被丟棄，無法通訊', '完全不受影響', '只有 IPv6 不通', '自動取得靜態綁定'], 'DAI 依賴 Snooping 綁定表。表是空的，全部視為不合法。', 'l2sec');
  q('IPv6 RA Guard 應該套用在哪裡？', ['面向主機的埠設為 host 角色，擋下 RA', '只套用在路由器的 loopback', '套用在上行埠，擋下所有路由器送來的 RA', '套用在 VTY 線路'], '主機不應送出 RA。上行埠要允許合法路由器的 RA。', 'ipv6');
  q('Port Security 違規模式中，哪一個會丟棄違規封包、增加計數並記錄，但不關閉埠？', ['restrict', 'protect', 'shutdown', 'err-disable'], 'protect 只丟棄、不記錄；shutdown 會關閉埠。', 'l2sec');
  q('uRPF loose 模式檢查的是什麼？', ['來源位址在路由表中存在即可', '來源必須從同一個介面回得去', '目的位址是否在 ACL 中', '封包的 TTL 是否大於 1'], 'Strict 才要求同一個介面。', 'sec');
  D('n-isvc');
  q('用戶拿到的 IP 屬於錯誤的網段。DHCP 中繼環境中，伺服器依哪個欄位決定位址池？', ['giaddr', 'ciaddr', 'siaddr', '用戶的主機名稱'], 'relay 填入收到請求的介面 IP（giaddr），伺服器依它選擇位址池。', 'dhcp');
  q('SNMPv3 使用者設定正確，但網管無法輪詢。設備日誌顯示來源被拒絕。先檢查什麼？', ['SNMP group 或 user 上套用的 ACL', '設備的 STP priority 是否為 4096 的倍數', 'NTP stratum', 'Syslog 等級'], 'SNMP 可綁定 ACL 限制來源。', 'svc');
  q('NTP 狀態顯示 stratum 16。代表什麼？', ['時間尚未同步', '與第 16 層時間源同步', '同步品質最佳', '正在使用 PTP'], '16 代表未同步。檢查可達性、UDP 123 與認證。', 'svc');
  q('IP SLA 已設定但 track 物件一直是 Down，show ip sla statistics 沒有資料。最可能漏了什麼？', ['ip sla schedule', 'ip sla responder', 'track 的 delay', 'SNMP community'], '沒有排程，探測根本沒啟動。ICMP echo 不需要 responder。', 'assure');
  q('新接的 Wi-Fi 6E AP 可以開機，但關閉了部分無線電。最可能的原因？', ['PoE 供電不足', 'VLAN 設錯', 'STP 封鎖該埠', 'DHCP 租約太短'], '很多新 AP 在 802.3af 供電下會降低功能，需要 at 或 bt。', 'svc');

  /* ---------- WLCOR ---------- */
  D('w-rf');
  q('訊號從 20 dBm 降到 14 dBm，功率剩下多少？', ['約四分之一', '約一半', '約十分之一', '約六分之一'], '每 −3 dB 減半，−6 dB 就是四分之一（100 mW → 25 mW）。', 'rf');
  q('倉庫的長走道兩側是高金屬貨架，最適合哪種天線？', ['指向性天線，沿走道方向照射', '高增益全向天線，裝在中央屋頂', '內建全向天線，側掛在貨架上', '不需要天線，提高功率即可'], '指向性天線把能量集中在走道，減少跨走道干擾。', 'wdesign');
  q('距離加倍時，自由空間路徑損耗約增加多少？', ['6 dB', '3 dB', '10 dB', '20 dB'], '自由空間損耗與距離平方成正比，加倍約 6 dB。', 'wdesign');
  q('AP 以 23 dBm 發射，手機只有 12 dBm。常見的問題是什麼？', ['手機聽得到 AP，但 AP 聽不清楚手機', '手機看不到 SSID，必須手動輸入網路名稱', 'AP 會自動關閉無線電', '頻道寬度自動減半'], '上下行不對稱。AP 功率應接近用戶端能力。', 'wdesign');
  q('語音 Wi-Fi 的驗證場勘，要在格子邊緣確認哪個條件？', ['RSSI 至少 −67 dBm，SNR 至少 25 dB', 'RSSI 至少 −80 dBm，SNR 至少 10 dB', '只要看得到 SSID 即可', 'RSSI 至少 −30 dBm'], '同時要有第二台 AP 可供漫遊。', 'wdesign');
  q('微波爐主要干擾哪個頻段？', ['2.4 GHz', '5 GHz', '6 GHz', '60 GHz'], '微波爐約在 2.45 GHz 運作。', 'rrm');
  D('w-std');
  q('Wi-Fi 7 的哪個功能讓裝置同時使用 5 GHz 與 6 GHz 連線？', ['MLO', 'OFDMA', 'TWT', 'BSS Coloring'], 'Multi-Link Operation。', 'wifistd');
  q('Beacon 屬於哪一類 802.11 訊框？', ['管理訊框', '控制訊框', '資料訊框', '擴充訊框'], '管理：Beacon、Probe、Auth、Assoc。控制：RTS、CTS、ACK。', 'wifistd');
  q('負責 Wi-Fi 產品互通性認證的是哪個組織？', ['Wi-Fi Alliance', 'IEEE', 'IETF', '各國電信主管機關（例如 NCC、FCC）'], 'IEEE 訂標準；主管機關管頻率與功率。', 'wifistd');
  q('1024-QAM 需要很高的 SNR。用戶走遠後，連線會怎樣？', ['自動降到較低的 MCS，速率變慢但更穩定', '立即斷線，必須由使用者手動重新連線', '改用更寬的頻道', '自動提高 AP 功率'], '動態速率調整會依訊號品質選擇調變方式。', 'wifistd');
  D('w-impl');
  q('Local mode 的 AP，接在接入交換器上的埠通常怎麼設定？', ['Access 埠，屬於 AP 管理 VLAN', 'Trunk，允許所有使用者 VLAN', 'Port-channel，搭配 PAgP', 'L3 介面，直接設 IP'], '使用者流量經 CAPWAP 回到 WLC，才進入使用者 VLAN。', 'c9800');
  q('Mesh 架構中，有接有線網路的 AP 角色是什麼？', ['RAP（Root AP）', 'MAP（Mesh AP）', 'WGB', 'Monitor AP'], 'MAP 透過 5 GHz 骨幹連到 RAP。', 'flex');
  q('SD-Access Fabric 無線中，用戶的資料流量怎麼走？', ['AP 用 VXLAN 直接送到 Edge Node', '全部經 CAPWAP 回到 WLC', '先到 Catalyst Center 再轉送', '由 AP 做 NAT 後送出'], '控制仍走 CAPWAP 到 WLC，資料在 Edge 進入 Fabric。', 'flex');
  q('Meraki AP 與雲端斷線時，一般會發生什麼？', ['用戶照常使用網路，但暫時無法變更設定', '所有 SSID 立即停止廣播，直到雲端恢復連線', 'AP 恢復出廠設定', '用戶流量排隊等雲端恢復'], '只有管理流量經過雲端。', 'meraki');
  D('w-op');
  q('AP 與 WLC 在不同網段，最常用哪種方式讓 AP 找到 WLC？', ['DHCP Option 43', 'DHCP Option 66', '同網段廣播', 'LLDP'], '也可使用 DNS 的 CISCO-CAPWAP-CONTROLLER。', 'c9800');
  q('CAPWAP 控制與資料通道使用哪些連接埠？', ['UDP 5246、UDP 5247', 'TCP 5246、TCP 5247', 'UDP 16666、UDP 16667', 'UDP 1812、UDP 1813'], '16666／16667 是 WLC 之間的 mobility；1812／1813 是 RADIUS。', 'c9800');
  q('C9800 上，用戶的 VLAN 設定在哪裡？', ['Policy Profile', 'WLAN Profile', 'RF Profile', 'AP Join Profile'], 'WLAN Profile 只有 SSID 與安全設定。', 'tags');
  q('WLAN 已啟用，但某一台 AP 沒有廣播這個 SSID，其他 AP 正常。最先檢查什麼？', ['這台 AP 的 Policy Tag', 'RADIUS 伺服器的共享金鑰', 'WLC 的主機名稱', '用戶的驅動程式'], 'SSID 是否廣播由 AP 貼的 Policy Tag 決定。', 'tags');
  q('要讓 AP 成為 FlexConnect，C9800 要改哪裡？', ['Site Tag 中關閉 local-site', 'RF Tag 中選擇 Flex', 'WLAN Profile 中關閉廣播', '在 AP 主控台輸入 flex enable'], '沒有勾選 Enable Local Site 的 Site Tag，會讓 AP 轉成 FlexConnect。', 'flex');
  q('更換 AP 的 Site Tag 時，會有什麼影響？', ['AP 會與 WLC 斷線並重新加入', '完全沒有影響', '只有 2.4 GHz 用戶受影響', 'WLC 會重新開機'], '應安排在維護時段。', 'tags');
  q('要抓取空中的 802.11 封包並送到 Wireshark，AP 應切換到哪個模式？', ['Sniffer', 'Monitor', 'FlexConnect', 'Bridge'], 'Monitor 用於 rogue 偵測與定位，不會把完整封包送到分析軟體。', 'flex');
  q('FlexConnect 本地交換的 SSID，在 WAN 中斷時已連線的用戶會如何？', ['繼續使用本地網路', '立即被踢下線', '改由鄰近 WLC 接管', '只能使用 IPv6'], 'AP 進入 standalone，本地交換的流量不受影響。', 'flex');
  D('w-cli');
  q('用戶輸入錯誤的 WPA2 密碼。連線會停在哪個階段？', ['四向交握', '802.11 Association', 'DHCP', 'DNS'], 'M1、M2 重複，看不到 M3。', 'wconn');
  q('CWA 的導向 ACL 中，deny 陳述式的意思是什麼？', ['這些流量不要導向，直接放行', '丟棄這些流量，並通知 ISE 記錄', '強制導向這些流量', '記錄但不處理'], '所以 DNS、DHCP 與 ISE 要寫 deny。', 'wguest');
  q('訪客在入口頁登入成功，畫面卻一直回到登入頁。最可能漏了什麼？', ['WLC 沒有允許 RADIUS CoA', 'WLAN 沒有啟用 WPA3 與 PMF', 'AP 的頻道太寬', 'DHCP 租約太長'], '登入後 ISE 靠 CoA 通知 WLC 重新授權。', 'wguest');
  q('用戶跨兩台 WLC 漫遊，兩邊的用戶 VLAN 不同。原本的 WLC 變成什麼角色？', ['Anchor', 'Foreign', 'Standby', 'Leader'], 'L3 漫遊：原 WLC 是 Anchor，新的是 Foreign，用戶 IP 不變。', 'mobility');
  q('WPA3-SAE 主要防止哪種攻擊？', ['離線字典攻擊', 'ARP 欺騙', 'DNS 汙染', '廣播風暴'], '每次猜測都要與 AP 互動，無法離線暴力破解。', 'wsec');
  q('OWE（Enhanced Open）提供什麼？', ['加密，但不驗證使用者身分', '加密並驗證使用者身分', '只有驗證，沒有加密', '只保護管理訊框'], '免密碼、個別加密，但仍可能連到假 AP。', 'wsec');
  q('大量用戶同時被踢下線，抓包看到來源偽造的 Deauth 訊框。最有效的防護是？', ['啟用 PMF（802.11w）', '隱藏 SSID 並啟用 MAC 過濾', '縮短 DHCP 租約', '改用頻道 11'], 'PMF 讓偽造的管理訊框無效；WPA3 強制啟用。', 'wsec');
  q('HA SSO 與 N+1 相比，主要差別是什麼？', ['SSO 切換時 AP 與用戶狀態保留，N+1 要重新加入', 'N+1 切換較快，因為所有 WLC 之間都有即時同步狀態', 'SSO 可以用不同型號的 WLC', 'N+1 必須兩台放在同一機櫃'], 'N+1 成本較低，但 CAPWAP 要重新建立。', 'mobility');
  D('w-mon');
  q('用戶抱怨慢，AP 的頻道使用率是 85%。下一步最合理的是？', ['找出佔用空中時間的來源：低速率用戶、過多 SSID、同頻 AP', '直接把 AP 功率調到最大，並把所有用戶集中到 2.4 GHz', '把頻道寬度加大到 160 MHz', '重新啟動 RADIUS 伺服器'], '空中已經塞車，加功率或加寬頻道通常更糟。', 'wtrbl');
  q('C9800 要追蹤單一用戶從關聯到取得 IP 的完整過程，應使用什麼？', ['Radioactive Trace（debug wireless mac）', 'debug all（搭配 logging buffered 收集）', 'show ip route', 'monitor session 1'], '只收集指定 MAC 的紀錄，對設備影響小。', 'wtrbl');
  q('Rogue AP 中，風險最高的是哪一種？', ['接在公司有線網路上的未授權 AP', '隔壁公司訊號很強、與你同頻道的 AP', '訊號最強的 AP', '使用頻道 6 的 AP'], '它可能讓外人直接進入內部網路。', 'wtrbl');
  q('昨天下午 3 點有用戶斷線，今天才回報。哪個工具最適合回頭查看？', ['Catalyst Center 的 Client 360 歷史紀錄', '現在執行 show wireless client summary', '在 AP 上抓封包', '重新開機後再觀察'], 'Assurance 保留歷史資料，可以回到當時的時間點。', 'wtrbl');
  q('Mobility 狀態顯示 Data Path Down，但 Control Path 正常。應檢查什麼？', ['防火牆是否擋住 UDP 16667', '防火牆是否擋住 UDP 5246', 'RADIUS 共享金鑰', 'AP 的國碼'], '16666 是控制，16667 是資料。', 'mobility');
  q('RRM 中，負責在用戶訊號變差時提高鄰近 AP 功率的是哪個功能？', ['Coverage Hole Detection', 'Dynamic Channel Assignment', 'CleanAir', 'Band Select'], 'DCA 管頻道；CleanAir 辨識干擾。', 'rrm');
  D('w-aut');
  q('AI-RRM 與傳統 RRM 的主要差別是什麼？', ['利用雲端分析長期資料，減少不必要的頻道變動', '改由用戶端自行決定頻道，不再需要 AP 之間互相量測', '只能在 2.4 GHz 運作', '需要使用者手動核准每次調整'], '依歷史趨勢決策，避免上班時間頻繁變更。', 'rrm');
  q('用 RESTCONF 讀取 C9800 的 AP 清單，應該送出哪種請求？', ['GET，Accept: application/yang-data+json', 'POST，Content-Type: text/plain', 'DELETE，沒有內容', 'PUT，Accept: text/html; charset=utf-8'], '讀取資料用 GET，回應格式由 Accept 指定。', 'wtrbl');
  q('呼叫 Meraki Dashboard API 時，API Key 應該怎麼處理？', ['放在環境變數或密碼保管庫', '寫在程式碼並上傳到公開儲存庫', '貼在共用的聊天室', '放在網址參數中'], '金鑰等同帳號權限，外洩就能修改整個組織。', 'meraki');
  q('NETCONF 與 RESTCONF 共同使用哪種資料模型語言？', ['YANG', 'HTML', 'SQL', 'MIB'], 'MIB 是 SNMP 使用的。', 'auto');

  /* ---------- Aruba 補充 ---------- */
  D2('a-res');
  q('VSF 堆疊為什麼建議用環狀拓樸？', ['任一條 VSF 連結中斷時，堆疊不會分裂', '可以有兩個 Conductor 同時運作', '不需要設定 split detection', '可以混用不同速率的連結'], '鏈狀中間一斷就會分裂。官方也建議同時啟用 split detection。', 'vsf');
  q('VSF 沒有指定 secondary member，Conductor 故障時會怎樣？', ['沒有 Standby 可接手，堆疊會中斷重啟', '成員 3 自動成為 Conductor，完全不中斷', '所有成員變成獨立交換器並保留設定', '沒有影響，因為 VSF 是雙控制平面'], '一定要指定 secondary，它才會擔任 Standby 同步狀態。', 'vsf');
  q('AOS 8 Cluster 中，用戶漫遊到另一台 AP 時，哪個保持不變？', ['UAC（User Anchor Controller）', 'AAC（AP Anchor Controller）', 'AP 的 BSSID', '用戶的頻道'], '用戶依 MAC 雜湊固定在同一台 UAC，所以 IP 與連線狀態不變。', 'aos8', 1, 1);
  D2('a-conn');
  q('AOS 8 架構中，AP 可以直接接在 Mobility Conductor 上嗎？', ['不行，AP 只能接在 Managed Device', '可以，而且效能更好', '只有 Remote AP 可以', '只有第一台 AP 可以'], 'Conductor 只負責管理與集中服務。', 'aos8');
  q('同一個 VLAN 內的 Instant AP 如何決定誰是 Virtual Controller？', ['自動選舉出一台 Conductor', '由 DHCP 伺服器指定', '一定是序號最小的', '每一台都是'], '第一台啟動的 AP 通常成為 Conductor，故障時自動改選。', 'iap');
  q('Tunneled SSID 在 AOS 10 中，由哪個服務自動建立 AP 與 Gateway 之間的通道？', ['Tunnel Orchestrator（OTO）', 'AirMatch', 'ClientMatch', 'NAE'], 'Central 的 OTO 服務在每台 AP 與 cluster 成員之間協調 IPsec 與 GRE 通道。', 'aos10', 1, 1);
  D2('a-sw');
  q('在 ArubaOS-Switch（2930F）上，指令 trunk 23-24 trk1 lacp 做了什麼？', ['把兩個埠做成鏈路聚合', '讓兩個埠載送多個 VLAN', '把兩個埠設為上行並關閉 STP', '啟用兩個埠的鏡像'], '在這個系統，trunk 指的是鏈路聚合；多 VLAN 用 tagged。', 'aossw');
  q('ArubaOS-Switch 的 vlan 10 → untagged 5，在 AOS-CX 要怎麼寫？', ['interface 1/1/5 → no routing → vlan access 10', 'vlan 10 → untagged 1/1/5', 'interface 1/1/5 → vlan trunk allowed 10', 'interface 1/1/5 → switchport access vlan 10'], 'CX 是在介面下指定 VLAN。', 'aossw');
  D2('a-wlan');
  q('AOS 8 要新增一個 SSID，正確的對應關係是什麼？', ['ssid-profile 與 aaa-profile 放進 virtual-ap，再放進 ap-group', 'ap-group 與 user-role 放進 ssid-profile，再放進 virtual-ap', '只要建立 ssid-profile 就會廣播', 'virtual-ap 放進 user-role，再套用到 AP'], 'AP 依所屬的 ap-group 決定廣播哪些 virtual-ap。', 'aos8');
  q('AOS 10 哪種轉送模式會依 VLAN 決定用戶走本地或走通道？', ['Mixed', 'Bridge', 'Tunnel', 'Mesh'], 'Mixed 需要為本地與通道用戶規劃各自的 VLAN。', 'aos10');
  D2('a-sec');
  q('AOS-CX 的 VLAN 100 要使用 UBT。官方文件對 DHCPv4 Snooping 的建議是？', ['不要在 UBT 用戶的 VLAN 啟用，兩者互斥', '必須啟用，UBT 才能運作', '只在上行埠啟用即可', '啟用後 UBT 會自動加密'], '同時設定時，綁定表不會有用戶資料。', 'cxsec', 1, 1);
  q('如何判斷偵測到的陌生 AP 是真正的 Rogue，而不只是鄰居？', ['確認它是否接在公司的有線網路上', '看它的訊號是否強於 −60 dBm', '看它的 SSID 是否隱藏', '看它是否使用 5 GHz'], '沒有接在內網的，屬於 Interfering。', 'awip');
  D2('a-aaa');
  q('訪客連上後能拿到 IP，但沒有跳出登入頁。初始角色應允許哪些流量？（選 2 項）', ['DNS', '到登入頁伺服器的 HTTPS', '到內部檔案伺服器的 SMB', '所有流量'], '名稱解析與登入頁必須可達；其他 HTTP 流量才會被導向。', 'arole', 2);
  q('ClearPass Access Tracker 顯示 Accept 並回傳角色 staff，但用戶在設備上仍是預設角色。最可能的原因是？', ['設備上沒有完全相同名稱的角色', '用戶密碼錯誤', 'AP 功率太低', 'ClearPass 授權過期'], '角色名稱必須存在，而且大小寫相同；或改用 DUR。', 'arole', 1, 1);
  D2('a-mgmt');
  q('遠端修改 CX 設定，怕改錯斷線。應該先執行什麼？', ['checkpoint auto 10', 'write memory', 'boot system secondary', 'vsf split-detect mgmt'], '10 分鐘內沒有確認，就會自動回到原設定。', 'cxops');
  D2('a-ts');
  q('AOS 8 用戶連上 SSID、角色正確，但連不到某台主機。哪個指令能看出是否被防火牆拒絕？', ['show datapath session table <用戶 IP>', 'show ap database', 'show vlan status', 'show ap arm history'], 'D 旗標代表該連線被拒絕。', 'awts');
  q('AP 有電、有 IP，但找不到 Controller。以下哪個最不相關？', ['用戶的 WPA3 設定', 'DHCP Option 43', 'DNS 的 aruba-conductor 紀錄', '中間防火牆是否放行 PAPI UDP 8211'], '用戶端安全設定與 AP 報到無關。', 'awts');
  D2('a-perf');
  q('DMO（Dynamic Multicast Optimization）做了什麼？', ['把群播轉成單播，用較高速率傳送', '把單播轉成群播，節省頻寬', '封鎖所有群播', '把群播改送到有線網路'], '群播在空中只能用低速率且沒有 ACK，轉單播更快、更可靠。', 'awqos');

  D2('arch');
  q('兩台 Catalyst 9500 組成 StackWise Virtual，所有 SVL 連結同時中斷。哪個機制避免兩台都當 Active？', ['Dual-Active Detection', 'BPDU Guard', 'HSRP preempt delay minimum', 'UDLD aggressive mode'], '用獨立線路的 Fast Hello 或 ePAgP 偵測，讓其中一台進入 recovery。', 'ha');
  q('關於 StackWise Virtual 的 DAD 連結，哪個敘述正確？', ['必須使用與 SVL 不同的埠', '可以和 SVL 共用同一個埠', '只能經由管理埠連接', '必須先設定 HSRP'], '共用同一個埠，就會一起中斷，失去偵測意義。', 'ha');
  D2('w-cli');
  q('用戶通過 802.1X 與四向交握，卻拿到 169.254.x.x。應該往哪裡查？', ['用戶 VLAN 的路徑與 DHCP', 'RADIUS 共享金鑰與憑證設定', '用戶的憑證到期日', 'AP 的發射功率'], '驗證與加密都成功了，剩下的是 VLAN、trunk、relay 或位址池。', 'wconn');
  D2('w-op');
  q('iPad 在 VLAN 10，Apple TV 在 VLAN 30。WLC 上的哪個功能讓 iPad 找得到它？', ['mDNS Gateway', 'DHCP Relay', 'Band Select', 'PIM Sparse Mode'], 'mDNS 使用鏈路本地群播，不會跨 VLAN，需要閘道代為回應。', 'wqos');
  q('WMM 中，語音封包（DSCP 46）應對應到哪個 User Priority？', ['UP 6', 'UP 5', 'UP 7', 'UP 0'], 'UP 6 屬於 Voice 存取類別；UP 7 保留給網路控制。', 'wqos');
  D2('a-sec');
  q('AOS-CX 開啟 DHCPv4 Snooping，但完全沒有產生綁定紀錄。全域已啟用，漏了哪裡？', ['在該 VLAN 下啟用 dhcpv4-snooping', '在使用者埠設定 trust', '啟用 OSPF', '啟用 VSX keepalive'], '全域與 VLAN 兩處都要開；上行埠設為 trust。', 'cxsec');
  q('在自己的辦公室偵測到 Rogue AP 後，哪個處理順序最恰當？', ['定位 → 關閉它所接的交換器埠 → 找到實體設備 → 記錄', '立即對所有陌生 AP 發送 Deauth', '提高自己 AP 的功率蓋過它', '更換公司 SSID 名稱後結案'], '從有線端切斷最有效也最合法。對別人的 AP 圍堵可能違法。', 'awip');
  D2('a-mgmt');
  q('AOS-CX 升級韌體時，建議把新映像放在哪裡？', ['目前沒有使用的那個分割區', '正在使用的分割區，直接覆寫', '設定檔的 checkpoint 內', 'NAE 的腳本目錄'], '保留舊版本在另一個分割區，出問題可以快速切回。', 'cxops');
  D2('a-conn');
  q('客戶想用 Central 管理 AP，採購時要避免買到哪一條產品線？', ['Instant On', 'Campus AP', 'Instant AP（IAP）', 'Unified AP'], 'Instant On 是獨立的小型企業產品線，使用自己的 App 與雲端。', 'iap');
  D2('a-perf');
  q('UXI 感測器回報 DHCP 花費 4.8 秒，關聯與 DNS 都正常。最合理的下一步是？', ['檢查 DHCP relay、位址池與伺服器回應時間', '把 AP 功率調到最大', '更換所有用戶的網卡驅動程式', '改用 6 GHz SSID'], '感測器已把問題縮小到 DHCP，不必動無線設定。', 'awqos');

  D2('field');
  q('升級 Catalyst 9300，希望新版沒有確認就自動退回舊版。應該使用什麼？', ['install activate auto-abort-timer', 'install add file activate commit', 'reload in 10', 'install remove inactive'], '倒數時間內沒有 install commit，設備就會重開並回到舊版。一行做完 activate commit 則沒有試用期。', 'upgrade');
  q('install add、activate、commit 三步中，哪一步會讓設備重新開機？', ['install activate', 'install add', 'install commit', '三步都會'], 'add 只是放入檔案並檢查；activate 會重開機啟用；commit 讓變更持續生效。', 'upgrade');
  q('Catalyst 9000 使用 install mode 時，開機變數應該指向哪裡？', ['flash:packages.conf', 'flash:cat9k_iosxe.bin', 'nvram:startup-config', 'tftp 伺服器上的映像檔'], '直接指向 .bin 是 bundle mode，官方建議使用 install mode。', 'upgrade');
  q('設定 Nexus vPC 時，為什麼要先設定 Peer-Keepalive？', ['Keepalive 沒有通，Peer-Link 就無法建立', 'Keepalive 負責傳送使用者資料', 'Keepalive 會自動建立所有 VLAN', '沒有先後順序，只是習慣'], 'Cisco 文件明確要求先設定 keepalive。', 'nxvpc');
  q('vPC 的 Peer-Link 斷線，但 Keepalive 仍正常。會發生什麼事？', ['Secondary 關閉自己的 vPC 成員埠與 SVI', 'Primary 關閉所有介面', '兩台都繼續轉送，沒有任何變化', '兩台同時重新開機'], '避免雙主。只接在 secondary 的單線設備會因此失聯。', 'nxvpc');
  q('vPC Peer-Keepalive 最不應該走哪一條路徑？', ['Peer-Link 上的 VLAN 介面', '獨立的 mgmt0 管理網路', '專用的 L3 直連線路', '獨立 VRF 的路由網路'], '走在 Peer-Link 上，兩者會一起中斷，無法判斷對方是否還活著。', 'nxvpc');
  q('客戶仍使用 Cisco 2504，想和新買的 9800 做跨控制器漫遊來分批移轉。正確的判斷是？', ['2504 不支援 IRCM，應整區一起切換', '把 2504 升級到 8.10 即可支援', '設定相同的 mobility group 名稱即可', '在 2504 上啟用 FlexConnect 即可'], 'Cisco 的 IRCM 部署指南明列 2504 不支援。', 'aireos');
  q('AireOS WLC 升級時，如何縮短 AP 的停機時間？', ['先執行 AP image predownload，再重開 WLC', '先把所有 AP 恢復原廠設定', '升級前關閉全部 WLAN', '讓 AP 逐台用 USB 升級'], '重開前 AP 已經有新映像，加入後不必再下載。', 'aireos');
  q('把 AireOS 的 AP Group 搬到 C9800，主要對應到什麼？', ['Policy Tag 與 RF Tag', 'AP Join Profile 與 Flex Profile', 'Policy Profile 的 VLAN', 'Wireless Management Interface'], 'AP Group 決定 AP 廣播哪些 WLAN 與使用哪個 RF 設定。FlexConnect Group 則對應 Flex Profile 與 Site Tag。', 'aireos');
  q('兩端光纖的燈都亮著，但一端收不到任何封包，STP 因此錯誤開啟封鎖的埠。哪個功能可以預防？', ['UDLD', 'PortFast', 'LLDP-MED', 'Storm Control'], 'UDLD 偵測單向鏈路並將埠 err-disable。兩端都必須支援並啟用。', 'l2ops');
  q('接上一台從實驗室拿回來的舊交換器後，全公司的 VLAN 都消失了。最可能的原因是？', ['它的 VTP revision 較高，覆蓋了 VLAN 資料庫', '它的 STP priority 較低，成為 Root', '它的 native VLAN 設定不同', '它沒有啟用 LLDP'], '先改成 VTP transparent、刪除 vlan.dat，再接上網路。', 'l2ops');
  q('新門市的 AOS-CX 插電後能上網，但沒有出現在 Central。最先檢查什麼？', ['GreenLake 中是否已指派應用與訂閱', '交換器的 STP 模式', 'AP 的發射功率', 'VLAN 1 是否有命名'], '設備清單、應用指派、訂閱三者缺一，就不會出現在 Central。', 'central');
  q('Central 中，Group 與 Site 的差別是什麼？', ['Group 決定設定，Site 代表地理位置與監控範圍', 'Site 決定設定，Group 代表地理位置', '兩者完全相同', 'Group 只能放 AP，Site 只能放交換器'], '一台設備會同時屬於一個 Group 與一個 Site。', 'central');
  q('UDLD aggressive 模式只設定在鏈路的其中一端，另一端沒有啟用。結果是？', ['無法有效偵測單向鏈路', '對端會自動啟用 UDLD', '鏈路速率降為一半', 'STP 會停止運作'], '所有相連設備都要支援並啟用，而且兩端模式應一致。', 'l2ops');

  D2('sec');
  q('導入有線 802.1X，哪個順序風險最低？', ['Monitor → Low-Impact → Closed', 'Closed → Low-Impact → Monitor', 'Low-Impact → Closed → Monitor', '直接使用 Closed，再逐台例外'], '先觀察哪些設備會失敗，再逐步收緊。', 'nacw');
  q('Catalyst 交換器要對主機啟用 MACsec。哪一種 802.1X host mode 不被支援？', ['multi-auth', 'single-host', 'multi-host', 'multi-domain'], 'Cisco 的 MACsec 設定指南載明不支援 multiple authentication 模式。', 'nacw');
  D2('n-isec');
  q('所有 RADIUS 伺服器同時失聯，希望使用者仍可暫時上網。應該設定什麼？', ['Critical VLAN（server dead action authorize）', 'Guest VLAN（沒有 supplicant 時使用）', 'Restricted VLAN（驗證失敗時使用）', 'Voice VLAN（IP 電話使用）'], '三種 VLAN 的觸發條件不同，伺服器失聯對應 Critical。', 'nacw');
  D2('w-impl');
  q('戶外 Mesh 中，MAP 後面要接有線攝影機。Ethernet Bridging 應該在哪裡啟用？', ['RAP 與 MAP 都要啟用', '只在 MAP 啟用', '只在 RAP 啟用', '只在 WLC 的上行埠啟用'], 'Cisco 文件要求 MAP 與 RAP 都啟用。', 'cmesh');
  D2('w-op');
  q('同一區域有兩台 RAP 要互相備援，BGN 與頻道應該怎麼設？', ['BGN 相同、頻道不同', 'BGN 不同、頻道相同', 'BGN 與頻道都相同', 'BGN 留空、頻道自動'], '相同 BGN 才能互相接手，不同頻道可避免互相干擾。', 'cmesh');
  D2('w-mon');
  q('用訊號強度估算設備位置，至少需要幾台 AP 聽到它？', ['3 台', '1 台', '2 台', '10 台'], '三邊定位至少需要三個參考點，AP 圍在外圍效果較好。', 'cmesh');

  D2('a-rt');
  q('AOS-CX 的 BGP 鄰居狀態是 Established，但沒有收到任何前綴。最可能漏了什麼？', ['在 address-family 下 activate 鄰居', '在介面下啟用 ip ospf', '在全域啟用 vsx-sync', '在 VLAN 下啟用 IGMP'], '鄰居要在 address-family ipv4 unicast 內 activate。', 'cxroute', 1, 1);
  q('AOS-CX 的 PBR 中，nexthop 與 default-nexthop 有什麼不同？', ['nexthop 蓋過路由表；default-nexthop 只在沒有明確路由時使用', 'nexthop 只用於 IPv6；default-nexthop 只用於 IPv4', 'default-nexthop 蓋過路由表；nexthop 只在沒有路由時使用', '兩者相同，只是舊名稱與新名稱'], '選錯會讓內部流量也被強制送往指定出口。', 'cxroute', 1, 1);
  D2('a-perf');
  q('AOS-CX 要讓語音佇列永遠先送、其他佇列依權重分配，應該怎麼設定？', ['最高佇列用 strict，其他用 dwrr', '全部佇列都用 strict', '全部佇列都用相同權重的 dwrr', '關閉 queue profile'], '這是官方文件列出的常見排程組合。', 'cxqos', 1, 1);
  D2('a-sw');
  q('CX 交換器上某 VLAN 的群播影像灌滿所有埠。應該先檢查什麼？', ['該 VLAN 是否啟用 IGMP snooping', '是否啟用 OSPF', 'LAG 是否為 active 模式', 'NTP 是否同步'], '沒有 snooping 時，群播會泛洪到整個 VLAN。舊版本預設沒有啟用。', 'cxqos');
  D2('a-aaa');
  q('ClearPass 收到請求後，如何決定使用哪個服務？', ['由上往下比對，使用第一個符合條件的服務', '隨機挑選一個服務', '同時執行所有符合的服務', '使用最後建立的服務'], '條件太寬的服務放在上面，會吃掉後面的請求。', 'cppm');
  q('ClearPass 中，真正決定「回傳哪個角色或 VLAN 給交換器」的物件是什麼？', ['Enforcement Profile', 'Authentication Source', 'Role Mapping Policy', 'Service Rule'], 'Enforcement Policy 負責判斷，Enforcement Profile 是實際回傳的內容。', 'cppm', 1, 1);

  /* ---------- CCNA 200-301 v2.0 ---------- */
  D('c-net');
  q('介面燈號正常，但傳大檔很慢。SW1 端的 late collision 持續增加，SW2 端的 CRC 持續增加。最可能的原因是什麼？', ['兩端雙工不一致', '兩端 VLAN 編號不一致', '光模組的波長選錯', 'STP 把其中一端封鎖'], '半雙工端看到 late collision，全雙工端看到 CRC，是雙工不一致的典型組合。', 'cable');
  q('show interfaces status 顯示某埠為 err-disabled。這代表什麼？', ['保護機制偵測到問題，自動關閉了這個埠', '管理者在這個埠輸入了 shutdown', '網路線沒有接好，或對端設備關機', '兩端的速率協商還在進行中'], 'shutdown 顯示 disabled；沒接好顯示 notconnect。err-disabled 要先查 log 找原因。', 'cable');
  q('要在 90 公尺的距離跑 10 Gb/s，應該選哪一種銅線？', ['Cat6A', 'Cat6', 'Cat5e', 'Cat5'], 'Cat6 跑 10 Gb/s 只到約 55 公尺，Cat6A 可到 100 公尺。', 'cable');
  q('兩棟大樓相距 6 公里，要用 10G 光纖連接。應該選什麼？', ['兩端都用 LR 光模組與單模光纖', '兩端都用 SR 光模組與多模光纖', '一端用 SR、一端用 LR，搭配單模光纖', '兩端都用 LR 光模組與 OM3 多模光纖'], 'LR 搭配單模可到 10 公里；SR 搭配 OM3／OM4 只有 300～400 公尺。兩端型號要相同。', 'cable');
  q('接好光纖後兩端都沒有亮燈，光模組型號也正確。最先該試什麼？', ['把其中一端的兩芯對調', '把兩端改成半雙工', '更換 VLAN 編號', '關閉 STP'], '光纖要讓這端的 Tx 接到對端的 Rx，兩芯接反就不會亮。', 'cable');
  q('容器與虛擬機最主要的差別是什麼？', ['容器共用主機的作業系統核心', '容器一定要有自己的完整作業系統', '虛擬機不能使用 VLAN', '虛擬機只能在雲端執行'], '所以容器啟動快、體積小，但隔離性比 VM 弱。', 'virtual');
  q('同一台主機上、同一個 VLAN 的兩台 VM 互相傳檔。流量會經過哪裡？', ['只經過主機內的虛擬交換器', '經過實體接入交換器再回來', '一定會經過預設閘道', '經過 Hypervisor 的管理網路'], '這類東西向流量不會離開主機，在實體交換器上抓不到。', 'virtual');
  q('PC 的位址是 10.1.1.130/25，預設閘道設成 10.1.1.1。會發生什麼事？', ['閘道不在同一個網段，無法連到其他網段', '一切正常，因為前三段相同', '只有 DNS 會失敗', 'PC 會自動改用 /24'], '/25 把網段切成 0–127 與 128–255。130 在後半段，閘道 .1 在前半段。', 'subnet');
  q('MAC 為 0050.56AB.1234，用 Modified EUI-64 產生的介面識別碼是哪一個？', ['0250:56FF:FEAB:1234', '0050:56FF:FEAB:1234', '0250:56AB:1234:FFFE', 'FFFE:0050:56AB:1234'], '中間插入 FFFE，再把第 7 個位元反轉，所以 00 變成 02。', 'client');
  q('電腦的 IPv6 只有 fe80:: 開頭的位址，連不上 IPv6 網站。應該先查什麼？', ['閘道有沒有送出 Router Advertisement', 'Link-local 位址有沒有重複', 'IPv4 的 DHCP 位址池是否用完', '交換器的 native VLAN'], 'Link-local 會自動產生，不代表有對外能力。沒收到 RA 就沒有全域位址與預設路由。', 'client');
  q('Windows 用戶拿到 169.254.20.7。哪些是合理的檢查方向？（選 2 項）', ['埠是否在正確的 VLAN', '閘道介面是否設定 ip helper-address', '網站的 A 記錄是否正確', '瀏覽器的快取是否過期'], '169.254.x.x 代表沒收到 DHCP 回應，先查 VLAN 與 relay，和 DNS 無關。', 'client', 2);
  q('在 Linux 電腦上，哪個指令可以看到預設閘道？', ['ip route show', 'ipconfig /all', 'netsh wlan show interfaces', 'ip link show'], 'ip link 只看介面狀態；ipconfig 與 netsh 是 Windows 的指令。', 'client');
  D('c-sw');
  q('交換器的埠要接 IP 電話，電話後面再接一台電腦。應該怎麼設？', ['access VLAN 給電腦，voice VLAN 給電話', '兩者放在同一個 access VLAN，再用 ACL 區分', '設成 routed port 並給兩個 IP', '設成 EtherChannel，各用一條'], '語音帶標籤走 Voice VLAN，電腦不帶標籤走 access VLAN。', 'edge');
  q('AP 從集中轉送改成本地轉送（FlexConnect），員工與訪客分屬不同 VLAN。交換器的埠要怎麼改？', ['從 access 改成 trunk，並放行兩個 VLAN', '維持 access，只要換成訪客的 VLAN 編號', '改成 routed port，並為每個 SSID 設定 IP', '關閉 PoE，改用變壓器供電'], '本地轉送時，每個 SSID 的流量直接在 AP 這個埠帶標籤出來。', 'edge');
  q('虛擬主機用兩張網卡各自獨立上線，沒有設定鏈路聚合。交換器端應該怎麼做？', ['兩個埠各自設成 trunk，不要綁 EtherChannel', '用 mode on 強制把兩個埠綁成一條 EtherChannel', '用 mode active 綁成 EtherChannel', '其中一個埠設成 shutdown'], '主機沒有聚合時，交換器硬綁會造成 MAC 跳動或斷線。', 'edge');
  q('接虛擬主機的 trunk 埠，希望主機重開機後立刻能轉送。應該用哪個指令？', ['spanning-tree portfast trunk', 'spanning-tree guard root', 'no spanning-tree vlan 1-4094', 'switchport nonegotiate'], '一般的 portfast 只對 access 埠有效。關閉 STP 會失去迴圈保護。', 'edge');
  q('接手一間公司，想確認拓樸圖和實際接線是否一致。最快的方法是什麼？', ['在每台交換器看 CDP 或 LLDP 鄰居', '在每台交換器看 ARP 表，推算對方的位置', '拔掉網路線看誰來抱怨', '看 running-config 裡每個埠的 description'], '鄰居協定會直接列出對方名稱與雙方的埠號。description 可能是舊的。', 'l2ops');
  q('Rapid PVST+ 中，希望 SW1 成為 VLAN 10 的 Root Bridge。哪個設定正確？', ['spanning-tree vlan 10 root primary', 'spanning-tree vlan 10 priority 61440', 'spanning-tree guard root', 'spanning-tree portfast default'], 'root primary 會自動把 priority 調低。61440 是最大值，最不可能當 Root。', 'stp');
  q('下游交換器不該成為 Root。在接它的埠上應該啟用什麼？', ['Root Guard', 'BPDU Guard', 'Loop Guard', 'PortFast'], 'Root Guard 收到較優的 BPDU 時暫停該埠；BPDU Guard 是收到任何 BPDU 就關閉，不適合接交換器。', 'stp');
  q('Loop Guard 主要防範哪一種情況？', ['不再收到 BPDU 時，封鎖的埠誤轉為轉送', '使用者自行接上無線分享器', '有人送出優先權更低的 BPDU', 'VLAN 清單被舊交換器覆蓋'], '例如光纖只剩單向通。Loop Guard 會把埠放進 loop-inconsistent，而不是打開。', 'stp');
  q('SW1 的 Port-channel 顯示 (SD)，成員埠顯示 (I)。對端設定為 mode passive。SW1 目前最可能是什麼設定？', ['mode passive', 'mode active', 'mode on 且對端也是 on', '沒有設定 VLAN'], '兩端都 passive 時沒有人主動協商，成員埠會獨立運作。至少一端要 active。', 'lacp');
  q('SVI 介面 Vlan30 設定了 IP 卻一直是 down/down。哪些可能是原因？（選 2 項）', ['VLAN 30 沒有建立', '沒有任何使用 VLAN 30 的埠是 up', 'Vlan30 沒有設定 description', '交換器沒有設定 hostname'], 'SVI 要 up，VLAN 必須存在，而且至少有一個承載該 VLAN 的埠是 up。', 'vlan', 2);
  q('想確認封包停在路徑上的哪一台路由器，應該用哪個工具？', ['traceroute', 'show version', 'show vlan brief', 'show inventory'], 'traceroute 逐跳增加 TTL，看得出停在哪一跳。', 'client');
  q('延伸 ping（extended ping）比一般 ping 多了什麼好處？', ['可以指定來源介面、大小與 DF 位元', '可以繞過路徑上所有設備的 ACL 檢查', '可以測試 TCP 連接埠是否開啟', '可以自動修正路由錯誤'], '指定來源可以驗證回程路由；調整大小加上 DF 可以找 MTU 問題。', 'route');
  D('c-rt');
  q('路由表有 O 10.1.0.0/16 [110/20]、S 10.1.5.0/24 [1/0]、S* 0.0.0.0/0。前往 10.1.5.9 會走哪一條？', ['10.1.5.0/24', '10.1.0.0/16', '0.0.0.0/0', '兩條 10.1 開頭的路由平均分擔'], '先比前綴長度，/24 最長。AD 只在前綴完全相同時才比較。', 'route');
  q('ip route 10.2.0.0 255.255.0.0 192.0.2.9 200 平常沒有出現在路由表。這是為什麼？', ['有 AD 更小的來源提供相同前綴', '靜態路由的 AD 不能大於 OSPF 的 110', '下一跳一定要寫介面名稱', '要先輸入 ip default-gateway'], '這是浮動靜態路由，主要路徑消失時才會出現。', 'route');
  q('[110/65] 中的兩個數字分別代表什麼？', ['管理距離、度量值', '度量值、管理距離', '優先權、頻寬', 'Area 編號、Process ID'], '前面是 AD（可信度），後面是該協定計算的成本。', 'route');
  q('同一段乙太網路上有 5 台路由器，其中兩台彼此停在 2-WAY。這代表什麼？', ['兩台都是 DROTHER，這是正常狀態', '兩端的 area 編號不同，所以停在這裡', '兩端的 hello 計時器不同，正在重試', '其中一台還沒有啟用 OSPF'], 'DROTHER 之間只到 2-WAY。area 或計時器不同時根本不會出現鄰居。', 'ospf');
  q('哪些項目不一致時，OSPF 鄰居無法建立？（選 2 項）', ['Area 編號', 'Hello 與 Dead 計時器', 'Process ID', '路由器的 hostname'], 'Process ID 只在本機有效，兩端可以不同。Router ID 則必須不同。', 'ospf', 2);
  q('沒有手動設定 router-id 時，OSPF 會優先選擇什麼？', ['最大的 Loopback IP', '最小的實體介面 IP', '最大的實體介面 IP', '管理介面的 IP'], '順序是手動設定、最大的 Loopback、最大的實體介面 IP。', 'ospf');
  q('兩台路由器直接用一條乙太網路相連，希望 OSPF 不要選 DR。應該怎麼做？', ['兩端介面都設 ip ospf network point-to-point', '兩端介面都設 ip ospf priority 255，讓兩台都當 DR', '把其中一端設成 passive-interface', '兩端都改用不同的 area'], '點對點類型不選 DR，收斂也比較快。兩端要一致。', 'ospf');
  q('show standby brief 顯示 R1 為 Standby、R2 為 Active，但 R1 的 priority 較高。最可能的原因是什麼？', ['R1 沒有設定 preempt', 'R1 的虛擬 IP 設得比 R2 大', 'HSRP 不看 priority', 'R2 的 IP 位址比較小'], '沒有 preempt 時，較高優先權的設備恢復後不會搶回 Active。', 'fhrp');
  q('IPv6 的靜態預設路由，正確的寫法是哪一個？', ['ipv6 route ::/0 2001:db8:1::1', 'ipv6 route 0.0.0.0/0 2001:db8:1::1', 'ipv6 default-gateway 2001:db8:1::1', 'ip route ::/0 2001:db8:1::1'], '::/0 代表所有 IPv6 目的地。', 'ipv6');
  q('IPv6 靜態路由的下一跳使用 fe80:: 位址時，還必須指定什麼？', ['送出的介面', '對方的 MAC 位址', 'OSPFv3 的 area', '子網路遮罩'], 'Link-local 在每個介面都可能重複，所以要寫明從哪個介面送出。', 'ipv6');
  D('c-svc');
  q('AAA 設為 group tacacs+ local。TACACS+ 伺服器回覆「密碼錯誤」時，會怎樣？', ['登入失敗，不會再試本機帳號', '自動改用本機帳號再驗證一次', '改用 enable 密碼', '直接給予唯讀權限'], '只有在伺服器「沒有回應」時才會用下一個方法。', 'mgmt');
  q('要從遠端把設定檔傳出設備，哪些方式會加密內容？（選 2 項）', ['SCP', 'SFTP', 'TFTP', 'FTP'], 'SCP 與 SFTP 走 SSH。TFTP 與 FTP 都是明碼。', 'mgmt', 2);
  q('管理交換器的登入，希望能逐條指令授權並留下紀錄。最適合的協定是？', ['TACACS+', 'RADIUS', 'SNMPv2c', 'LDAP'], 'TACACS+ 把驗證、授權、記錄分開，可以控制到單一指令。', 'mgmt');
  q('使用者輸入 www.example.com 打不開，但輸入伺服器的 IP 可以開。nslookup 回應 NXDOMAIN。這代表什麼？', ['DNS 裡沒有這個名稱', 'DNS 伺服器沒有開機', '防火牆擋住了 TCP 443', '預設閘道設定錯誤'], '伺服器有回應，只是說沒有這個名稱。沒開機或被擋會是逾時。', 'dnsrec');
  q('公司收不到外部寄來的信，網站則正常。應該先檢查哪一種 DNS 記錄？', ['MX', 'PTR', 'AAAA', 'CNAME'], 'MX 決定信要送到哪台主機。PTR 影響的是你寄出去的信會不會被當成垃圾信。', 'dnsrec');
  q('有兩筆 MX：10 mail1 與 20 mail2。外部伺服器會先送到哪一台？', ['mail1', 'mail2', '兩台輪流', '回應較快的那台'], 'MX 的數字越小越優先。', 'dnsrec');
  q('PAT 設定完成，但 show ip nat translations 是空的，電腦也上不了網。最可能漏了什麼？', ['在介面標示 ip nat inside 與 outside', '在內部介面設定 ip helper-address 指向 ISP', '在外部介面啟用 OSPF', '把 overload 改成 static'], '沒有標示內外，路由器不知道哪些流量要轉換。', 'nat');
  q('下列哪個設定會讓多台電腦共用 G0/1 的位址上網？', ['ip nat inside source list 1 interface g0/1 overload', 'ip nat inside source static 10.1.1.5 203.0.113.2', 'ip nat outside source list 1 pool P1', 'ip route 0.0.0.0 0.0.0.0 g0/1'], 'overload 就是 PAT，用連接埠區分不同電腦。', 'nat');
  q('員工在家用筆電連回公司，與兩間分公司固定互連。這兩種 VPN 分別叫什麼？', ['Remote access、Site-to-site', 'Site-to-site、Remote access', '兩者都叫 GRE', 'Split tunnel、Full tunnel'], '遠端存取由個人裝置發起；站對站由兩端的閘道建立。', 'vpn');
  q('IPsec 的 tunnel mode 和 transport mode 差在哪裡？', ['Tunnel mode 會保護整個原始 IP 封包，並加上新的 IP 標頭', 'Transport mode 會加上新的 IP 標頭並隱藏原本的位址', 'Tunnel mode 不加密，只驗證來源', '兩者只差在使用的連接埠'], '站對站常用 tunnel mode；GRE over IPsec 常用 transport mode 以節省標頭。', 'vpn');
  q('DAI（Dynamic ARP Inspection）靠什麼判斷 ARP 是否正確？', ['DHCP Snooping 建立的對應表', '交換器的 MAC 位址表', '路由器的 ARP 快取', 'DNS 的 PTR 記錄'], '所以要先啟用 DHCP Snooping。手動設定 IP 的設備要另外用 ARP ACL。', 'l2sec');
  D('c-ai');
  q('代理式 AI（Agentic AI）和一般聊天機器人，最主要的差別是什麼？', ['會自己規劃步驟並呼叫工具完成目標', '只能回答事先寫好的問題與固定的流程', '不需要任何權限就能改設定', '回答一定正確，不需要驗證'], '因為會採取行動，所以更需要權限控管、人工核准與紀錄。', 'aiops');
  q('要請 AI 分析一份交換器設定。送出前最應該先做什麼？', ['判斷資料分級，移除密碼、金鑰與客戶資訊', '把提示詞翻譯成英文，AI 才能看懂設定內容', '附上所有設備的完整設定', '要求 AI 不要列出理由'], '資料分級是提示詞的重要零件：先確認這些內容能不能交給這個服務。', 'aiops');
  q('哪一個提示詞最可能得到可用的結果？', ['你是網路工程師。依下方 log 列出三個可能原因，用表格附上驗證指令', '網路壞了，怎麼辦？', '請用你最厲害的方式修好我的網路', '告訴我所有關於 OSPF 的事'], '包含角色、任務、背景資料與輸出格式，結果才具體。', 'aiops');
  q('Infrastructure as Code 的主要好處是什麼？', ['變更有版本紀錄、可審查，也能還原', '設定放進版本庫後，就不再需要備份設備', '設備不需要更新軟體', '可以省略測試，直接上線'], '設定寫成檔案放進版本庫，用工具一致地套用到設備。', 'aiops');
  q('想用 Ansible 收集 50 台 Cisco IOS 交換器的 show version，且不改動設定。適合用哪個模組？', ['cisco.ios.ios_command', 'cisco.ios.ios_config', 'ansible.builtin.reboot', 'cisco.ios.ios_vlans'], 'ios_command 執行指令並回傳結果；ios_config 與 ios_vlans 用來修改設定。', 'aiops');
  q('log 訊息 %LINK-3-UPDOWN 中的 3 代表什麼？', ['嚴重等級 Error', '第 3 個介面', '發生了 3 次', 'Facility 編號'], '格式是「%設施-等級-代號」。0 最嚴重，7 是除錯訊息。', 'svc');
  q('網管要在介面中斷時立刻收到設備主動通知，並確認訊息有送達。應該用什麼？', ['SNMP Inform', 'SNMP Get', 'SNMP Trap', 'SNMP Walk'], 'Trap 與 Inform 都是主動通知，但只有 Inform 會要求對方回覆確認。', 'svc');
  /* ---------- 新手入門：start、ipaddr、cli ---------- */
  D2('base');
  q('兩台電腦接在同一間辦公室的同一個網路。傳檔案時，哪一種設備負責把資料送到正確的埠？', ['交換器', '路由器', '防火牆', 'DNS 伺服器'], '交換器連接同一個網路裡的設備，看 MAC 位址決定從哪個埠送出。', 'start');
  q('電腦要開啟網際網路上的網站。封包離開公司時，由哪一種設備決定往哪裡送？', ['路由器', '交換器', '無線基地台', 'DHCP 伺服器'], '路由器連接不同的網路，是離開區域網路的出口，也就是電腦設定裡的預設閘道。', 'start');
  q('哪一種地址指出封包「最後」要送到哪一台設備？', ['IP 位址', 'MAC 位址', '連接埠', 'VLAN 編號'], 'IP 位址像收件地址。MAC 位址只管這一段路先交給誰，連接埠決定交給哪個程式。', 'start');
  q('遮罩 255.255.255.0 用斜線怎麼寫？', ['/24', '/16', '/30', '/8'], '三個 255 各是 8 個 1，合計 24 個。', 'ipaddr');
  q('電腦的位址是 10.1.10.5/24。哪一台設備和它在同一個網段？', ['10.1.10.200', '10.1.11.5', '10.2.10.5', '10.10.1.5'], '/24 要比前三段。只有 10.1.10.200 的前三段同樣是 10.1.10。', 'ipaddr');
  q('在 192.168.1.0/24 裡，哪一個位址不能設給電腦？', ['192.168.1.255', '192.168.1.1', '192.168.1.100', '192.168.1.254'], '最後一個位址是廣播位址，代表網段裡的所有設備。第一個 192.168.1.0 也不能用。', 'ipaddr');
  q('提示字元是 R1>，輸入 hostname HQ 卻出現錯誤。最可能的原因是什麼？', ['還沒有進入設定模式', '名稱太短，至少要八個字', '設備的授權已經過期', '要先設定介面的 IP 位址'], '> 是使用者模式，只能查看。先輸入 enable，再輸入 configure terminal。', 'cli');
  q('路由器介面設好 IP，show ip interface brief 卻顯示 administratively down。要做什麼？', ['在該介面輸入 no shutdown', '換一條新的網路線再測試', '重新開機讓設定生效', '把 IP 位址換成另一個'], 'administratively down 代表介面被設定成關閉。路由器的介面預設就是關閉的。', 'cli');
  q('停電後，昨天改好的設定全部消失。最可能漏了哪個步驟？', ['輸入 write memory 存檔', '輸入 exit 離開設定模式', '輸入 enable 進入特權模式', '輸入 show version 檢查版本'], '設定會立刻生效，但要存檔，重開機後才會保留。', 'cli');

  D2('field');
  q('資安公告的 CVSS 向量有 AV:N/PR:N/UI:N。這代表什麼？', ['可從網路攻擊，不需登入，也不需使用者操作', '只能在本機攻擊，且需要管理者權限', '需要使用者點擊連結才會成功', '沒有任何影響，可以忽略'], '三項都是 N，代表攻擊門檻很低，要優先處理。', 'patch');
  q('設備受重大弱點影響，但兩週後才有維護時段。目前最適合的做法是什麼？', ['限制管理介面只能從管理網段連線，並監看紀錄', '等兩週後的維護時段到了再處理，期間先不做任何事', '立刻在上班時間更新全部設備', '關閉設備的 log 避免被攻擊者看到'], '先降低暴露面，同時安排測試與更新。', 'patch');
  D2('w-std');
  q('台灣開放給 Wi-Fi 的 6 GHz 頻段共 480 MHz。最多可以排幾個不重疊的 160 MHz 頻道？', ['3 個', '1 個', '7 個', '12 個'], '480 ÷ 160 = 3。美國開放 1200 MHz，才有 7 個。', 'wifistd');

  NL.bank = bank;
  NL.byId = new Map(bank.map(x => [x.id, x]));
  NL.domains = {
    base: '網路基礎', 'c-net': '基礎設施與連線', 'c-sw': '交換與接入', 'c-rt': 'IP 路由', 'c-svc': '網路服務與資安', 'c-ai': 'AI 與維運管理', arch: '架構', virt: '虛擬化', infra: '基礎設施', assure: '網路監控', sec: '資安', auto: '自動化與 AI',
    'i-net': '網路基礎設施', 'i-sdi': '軟體定義架構', 'i-tra': '傳輸技術', 'i-sec': '資安與服務', 'i-aut': '自動化與可程式化',
    field: '現場維運',
    'n-l3': 'Layer 3 技術', 'n-vpn': 'VPN 技術', 'n-isec': '基礎設施安全', 'n-isvc': '基礎服務',
    'w-rf': 'RF 基礎', 'w-std': '802.11 技術', 'w-impl': '無線網路建置', 'w-op': '無線網路運作', 'w-cli': '用戶連線', 'w-mon': '監控與管理', 'w-aut': '自動化與 AI',
    'a-stack': '網路堆疊', 'a-conn': '連線與部署', 'a-res': '韌性與虛擬化', 'a-sw': '交換', 'a-wlan': '無線網路', 'a-rt': '路由', 'a-sec': '資安', 'a-aaa': '驗證與授權', 'a-mgmt': '管理與監控', 'a-ts': '故障排除', 'a-perf': '效能最佳化'
  };
  /* 權重依各廠商公布的考綱百分比；pass 為本模擬器的目標分數。
     HPE 自 2026 年 8 月起改以工作階段公布比重，aca 與 acp 的主題權重沿用先前的主題分類，供練習抽題使用。 */
  NL.exams = [
    { id: 'base', t: '基礎能力檢測', sub: '開始 CCNP 前先確認基本功', w: { base: 100 }, sizes: [10], per: 60, pass: 80 },
    { id: 'ccna', t: 'CCNA：200-301 v2.0', sub: '2027 年 2 月 3 日開始考的新版考綱，正式考試 120 分鐘', w: { 'c-net': 25, 'c-sw': 25, 'c-rt': 20, 'c-svc': 20, 'c-ai': 10 }, sizes: [20, 40], per: 75, pass: 80 },
    { id: 'encor', t: 'CCNP／CCIE 筆試：ENCOR 350-401', sub: 'v1.2 考綱，正式考試 120 分鐘', w: { arch: 15, virt: 10, infra: 30, assure: 10, sec: 20, auto: 15 }, sizes: [20, 40], per: 75, pass: 80 },
    { id: 'enarsi', t: 'CCNP 專業考：ENARSI 300-410', sub: 'v1.1 考綱，正式考試 90 分鐘。練習時可搭配 ENCOR', w: { 'n-l3': 35, 'n-vpn': 20, 'n-isec': 20, 'n-isvc': 25 }, sizes: [20], per: 80, pass: 80 },
    { id: 'ccie', t: 'CCIE Enterprise Infrastructure 情境題', sub: '練習 Lab 需要的設計與排錯判斷。正式考試是 8 小時實作', w: { 'i-net': 30, 'i-sdi': 25, 'i-tra': 15, 'i-sec': 15, 'i-aut': 15 }, sizes: [20], per: 100, pass: 80 },
    { id: 'wlcor', t: 'CCNP／CCIE Wireless 筆試：WLCOR 350-101', sub: 'v1.0 考綱，正式考試 120 分鐘', w: { 'w-rf': 15, 'w-std': 10, 'w-impl': 10, 'w-op': 20, 'w-cli': 20, 'w-mon': 15, 'w-aut': 10 }, sizes: [20, 40], per: 75, pass: 80 },
    { id: 'field', t: '現場維運實務', sub: '升級、vPC、AireOS 移轉、鏈路健康與 Central。不對應任何證照', w: { field: 100 }, sizes: [10], per: 60, pass: 80 },
    { id: 'aca', t: 'Aruba Campus Access Associate：HPE6-A85', sub: '正式考試 60 題、90 分鐘、67% 及格。HPE 已改用工作階段公布比重，這裡依主題抽題', w: { 'a-stack': 7, 'a-conn': 10, 'a-res': 8, 'a-sw': 19, 'a-wlan': 18, 'a-rt': 9, 'a-sec': 9, 'a-aaa': 6, 'a-mgmt': 7, 'a-ts': 4, 'a-perf': 3 }, sizes: [20, 30], per: 90, pass: 67, noPro: true },
    { id: 'acp', t: 'Aruba Campus Access Professional：HPE7-A01', sub: '正式考試 75 題、120 分鐘、68% 及格。HPE 已改用工作階段公布比重，這裡依主題抽題', w: { 'a-stack': 4, 'a-conn': 8, 'a-res': 8, 'a-sw': 14, 'a-wlan': 17, 'a-rt': 13, 'a-sec': 9, 'a-aaa': 8, 'a-mgmt': 6, 'a-ts': 6, 'a-perf': 7 }, sizes: [20, 40], per: 96, pass: 68 }
  ];
}
