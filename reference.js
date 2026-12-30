'use strict';
/* 工具頁資料：Cisco 與 Aruba 指令對照、名詞解釋、證照資訊、產品近況、更新紀錄 */
window.NL = window.NL || {};
NL.cmds = [
  ['看目前設定', 'show running-config', 'show running-config'],
  ['介面摘要', 'show ip interface brief', 'show interface brief'],
  ['L2 access 埠', 'switchport mode access\nswitchport access vlan 10', 'no routing\nvlan access 10'],
  ['Trunk', 'switchport mode trunk\nswitchport trunk allowed vlan 10,20', 'no routing\nvlan trunk allowed 10,20'],
  ['Native VLAN', 'switchport trunk native vlan 99', 'vlan trunk native 99'],
  ['L3 介面', 'no switchport\nip address 10.1.1.1 255.255.255.0', 'routing\nip address 10.1.1.1/24'],
  ['鏈路聚合', 'channel-group 1 mode active', 'interface lag 1\nlacp mode active\n（實體埠）lag 1'],
  ['OSPF 啟用介面', 'network 10.1.1.0 0.0.0.255 area 0\n或 ip ospf 1 area 0', 'ip ospf 1 area 0'],
  ['靜態路由', 'ip route 10.2.0.0 255.255.0.0 10.1.1.2', 'ip route 10.2.0.0/16 10.1.1.2'],
  ['PortFast／BPDU Guard', 'spanning-tree portfast\nspanning-tree bpduguard enable', 'spanning-tree port-type admin-edge\nspanning-tree bpdu-guard'],
  ['STP Root priority', 'spanning-tree vlan 10 priority 4096', 'spanning-tree priority 1'],
  ['閘道備援', 'standby 10 ip 10.1.10.1', 'active-gateway ip 10.1.10.1（VSX）\n或 vrrp 10 address-family ipv4'],
  ['MAC 位址表', 'show mac address-table', 'show mac-address-table'],
  ['ARP 表', 'show ip arp', 'show arp'],
  ['LLDP 鄰居', 'show lldp neighbors', 'show lldp neighbor-info'],
  ['流量鏡像', 'monitor session 1 source interface g0/1', 'mirror session 1\nsource interface 1/1/1 both'],
  ['VRF', 'vrf definition GUEST\n address-family ipv4\n（介面）vrf forwarding GUEST', 'vrf GUEST\n（介面）vrf attach GUEST'],
  ['政策路由 PBR', 'route-map PBR permit 10\n set ip next-hop 10.0.0.1\n（介面）ip policy route-map PBR', 'pbr-action-list A\n 10 nexthop 10.0.0.1\n（介面）apply policy P routed-in'],
  ['QoS 信任', '（Catalyst 9000 預設信任 DSCP）\nservice-policy input MARK', 'qos trust dscp'],
  ['雙機聚合', 'vPC（Nexus）\nshow vpc', 'VSX\nshow vsx status'],
  ['韌體升級', 'install add file … activate commit', 'copy … secondary\nboot system secondary'],
  ['設定回復點', 'archive\nconfigure replace', 'checkpoint create\ncheckpoint rollback']
];
NL.terms = [
  ['AAC／UAC', 'AOS 8 Cluster 的角色：AAC 負責 AP，UAC 負責用戶。'], ['AirMatch', 'Aruba 集中規劃頻道、頻寬與功率的服務。'], ['ClientMatch', 'Aruba 引導用戶到更好 AP 的功能。'], ['CAPWAP', 'Cisco AP 與 WLC 之間的協定，UDP 5246 控制、5247 資料。'],
  ['AireOS', 'Cisco 舊款無線控制器的作業系統，例如 2504、5508、5520。'], ['BGN', 'Bridge Group Name，決定 Mesh AP 屬於哪一組。'], ['Critical VLAN', 'RADIUS 伺服器全部失聯時，讓用戶暫時使用的 VLAN。'], ['DWRR', '依權重輪流送出各佇列封包的排程方式。'],
  ['GreenLake', 'HPE 的雲端平台，管理設備清單與訂閱。'], ['IRCM', '讓用戶在 AireOS 與 9800 控制器之間漫遊的功能。'], ['MAB', '用 MAC 位址代替 802.1X 做驗證，安全性較低。'], ['MKA', 'MACsec 用來協商金鑰的協定。'],
  ['Orphan port', '只接到 vPC 其中一台的單線設備埠。'], ['RAP／MAP', 'Cisco Mesh：RAP 有接網路線，MAP 靠無線回傳。'], ['UDLD', '偵測光纖或網路線只有單向通的協定。'], ['vPC', 'Nexus 讓一條聚合跨兩台交換器的技術。'], ['ZTP', '零接觸部署，設備插電後自動下載設定。'],
  ['CleanAir', 'Cisco AP 辨識非 Wi-Fi 干擾來源的功能。'], ['CWA', '中央網頁驗證，由 ISE 提供登入頁與導向規則。'], ['DMO', 'Aruba 把群播轉成單播，提高無線傳送效率。'], ['EIRP', '天線實際輻射出去的等效功率，受法規限制。'],
  ['FlexConnect', 'Cisco 分店 AP 模式，資料在本地轉送。'], ['Mobility Conductor', 'AOS 8 的集中管理設備，舊稱 Mobility Master。'], ['MLO', 'Wi-Fi 7 同時使用多個頻段連線的技術。'], ['OFDMA', '把頻道切成小塊，一次服務多個用戶。'],
  ['OWE', '開放網路的加密技術，不驗證身分。'], ['PMF', '保護管理訊框（802.11w），防止偽造 Deauth。'], ['Policy Tag', 'C9800 把 WLAN 與 Policy Profile 配對後貼到 AP 的標籤。'], ['Rogue AP', '未授權且接在自己有線網路上的 AP。'],
  ['RRM', 'Cisco 自動調整頻道與功率的機制。'], ['SAE', 'WPA3-Personal 的密碼驗證方式，抵抗離線猜測。'], ['UXI', 'Aruba 模擬使用者體驗的感測器。'], ['WMM', '無線的 QoS，分成四個優先等級。'],
  ['Agentic AI', '會自己拆解目標、呼叫工具並判斷下一步的 AI。給它的權限要從唯讀開始。'], ['APSP', 'Cisco 9800 專門修補 AP 端問題的小更新，不必升級整個控制器版本。'], ['CVSS', '弱點嚴重程度的評分，0 到 10 分。還要搭配是否有人利用來決定急迫性。'], ['IaC', '把設定寫成檔案並用版本控管，審查後再自動套用。'], ['LSR／SSR', 'AOS-CX 的長期支援版與短期支援版。正式環境通常選長期支援版。'], ['MCP', '讓 AI 連接外部工具與資料的開放協定。'], ['MX／PTR', 'DNS 記錄：MX 指出收信主機，PTR 由 IP 反查名稱。'], ['TDR', '交換器內建的銅線測試，可估計線斷在幾公尺處。'],
  ['ACL', '存取控制清單。由上往下比對，符合就執行，最後隱含拒絕。'], ['AD 管理距離', '路由來源的可信度，越小越優先。', '管理距離'], ['AS 自治系統', '同一組織管理、對外政策一致的網路，BGP 用 AS 號識別。', '自治系統'], ['BFD', '快速偵測鄰居失效的輕量協定，可達次秒級。'],
  ['BPDU', 'STP 交換器之間交換的控制訊框。'], ['BUM', '廣播、未知單播、群播三種需要泛洪的流量。'], ['CoA', 'RADIUS 在連線中途變更授權。'], ['CoPP', '限制送往設備 CPU 的流量，保護控制平面。'],
  ['DHCP Snooping', '只信任指定埠的 DHCP 回應，阻擋私接伺服器。'], ['DR／BDR', 'OSPF 在廣播網路上選出的代表與備援，減少鄰接數量。'], ['DSCP', 'IP 標頭中 6 bits 的優先等級標記。'], ['ECMP', '同時使用多條相同成本的路徑。'],
  ['EVPN', '用 BGP 傳遞 MAC 與 IP 位置的控制平面。'], ['FHRP', '閘道備援協定的總稱：HSRP、VRRP、GLBP。'], ['GRE', '把封包再包一層 IP 的通道協定，不加密。'], ['HSRP', 'Cisco 專屬的閘道備援協定。'],
  ['iBGP／eBGP', '同一個 AS 內／不同 AS 之間的 BGP 連線。'], ['ISL', 'VSX 兩台交換器之間同步狀態的專用連線。'], ['LACP', '開放標準的鏈路聚合協商協定。'], ['LISP', '把端點身分與位置分開的查詢協定，SD-Access 的控制平面。'],
  ['LSA', 'OSPF 用來描述拓樸的資訊單位。'], ['MACsec', '在乙太網路每一段鏈路上加密。'], ['MTU', '一次能送出的最大封包，乙太網路預設 1500 bytes。'], ['NAE', 'AOS-CX 內建的監控分析腳本引擎。'],
  ['NAT／PAT', '轉換 IP 位址；PAT 再用連接埠讓多台共用一個 IP。'], ['NETCONF', '以 SSH 傳送 XML 的設備設定協定，TCP 830。'], ['OMP', 'SD-WAN 控制平面使用的路由協定。'], ['QoS', '壅塞時決定誰先走的機制。'],
  ['RADIUS', '網路接入驗證常用協定，UDP 1812／1813。'], ['RESTCONF', '以 HTTPS 傳送 JSON 或 XML 的設備 API。'], ['RF', '無線電頻率，泛指無線環境與訊號。'], ['RPF', '反向路徑檢查，群播用來避免迴圈。'],
  ['RSSI', '接收訊號強度，單位 dBm，越接近 0 越強。'], ['RT／RD', 'MPLS VPN：RT 控制匯入匯出，RD 讓路由唯一。'], ['SGT', 'TrustSec 的群組標籤，政策依身分而非 IP。'], ['SNR', '訊號與噪音的差距，越大越好。'],
  ['SPAN', '把流量複製一份到監看埠。'], ['SVI', '交換器上代表 VLAN 的虛擬 L3 介面。'], ['TACACS+', '設備管理驗證協定，可逐條指令授權，TCP 49。'], ['TLOC', 'SD-WAN 的線路端點：System IP、Color、封裝。'],
  ['Trunk', '用 802.1Q 標籤同時載送多個 VLAN 的連線。'], ['TTL', '封包壽命，每過一台路由器減 1。'], ['UBT', '交換器把有線用戶流量用通道送到 Gateway。'], ['VLAN', '把一台交換器切成多個獨立的廣播網域。'],
  ['VNI', 'VXLAN 的 24 位元網段編號。'], ['VRF', '一台設備上的多張獨立路由表。'], ['VRRP', '開放標準的閘道備援協定。'], ['VSF', 'Aruba 接入交換器的堆疊技術，單一控制平面。'],
  ['VSX', 'Aruba 核心交換器的高可用技術，兩個獨立控制平面。'], ['VTEP', '負責封裝與解封裝 VXLAN 的端點。'], ['VXLAN', '把 L2 訊框包進 UDP，跨越 L3 網路。'], ['YANG', '描述設備設定與狀態結構的資料模型語言。']
];
NL.certs = [
  ['CCNA', '200-301 CCNA（v2.0 自 2027-02-03 起，之前考 v1.1）', '120 分鐘', '基礎設施與連線 25%、交換與接入 25%、IP 路由 20%、服務與資安 20%、AI 與維運 10%'],
  ['CCNP Enterprise', '350-401 ENCOR（v1.2）＋ 一科專業考試', 'ENCOR 120 分鐘；專業考試 90 分鐘', '架構 15%、虛擬化 10%、基礎設施 30%、監控 10%、資安 20%、自動化與 AI 15%'],
  ['CCNP Enterprise 專業考', '300-410 ENARSI（v1.1）', '90 分鐘', 'Layer 3 35%、VPN 20%、資安 20%、基礎服務 25%'],
  ['CCNP Wireless', '350-101 WLCOR（v1.0）＋ 一科專業考試', 'WLCOR 120 分鐘', 'RF 15%、802.11 10%、建置 10%、運作 20%、用戶連線 20%、監控 15%、自動化與 AI 10%'],
  ['CCIE Enterprise Infrastructure', 'ENCOR 筆試 ＋ 8 小時 Lab（v1.1）', 'Design 3 小時；實作與最佳化 5 小時', '將加入 1 小時 AI 模組、Design 改為 2 小時。預定 2028 年 2 月上線，Cisco 標示待確認'],
  ['CCIE Wireless', 'WLCOR 筆試 ＋ 8 小時 Lab（v1.1）', '8 小時實作', 'RF 15%、有線園區 10%、企業無線 25%、安全 20%、無線服務 20%、自動化 10%。AI 模組預定 2028 年 6 月，待確認'],
  ['Aruba Campus Access Associate', 'HPE6-A85', '60 題、90 分鐘、67% 及格', '規劃 13%、設定 32%、維運 22%、排錯 25%、最佳化 8%'],
  ['Aruba Campus Access Professional', 'HPE7-A01', '75 題、120 分鐘、68% 及格', '規劃 21%、設定 26%、維運 15%、排錯 24%、最佳化 14%'],
  ['Aruba Campus Access Mobility Expert', 'HPE7-A07 筆試 ＋ HPE4-A51 實作', '筆試 70 題、120 分鐘、67% 及格', '規劃 23%、設定 21%、維運 8%、排錯 30%、最佳化 18%'],
  ['Aruba Switching Associate', 'HPE6-A86', '60 題、90 分鐘、73% 及格', '網路基礎 24%、產品 21%、設定 22%、排錯 17%、管理 16%'],
  ['Aruba Switching Professional', 'HPE7-A08', '75 題、120 分鐘、65% 及格', '規劃 18%、設定 33%、排錯 27%、維運與最佳化 22%']
];
/* 最後查核日與更新紀錄：每兩週檢視時更新。每筆：[日期, 標題, 說明, 站內連結, 官方文件代號] */
NL.checked = '2026 年 12 月 28 日';
NL.news = [
  ['2026-12-28', 'CCNA 改版到 v2.0', '2027 年 2 月 3 日開始考。加入代理式 AI、提示詞、DNS 記錄與更多排錯。', 'map', 'x-ccna'],
  ['2026-12-28', 'CCIE 實作加入 AI 模組', 'Data Center 從 2027 年 6 月開始。Enterprise Infrastructure 預定 2028 年 2 月、Wireless 2028 年 6 月，都還待確認。', 'lesson-aiops', 'x-aidoo'],
  ['2026-12-28', 'Aruba 無線有重大弱點', 'AOS-8 與 AOS-10 多個弱點不需登入就能攻擊，請對照自己的版本。', 'lesson-patch', 'h-sb05162'],
  ['2026-12-28', 'Cisco 9800 的強化版本要搭配 APSP', '只裝強化版，WPA3 或 802.11r 用戶可能連不上。', 'lesson-patch', 'c-hard26'],
  ['2026-12-28', 'HPE 考試比重改用工作階段公布', '分成規劃、設定、維運、排錯、最佳化，不再列出各技術主題的百分比。', 'map', 'x-acp']
];
/* 產品近況：[產品, 用途, 近況, 官方文件代號] */
NL.gear = [
  ['Cisco C9350', '園區接入，可堆疊', 'IOS XE 26.x。Cisco 列為 Catalyst 3850 與部分 9300 機型的升級路徑', 'c-9000'],
  ['Cisco C9550', '固定式匯聚與核心', '最多 96 埠 50G、4 埠 400G 上行。1RU 機型是 Catalyst 9500 的升級路徑', 'c-9000'],
  ['Cisco C9610', '模組化核心', '搭配轉接器可沿用部分 Catalyst 9600 線卡，支援 StackWise Virtual', 'c-9000'],
  ['Catalyst 9200～9600', '園區接入到核心', '仍持續更新，已有 IOS XE 26.2.x', 'c-xe26'],
  ['Catalyst 9800／CW9800', '無線控制器', '2026 年 8 月起的強化版本需搭配 APSP', 'c-hard26'],
  ['Aruba CX（AOS-CX 10.18）', '園區與資料中心交換器', '新增 Mist 雲端管理、跨大版本 ISSU、MCP 端點、RADIUS 負載平衡', 'a-1018'],
  ['AOS-CX 10.18 的支援期', '選版本前先看', '屬於短期支援版（SSR），只支援首次發布後 1 年。求穩定請選長期支援版', 'a-1018s'],
  ['Aruba 無線（AOS-8、AOS-10）', '控制器、Gateway、AP', '2026 年 10 月有重大資安公告，請先更新', 'h-sb05162'],
  ['HPE Mist 與 Aruba Central', '雲端管理平台', '新增會自動處理問題的代理：缺少 VLAN、私接 DHCP、DFS、漫遊', 'h-sdn26']
];
