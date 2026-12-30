'use strict';
/* 指令白話說明：課程的「實際指令」與實驗室的「指令說明」共用。
   每筆規則是 [指令樣式, 說明]。由上往下比對，第一個符合的生效，所以越具體的要放越前面。
   樣式裡的 * 代表一個以上的字，說明裡用 $1、$2… 取出來用。新增指令時照著加一行即可。 */
window.NL = window.NL || {};
{
  const RULES = [
    /* ---------- 模式切換 ---------- */
    ['enable', '進入特權模式，提示字元從 > 變成 #'], ['disable', '回到使用者模式'], ['configure terminal', '進入設定模式，開始修改設定'], ['conf t', 'configure terminal 的縮寫，進入設定模式'],
    ['exit', '退回上一層'], ['end', '直接回到特權模式'], ['write memory', '把目前的設定存起來，重開機才不會消失'], ['write', '把目前的設定存起來，重開機才不會消失'], ['copy running-config startup-config', '把目前的設定存起來，重開機才不會消失'], ['do *', '在設定模式裡執行查看指令：$1'],
    ['hostname *', '把設備名稱改成 $1'], ['terminal length *', '設定一次顯示幾行'],
    /* ---------- 介面 ---------- */
    ['interface range *', '一次進入多個介面：$1'], ['interface lag *', '進入鏈路聚合 LAG $1，成員埠共用這裡的設定'], ['interface port-channel*', '進入 Port-channel $1，成員埠共用這裡的設定'], ['interface po*', '進入 Port-channel $1，成員埠共用這裡的設定'],
    ['interface vlan *', '進入 VLAN $1 的虛擬介面（SVI），通常當這個 VLAN 的閘道'], ['interface vlan*', '進入 VLAN $1 的虛擬介面（SVI），通常當這個 VLAN 的閘道'], ['interface *.*', '進入子介面 $1.$2，一條實體線可以服務多個 VLAN'], ['interface *', '進入介面 $1，接下來的設定只影響它'],
    ['no shutdown', '啟用這個介面或功能'], ['shutdown', '關閉這個介面或功能'], ['description *', '寫備註：$1'], ['speed auto', '速率自動協商'], ['duplex auto', '雙工自動協商'],
    ['no routing', '把這個埠改成二層（交換）模式'], ['routing', '把這個埠改成三層（路由）模式'], ['no switchport', '把這個埠改成三層（路由）模式'], ['switchport', '把這個埠改成二層（交換）模式'],
    ['ip address * *', '設定 IP 位址 $1，遮罩 $2'], ['ip address *', '設定 IP 位址 $1'], ['no ip address', '移除 IP 位址'],
    /* ---------- VLAN 與 Trunk ---------- */
    ['vlan access *', '這個埠屬於 VLAN $1'], ['vlan trunk native *', '沒有標籤的訊框歸到 VLAN $1'], ['vlan trunk allowed *', '這條 trunk 允許 VLAN $1 通過'], ['vlan *', '建立（或進入）VLAN $1'], ['name *', '取名為 $1'], ['voice', '標記為語音用的 VLAN'],
    ['switchport mode access', '固定成 access 埠，用來接電腦等終端設備'], ['switchport mode trunk', '固定成 trunk 埠，一條線走多個 VLAN'], ['switchport access vlan *', '這個埠屬於 VLAN $1'], ['switchport voice vlan *', '電話的語音走 VLAN $1'],
    ['switchport trunk encapsulation dot1q', 'trunk 使用 802.1Q 標籤'], ['switchport trunk native vlan *', '沒有標籤的訊框歸到 VLAN $1'], ['switchport trunk allowed vlan add *', '在原本的清單加上 VLAN $1'], ['switchport trunk allowed vlan remove *', '從清單移除 VLAN $1'], ['switchport trunk allowed vlan *', '只允許 VLAN $1 通過，會取代原本的清單'], ['switchport nonegotiate', '關閉自動協商 trunk'],
    ['encapsulation dot1q *', '這個子介面處理 VLAN $1 的標籤'],
    /* ---------- 鏈路聚合 ---------- */
    ['channel-group * mode active', '加入聚合群組 $1，主動用 LACP 協商'], ['channel-group * mode passive', '加入聚合群組 $1，等對方先發 LACP'], ['channel-group * mode *', '加入聚合群組 $1，模式 $2'], ['lacp mode *', 'LACP 使用 $1 模式'], ['lag *', '把這個埠加入 LAG $1'],
    /* ---------- Spanning Tree ---------- */
    ['spanning-tree portfast trunk', '這個 trunk 接的是主機，接上就立刻轉送'], ['spanning-tree portfast', '這個埠接終端設備，接上就立刻轉送'], ['spanning-tree bpduguard enable', '收到 BPDU（有人誤接交換器）就關閉這個埠'], ['spanning-tree bpdu-guard', '收到 BPDU（有人誤接交換器）就關閉這個埠'], ['spanning-tree port-type admin-edge', '這個埠接終端設備，接上就立刻轉送'], ['spanning-tree guard root', '不讓下游設備搶走 Root 身分'],
    ['spanning-tree mode *', 'Spanning Tree 使用 $1 模式'], ['spanning-tree vlan * priority *', '把 VLAN $1 的優先權設成 $2，數字越小越可能當 Root'], ['spanning-tree vlan * root primary', '讓這台成為 VLAN $1 的 Root'], ['spanning-tree priority *', '優先權設成 $1 × 4096，越小越可能當 Root'], ['spanning-tree', '啟用 Spanning Tree，防止迴圈'], ['loop-protect', '偵測到迴圈就關閉這個埠'],
    /* ---------- 路由 ---------- */
    ['ip routing', '啟用路由功能'], ['no ip route *', '刪除靜態路由 $1'], ['ip route 0.0.0.0 0.0.0.0 * *', '備援的預設路由，下一跳 $1，管理距離 $2'], ['ip route 0.0.0.0 0.0.0.0 *', '預設路由：不知道怎麼走的都交給 $1'], ['ip route 0.0.0.0/0 * distance *', '備援的預設路由，下一跳 $1，管理距離 $2'], ['ip route 0.0.0.0/0 *', '預設路由：不知道怎麼走的都交給 $1'],
    ['ip route */* * distance *', '備援路由：去 $1/$2 走 $3，管理距離 $4'], ['ip route */* *', '去 $1/$2 的封包交給 $3'], ['ip route * * * *', '備援路由：去 $1（遮罩 $2）走 $3，管理距離 $4'], ['ip route * * *', '去 $1（遮罩 $2）的封包交給 $3'],
    ['router ospf *', '啟用 OSPF，行程編號 $1（只在本機有意義）'], ['router bgp *', '啟用 BGP，自己的 AS 編號是 $1'], ['router-id *', '設定這台路由器在協定裡的識別碼 $1'],
    ['no network *', '不再宣告這個範圍：$1'], ['network * mask *', '用 BGP 宣告網段 $1，遮罩要和路由表一致'], ['network * * area *', 'IP 符合 $1（反向遮罩 $2）的介面加入 OSPF Area $3'], ['area *', '建立 OSPF Area $1'],
    ['passive-interface default', '所有介面預設都不送 OSPF Hello'], ['no passive-interface *', '$1 要送 OSPF Hello，才能建立鄰居'], ['passive-interface *', '$1 只宣告網段，不送 OSPF Hello'], ['default-information originate', '把預設路由發給其他 OSPF 路由器'], ['auto-cost reference-bandwidth *', '計算成本的參考頻寬改成 $1 Mbps'],
    ['ip ospf network point-to-point', '這條線只有兩台，不必選 DR'], ['no ip ospf hello-interval', '把 Hello 間隔改回預設值'], ['ip ospf * area *', '這個介面加入 OSPF $1 的 Area $2'], ['ospfv3 * ipv6 area *', '這個介面用 OSPFv3 $1 加入 Area $2（IPv6）'], ['neighbor * remote-as *', 'BGP 鄰居 $1，對方的 AS 是 $2'],
    /* ---------- 閘道備援 ---------- */
    ['standby version *', '使用 HSRP 第 $1 版'], ['standby * ip *', 'HSRP 群組 $1 的虛擬 IP 是 $2，用戶的閘道填它'], ['standby * priority *', 'HSRP 群組 $1 的優先權 $2，越大越優先'], ['standby * preempt*', 'HSRP 群組 $1：恢復後可以搶回 Active'], ['standby * track *', 'HSRP 群組 $1：追蹤 $2，出問題就降低優先權'],
    ['vrrp * address-family *', '建立 VRRP 群組 $1，虛擬閘道用'], ['address * primary', '虛擬 IP 是 $1，用戶的閘道填它'], ['priority *', '優先權 $1，越大越優先'],
    /* ---------- DHCP、DNS、NTP ---------- */
    ['ip helper-address *', '把 DHCP 廣播轉送給伺服器 $1'], ['ip name-server *', 'DNS 伺服器是 $1'], ['ip domain lookup', '允許設備查詢 DNS'], ['ip domain name *', '網域名稱是 $1，產生金鑰前要先設'],
    ['ntp server * *', '向 $1 校時'], ['ntp server *', '向 $1 校時'], ['ntp trusted-key *', '信任編號 $1 的金鑰'], ['ntp authentication-key *', '設定 NTP 金鑰'], ['ntp authenticate', '只相信通過驗證的時間來源'], ['ntp enable', '啟用 NTP 校時'],
    /* ---------- NAT ---------- */
    ['ip nat inside source list * interface * overload', '符合 ACL $1 的來源，全部共用 $2 的 IP 上網（PAT）'], ['ip nat inside source static *', '固定對應，讓外面連得進內部主機：$1'], ['ip nat inside', '這個介面是內部'], ['ip nat outside', '這個介面是外部'],
    /* ---------- ACL ---------- */
    ['no ip access-list extended *', '刪除 ACL $1'], ['ip access-list extended *', '建立（或進入）延伸 ACL：$1'], ['access-list ip *', '建立（或進入）ACL：$1'], ['access-list * permit any', 'ACL $1：允許所有來源'], ['access-list * permit * *', 'ACL $1：允許來源 $2（反向遮罩 $3）'], ['access-list * deny *', 'ACL $1：拒絕來源 $2'],
    ['ip access-group * in', '把 ACL $1 套在進來的方向'], ['ip access-group * out', '把 ACL $1 套在出去的方向'], ['apply access-list ip * routed-in', '把 ACL $1 套在路由流量進來的方向'],
    ['permit ip any any', '其他流量全部允許'], ['deny ip any any', '其他流量全部拒絕'], ['permit *', '允許：$1'], ['deny *', '拒絕：$1'], ['* permit any any any*', '第 $1 條：其他流量全部允許'], ['* permit any * *', '第 $1 條：允許 $2 到 $3'], ['* deny any * *', '第 $1 條：拒絕 $2 到 $3'],
    /* ---------- 設備登入 ---------- */
    ['enable secret *', '設定進入特權模式的密碼（加密保存）'], ['username * privilege * secret *', '建立帳號 $1，權限等級 $2（15 最高）'], ['user * group * password*', '建立帳號 $1，群組 $2'], ['crypto key generate rsa modulus *', '產生 $1 位元的金鑰，SSH 需要它'], ['ip ssh version *', '只使用 SSH 第 $1 版'], ['ip scp server enable', '允許用 SCP 加密傳檔'], ['ssh server vrf mgmt', '只在管理網路開放 SSH'],
    ['line vty * *', '進入遠端登入的設定（連線 $1 到 $2）'], ['line console *', '進入主控台連線的設定'], ['transport input ssh', '遠端登入只允許 SSH'], ['login local', '用設備上的帳號登入'], ['exec-timeout * *', '閒置 $1 分 $2 秒就自動登出'],
    ['aaa new-model', '啟用 AAA：集中管理驗證、授權與紀錄'], ['aaa authentication login default *', '登入設備時的驗證順序：$1'], ['aaa authentication dot1x default *', '802.1X 驗證交給：$1'], ['aaa authorization exec default *', '登入後的權限由誰決定：$1'], ['aaa authorization commands default *', '每一條指令的授權由誰決定：$1'], ['aaa authorization network default *', '網路存取授權交給：$1'], ['aaa accounting *', '把操作紀錄送到伺服器：$1'],
    ['radius server *', '建立 RADIUS 伺服器，名稱 $1'], ['tacacs server *', '建立 TACACS+ 伺服器，名稱 $1'], ['tacacs-server host *', '設定 TACACS+ 伺服器：$1'], ['address ipv4 * auth-port * acct-port *', '伺服器位址 $1，驗證埠 $2，紀錄埠 $3'], ['address ipv4 *', '伺服器位址 $1'], ['key *', '和伺服器之間的共用金鑰，兩邊要一樣'],
    /* ---------- 接入層防護 ---------- */
    ['switchport port-security maximum *', '這個埠最多允許 $1 個 MAC'], ['switchport port-security violation *', '違規時的處理：$1'], ['switchport port-security', '啟用埠安全，限制可以接幾台設備'], ['port-access port-security enable', '啟用埠安全，限制可以接幾台設備'], ['port-access port-security client-limit *', '這個埠最多允許 $1 台設備'],
    ['ip dhcp snooping vlan *', '在 VLAN $1 檢查 DHCP'], ['ip dhcp snooping trust', '信任這個埠的 DHCP 回應（接伺服器或上行）'], ['ip dhcp snooping limit rate *', '每秒最多 $1 個 DHCP 封包'], ['ip dhcp snooping', '啟用 DHCP Snooping，擋掉私接的 DHCP 伺服器'], ['dhcpv4-snooping trust', '信任這個埠的 DHCP 回應（接伺服器或上行）'], ['dhcpv4-snooping', '啟用 DHCP Snooping，擋掉私接的 DHCP 伺服器'],
    ['ip arp inspection vlan *', '在 VLAN $1 檢查 ARP 是否造假'], ['ip arp inspection trust', '信任這個埠的 ARP（上行）'], ['arp inspection trust', '信任這個埠的 ARP（上行）'], ['arp inspection', '檢查 ARP 是否造假'], ['ip verify source', '只允許 DHCP 發給它的 IP 送封包'], ['storm-control broadcast level *', '廣播超過頻寬的 $1% 就擋下'],
    ['authentication event server dead action authorize vlan *', '驗證伺服器全部失聯時，暫時放到 VLAN $1'], ['authentication port-control auto', '通過 802.1X 驗證才放行'], ['authentication host-mode *', '一個埠允許幾台設備驗證：$1'], ['authentication order *', '驗證方式的順序：$1'], ['authentication open', '先不擋人，只記錄結果（監看模式）'], ['dot1x pae authenticator', '這個埠負責向用戶要求驗證'], ['dot1x system-auth-control', '整台啟用 802.1X'], ['mab', '不支援 802.1X 的設備，改用 MAC 位址驗證'],
    /* ---------- 控制平面防護、監控 ---------- */
    ['policy-map *', '建立流量政策 $1'], ['class *', '針對 $1 這一類流量'], ['police * conform-action transmit exceed-action drop', '限制在每秒 $1 位元，超過就丟棄'], ['control-plane', '進入控制平面的設定，保護設備 CPU'], ['service-policy input *', '套用流量政策 $1'],
    ['logging user-debug * level debugging', '記錄這個用戶的詳細過程：$1'], ['logging host *', '把紀錄送到 Syslog 伺服器 $1'], ['logging *', '把紀錄送到 Syslog 伺服器 $1'], ['snmp-server group *', '建立 SNMPv3 群組，要求驗證與加密'], ['snmp-server user *', '建立 SNMPv3 帳號，監控系統用它登入'], ['snmpv3 user *', '建立 SNMPv3 帳號，監控系統用它登入'],
    ['power inline auto max *', '這個埠最多供電 $1 毫瓦'], ['power inline port priority high', '電力不足時，優先供電給這個埠'], ['power-over-ethernet priority critical', '電力不足時，優先供電給這個埠'], ['iox', '啟用設備上的應用程式環境'],
    /* ---------- IPv6 ---------- */
    ['ipv6 unicast-routing', '啟用 IPv6 路由'], ['ipv6 address link-local *', '設定同一段線路內使用的 IPv6 位址 $1'], ['ipv6 address * link-local', '設定同一段線路內使用的 IPv6 位址 $1'], ['ipv6 address *', '設定 IPv6 位址 $1'], ['no ipv6 nd suppress-ra', '開始送出路由器公告（RA），讓用戶自動取得位址'], ['ipv6 nd raguard policy *', '建立 RA Guard 政策 $1，擋掉假的路由器公告'], ['ipv6 nd raguard attach-policy *', '在這個埠套用 RA Guard 政策 $1'], ['device-role host', '這種埠接的是用戶，不可以發路由器公告'],
    /* ---------- 無線（9800、AOS） ---------- */
    ['wlan ssid-profile *', '進入 SSID 設定檔 $1'], ['essid *', '用戶看到的 Wi-Fi 名稱是 $1'], ['opmode *', '加密方式：$1'], ['wlan * policy *', '把 WLAN $1 配上政策 $2'], ['wlan * * *', '建立 WLAN：設定檔 $1、編號 $2、SSID $3'],
    ['no security wpa akm dot1x', '不使用 802.1X 驗證'], ['no security wpa wpa2', '不使用 WPA2'], ['security wpa akm sae', '用 WPA3 的 SAE 驗證密碼'], ['security wpa akm dot1x-sha256', '用 802.1X（SHA-256）驗證身分'], ['security wpa psk set-key ascii *', '設定 Wi-Fi 密碼'], ['security wpa wpa3', '使用 WPA3'], ['security pmf mandatory', '一定要保護管理訊框，WPA3 必須開啟'], ['security dot1x authentication-list *', '802.1X 使用驗證清單 $1'],
    ['wireless profile policy *', '建立政策設定檔 $1：決定用戶進哪個 VLAN'], ['wireless profile flex *', '建立 Flex 設定檔 $1：分店 AP 用'], ['wireless tag policy *', '建立 Policy Tag $1：決定 AP 廣播哪些 SSID'], ['wireless tag site *', '建立 Site Tag $1：決定 AP 的運作模式'], ['no central switching', '用戶流量直接在現場轉送，不繞回控制器'], ['no central association', '用戶關聯由 AP 在現場處理'], ['no local-site', '這是遠端據點，AP 使用 FlexConnect'], ['native-vlan-id *', 'AP 管理用的 VLAN 是 $1'], ['flex-profile *', '套用 Flex 設定檔 $1'], ['policy-tag *', '貼上 Policy Tag $1'], ['site-tag *', '貼上 Site Tag $1'], ['ap dot11 * rrm channel dca chan-width *', '$1 頻段自動選頻道時，頻寬使用 $2 MHz'], ['ap *.*.*', '設定這台 AP（用 MAC 位址指定）'], ['debug wireless mac *', '追蹤單一用戶的連線過程：$1'],
    /* ---------- 堆疊 ---------- */
    ['vsf member *', '設定堆疊的第 $1 台'], ['vsf secondary-member *', '第 $1 台是備援的主控'], ['vsf split-detect mgmt', '用管理埠偵測堆疊是否斷開'], ['link * *', '堆疊連線 $1 使用 $2'],
    /* ---------- 查看狀態 ---------- */
    ['show running-config interface *', '看 $1 目前的設定'], ['show running-config', '看目前生效的全部設定'], ['show ip interface brief', '一行看一個介面：IP 與是否啟用'], ['show ipv6 interface brief', '看每個介面的 IPv6 位址'], ['show interface brief', '看每個埠的狀態與 VLAN'], ['show interfaces status', '看每個埠：接好了沒、VLAN、速率'], ['show interfaces trunk', '看哪些埠是 trunk、允許哪些 VLAN'], ['show interfaces counters errors', '看每個埠的錯誤次數'], ['show interface error-statistics', '看每個埠的錯誤次數'], ['show interface* * transceiver detail', '看 $2 光模組的收發光功率'], ['show interface* *', '看 $2 的詳細狀態與錯誤計數'],
    ['show vlan*', '看有哪些 VLAN、各有哪些埠'], ['show mac address-table* interface *', '看 $2 後面接了哪些 MAC'], ['show mac-address-table port *', '看 $1 後面接了哪些 MAC'], ['show mac*', '看 MAC 位址表：哪個 MAC 在哪個埠'], ['show ip arp *', '看 $1 對應的 MAC'], ['show ip arp', '看 ARP 表：IP 對應哪個 MAC'], ['show arp', '看 ARP 表：IP 對應哪個 MAC'], ['show ipv6 neighbors', '看 IPv6 鄰居表：位址對應哪個 MAC'],
    ['show ip route *', '看去 $1 會走哪一條路由'], ['show ip route', '看路由表：去每個網段要走哪裡'], ['show ipv6 route', '看 IPv6 路由表'], ['show ip ospf neighbor*', '看 OSPF 鄰居有沒有建立（正常是 FULL）'], ['show ip ospf interface brief', '看哪些介面加入 OSPF'], ['show ip protocols', '看目前執行的路由協定'], ['show ip bgp summary', '看 BGP 鄰居，最後一欄是數字才正常'], ['show standby brief', '看 HSRP 現在誰是 Active'], ['show vrrp brief', '看 VRRP 現在誰是主要閘道'],
    ['show etherchannel summary', '看聚合有沒有成功，(P) 代表成員已加入'], ['show lacp interfaces', '看 LACP 成員埠的狀態'], ['show spanning-tree*', '看誰是 Root、每個埠是轉送還是封鎖'], ['show access-list hitcounts *', '看 ACL 每一條被比對到幾次'], ['show ip access-lists', '看 ACL 內容與比對次數'], ['show ip nat translations', '看 NAT 轉換表：內外位址怎麼對應'], ['show ip dhcp snooping binding', '看 DHCP Snooping 記下的 IP 與埠'], ['show dhcpv4-snooping binding', '看 DHCP Snooping 記下的 IP 與埠'], ['show ip dhcp binding', '看哪個 IP 發給了誰'], ['show ip dhcp pool', '看位址池還剩多少'], ['show ip dhcp conflict', '看有沒有 IP 衝突'],
    ['show port-security*', '看埠安全的狀態與違規次數'], ['show access-session', '看 802.1X 的驗證結果'], ['show tacacs', '看 TACACS+ 伺服器狀態'], ['show ntp associations', '看有沒有成功校時'], ['show hosts', '看 DNS 查詢的暫存'], ['show lldp neighbors detail', '看這個埠對面接的是什麼設備'], ['show power*', '看 PoE 用了多少電、還剩多少'], ['show cable-diagnostics tdr *', '看線路測試結果，估計斷在幾公尺'], ['show app-hosting list', '看設備上執行的容器'], ['show vsf', '看堆疊成員與角色'],
    ['show wireless client summary', '看目前有哪些無線用戶'], ['show wireless client mac-address *', '看單一用戶的詳細狀態'], ['show wireless stats client delete reasons', '看用戶斷線的原因統計'], ['show wlan *', '看 WLAN 設定：$1'], ['show ap *', '看 AP 資訊：$1'], ['show auth-tracebuf *', '看用戶的驗證過程'], ['show user-table *', '看用戶的角色、IP 與狀態'], ['show log user-debug all', '看用戶除錯紀錄'], ['show *', '查看：$1'],
    /* ---------- 測試、清除、檔案 ---------- */
    ['ping -c * *', '測試能不能連到 $2，送 $1 次'], ['ping *', '測試能不能連到 $1'], ['tracert -d *', '看去 $1 會經過哪些路由器（不查名稱）'], ['traceroute -n *', '看去 $1 會經過哪些路由器（不查名稱）'], ['trace* *', '看去 $2 會經過哪些路由器'], ['test cable-diagnostics tdr *', '測試銅線，測試時該埠會短暫中斷'], ['clear counters *', '把 $1 的計數歸零，重新觀察'], ['clear interface * statistics', '把 $1 的計數歸零，重新觀察'], ['clear mac*', '清空 MAC 位址表，讓交換器重新學習'], ['clear ip arp *', '清掉 $1 的 ARP 紀錄'], ['clear arp', '清空 ARP 表'],
    ['copy running-config *', '把目前的設定備份到 $1'], ['copy * flash:', '把檔案下載到設備'], ['verify *', '核對檔案有沒有損壞或被改過'],
    /* ---------- 電腦 ---------- */
    ['ipconfig /all', '看電腦的 IP、閘道、DNS 與 MAC'], ['ipconfig /release', '放掉目前的 IP'], ['ipconfig /renew', '重新向 DHCP 要 IP'], ['ipconfig /flushdns', '清掉 DNS 暫存'], ['ipconfig /displaydns', '看 DNS 暫存'], ['ipconfig', '看電腦的 IP、遮罩與閘道'], ['ifconfig*', '看網卡的 IP 與 MAC'], ['ip addr*', '看網卡的 IP 與 MAC'], ['ip route*', '看電腦的路由與預設閘道'], ['ip neigh*', '看電腦的 ARP 表'], ['arp -a', '看電腦的 ARP 表'], ['route print', '看電腦的路由與預設閘道'], ['netstat -rn', '看電腦的路由與預設閘道'], ['nslookup *', '查詢 DNS：$1'], ['dig *', '查詢 DNS：$1'], ['networksetup *', '看 macOS 的網路設定'], ['test-netconnection *', '測試能不能連到指定的連接埠：$1']
  ].map(([p, t]) => [new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/ \*/g, ' (.+?)').replace(/\*/g, '(.*?)') + '$', 'i'), t]);

  /* 回傳一行指令的白話說明；註解行或沒有對應說明時回傳空字串 */
  NL.explain = line => {
    const s = line.trim(); if (!s || /^[!#]/.test(s)) return '';
    for (const [re, t] of RULES) { const m = s.match(re); if (m) return t.replace(/\$(\d)/g, (_, i) => (m[i] || '').trim()); }
    return /^no /.test(s) ? (t => (t ? '取消這項設定。原本的作用：' + t : ''))(NL.explain(s.slice(3))) : '';
  };
}
