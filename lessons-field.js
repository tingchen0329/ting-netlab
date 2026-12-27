'use strict';
/* 課程資料：現場維運主題（Cisco 與 Aruba，有線與無線）。內容依官方文件查核，來源列在每課的 src。 */
{
  const F = NL.F, add = l => NL.lessons.push(l);

  /* ================= Cisco 有線 ================= */
  add({
    id: 'l2ops', track: 'ccnp', t: '鄰居與鏈路健康：CDP、LLDP、UDLD、VTP', min: 10, exam: 'ENCOR 3.1、4.0',
    hook: '光纖有兩芯，一芯送、一芯收。如果只斷了一芯，燈還亮著，你說話對方聽得到，他說話你卻聽不到。UDLD 就是來抓這種半聾的線。',
    scene: {
      nodes: { a: ['switch', -5, 0, 'SW1'], b: ['switch', 1, -2.6, 'SW2'], c: ['switch', 1, 2.8, 'SW3'], p: ['phone', 6.4, 2.8, 'IP 電話'], x: ['cloud', 6.4, -2.6, '電信商'] },
      links: 'a-b a-c b-c c-p b-x'
    },
    steps: [
      ['CDP 與 LLDP：鄰居自我介紹', '<b>CDP</b> 是 Cisco 專屬，<b>LLDP</b>（802.1AB）是開放標準。設備定時說出自己的名稱、型號、埠與管理 IP。接手陌生網路時，靠它就能畫出拓樸圖。', { hi: ['a'], tbl: { t: 'SW1 的 LLDP 鄰居', h: ['鄰居', '本地埠', '對方埠'], r: [] } }, [[F('b>a', '我是 SW2', 'b'), F('c>a', '我是 SW3', 'g', { s: { tbl: { t: 'SW1 的 LLDP 鄰居', h: ['鄰居', '本地埠', '對方埠'], r: [['SW2', 'Te1/1/1', 'Te1/1/1'], ['SW3', 'Te1/1/2', 'Te1/1/1']] } } })]]],
      ['LLDP-MED：告訴電話用哪個 VLAN', '交換器用 LLDP-MED（或 CDP）通知 IP 電話 Voice VLAN 與 PoE 資訊，電話才能自動進到正確的 VLAN。', { hi: ['p'] }, [F('c>p', 'Voice VLAN 100', 'o')]],
      ['對外的線要關掉', '這些訊息等於把型號與版本公開。接電信商、訪客或不信任設備的埠，應關閉 CDP 與 LLDP。', { hi: ['x'], tags: { x: '不該收到' } }, [F('b>x', 'SW2 型號與版本', 'r', { drop: true })]],
      ['UDLD：抓出單向鏈路', '單向鏈路很危險：收不到 BPDU 的那端以為沒有迴圈，就把封鎖的埠打開。<b>UDLD</b> 要求對方回報「我有聽到你」，發現單向就把埠設為 <b>err-disable</b>。', { tags: { x: '', b: 'err-disable' }, links: { 'a-b': 'down' } }, [F('a>b', '聽得到嗎？', 'o', { drop: true })]],
      ['VTP：方便但危險的同步', 'VTP 會把 VLAN 清單同步到全網。接上一台 revision 較高的舊交換器，可能<b>洗掉全公司的 VLAN</b>。多數企業改用 <b>transparent</b> 或 off。VTPv3 需要指定 primary server 才能修改，安全許多。', { tags: { b: '', c: '舊設備 rev 99' }, links: { 'a-b': 'up' }, tbl: null }, [[F('c>a', 'VLAN 清單 rev 99', 'r'), F('c>b', 'VLAN 清單 rev 99', 'r')]]]
    ],
    keys: ['UDLD 有 normal（預設）與 <b>aggressive</b> 兩種模式，兩端要設成一樣。', '對端設備必須也支援 UDLD，否則偵測不到。', '恢復被 UDLD 關閉的埠：<code>udld reset</code>，或 shutdown 再 no shutdown。修好光纖再恢復。', 'EtherChannel 的 CDP 要設在實體埠，不是 Port-channel。', 'DTP 會自動協商 trunk：固定模式並加上 <code>switchport nonegotiate</code>。', 'AOS-CX 用 LLDP；看鄰居的指令是 <code>show lldp neighbor-info</code>。'],
    cli: { ios: 'lldp run\ncdp run\nvtp mode transparent\nudld aggressive\ninterface TenGigabitEthernet1/1/1\n udld port aggressive\ninterface GigabitEthernet1/0/48\n description TO-ISP\n no cdp enable\n no lldp transmit\n no lldp receive\nshow cdp neighbors detail\nshow lldp neighbors\nshow udld neighbors\nshow vtp status\nshow interfaces status err-disabled', cx: 'lldp\ninterface 1/1/48\n    description TO-ISP\n    no lldp transmit\n    no lldp receive\nshow lldp neighbor-info\nshow lldp neighbor-info 1/1/1' },
    traps: ['只在一端啟用 UDLD，永遠是 unknown，沒有保護效果。', '實驗室拿回來的舊交換器直接接上正式網路。先刪除 vlan.dat 並改成 transparent。', 'CDP 顯示 native VLAN mismatch 卻當作雜訊忽略。'],
    src: ['c-udld', 'c-udldtn', 'c-l23cmd', 'x-encor']
  });

  add({
    id: 'upgrade', track: 'ccnp', t: 'IOS XE 維運：升級、回退與密碼救援', min: 12, exam: '實務：Catalyst 9000 維運',
    hook: '換新引擎前，先把舊引擎留在旁邊，試開兩小時。沒問題才把舊的丟掉；有問題就自動裝回去。這就是 install mode 的精神。',
    scene: {
      nodes: { me: ['laptop', -6.6, 0, '工程師'], f: ['server', -2, -3, 'TFTP／HTTPS\n映像檔'], s: ['switch', 1.4, 0, 'C9300'], o: ['bar', 6, -2.2, '舊版\n已 commit', { arg: [2.6, 'b'], scale: 0.8 }], n: ['bar', 6, 2.4, '新版', { arg: [2.6, 'o'], scale: 0.8 }] },
      links: 'me-s f-s s-o s-n'
    },
    steps: [
      ['升級前的五件事', '確認<b>目標版本與升級路徑</b>、flash 空間、備份設定、核對映像檔雜湊值、準備 console 線。少一項，都可能讓你半夜開車去現場。', { hi: ['me'], tbl: { t: '升級前檢查', h: ['項目', '指令'], r: [['目前版本與模式', 'show version'], ['空間', 'dir flash:'], ['備份', 'copy running-config …'], ['檔案完整性', 'verify /md5 或 /sha512'], ['回退點', 'show install summary']] } }],
      ['install add：先放進來', '把映像檔複製到設備並做相容性檢查。這一步<b>不會中斷服務</b>。', { tbl: null, hi: ['s'], tags: { n: '已加入' } }, [F('f>s', '映像檔', 'b'), F('s>n', 'add', 'o')]],
      ['install activate：重開機換上新版', '啟用時設備會<b>重新開機</b>。加上 <code>auto-abort-timer</code> 會開始倒數，時間內沒有 commit 就自動退回舊版。', { hi: ['n'], links: { 's-n': 'hot' }, tags: { n: '試用中', s: '倒數計時' } }, [F('s>n', 'activate', 'o')]],
      ['install commit：確認留下來', '驗證 VLAN、鄰居、無線與關鍵服務後才 <b>commit</b>，新版才會在下次重開機後保留。', { links: { 's-n': 'good' }, tags: { n: '已 commit', s: '' } }, [F('me>s', '驗證 OK → commit', 'g')]],
      ['有問題就回退', '<code>install rollback to committed</code> 回到最後一個 commit 的版本。所以<b>別急著清掉舊檔</b>。', { hi: ['o'], links: { 's-n': 'up', 's-o': 'good' }, tags: { n: '有問題', o: '回退' } }, [F('s>o', 'rollback', 'g')]],
      ['忘記密碼怎麼救', '接 console、進入 ROMMON，讓設備<b>忽略啟動設定</b>開機，再載回設定並改密碼。這需要實體接觸，所以機房門禁就是第一道資安防線。', { hi: ['me'], links: { 's-o': 'up' }, tags: { n: '', o: '' } }, [F('me>s', 'Console：ROMMON', 'p')]]
    ],
    keys: ['三步：<b>add → activate → commit</b>；也可以一行做完：<code>install add file … activate commit</code>。', '<b>Install mode</b> 由 packages.conf 開機；Bundle mode 直接由 .bin 開機。官方建議用 install mode。', '開機變數要指向 <code>flash:packages.conf</code>，並確認沒有設成 manual boot。', '堆疊會一次更新所有成員；ISSU 只有部分機種與版本組合支援。', '只修補單一問題可用 SMU，影響比整包升級小。', '路由器忽略啟動設定用 <code>confreg 0x2142</code>，救援完要改回 0x2102。'],
    cli: { ios: 'show version\nshow boot\nshow install summary\ncopy running-config flash:before-upgrade.cfg\ninstall add file flash:cat9k_iosxe.<版本>.SPA.bin\ninstall activate auto-abort-timer 120\n! 驗證服務正常後\ninstall commit\n! 有問題時\ninstall rollback to committed\n! 清掉不用的舊檔（確定不回退才做）\ninstall remove inactive', cx: '! AOS-CX 使用 primary／secondary 兩個分割區\ncopy https://<伺服器>/<映像檔>.swi secondary vrf mgmt\nshow images\nboot system secondary' },
    traps: ['用 add activate commit 一行完成，等於放棄試用期，出問題只能手動處理。', '沒看 release notes 就跳版本，ROMMON 或 CPLD 升級讓停機時間超出預期。', '升級完沒有測無線、語音、列印與監控，隔天早上才由使用者回報。', '密碼救援後忘記把「忽略啟動設定」改回來，下次重開機設定全空。'],
    src: ['c-upg', 'c-sysmgmt']
  });

  add({
    id: 'nacw', track: 'ccnp', t: 'Cisco 有線 802.1X、MAB 與 MACsec', min: 14, exam: 'ENCOR 5.0／CCIE EI 資安', lab: 'dot1x',
    hook: '門禁上線不能第一天就把所有人擋在外面。先裝鏡頭觀察，再開始攔可疑的人，最後才全面刷卡。802.1X 也分三階段導入。',
    scene: {
      nodes: { u: ['pc', -7, -2.8, '員工電腦'], p: ['phone', -7, 0.4, 'IP 電話'], c: ['laptop', -7, 3.6, '印表機\n不支援 802.1X'], s: ['switch', -1.6, 0.4, 'C9300'], i: ['brain', 3.4, -3, 'ISE'], n: ['core', 3.4, 2.4, '核心'], r: ['server', 7.4, 2.4, '公司資源'] },
      links: 'u-s p-s c-s s-i s-n n-r'
    },
    steps: [
      ['階段一：Monitor Mode', '<code>authentication open</code>：驗證照做、結果記錄在 ISE，但<b>不管成功失敗都放行</b>。用來找出哪些設備會被擋。', { hi: ['s'], tags: { s: '只觀察' } }, [F('u>s', 'EAP', 'o'), F('s>i', 'RADIUS', 'b'), F('c>s>n', '驗證失敗也放行', 'y')]],
      ['階段二：Low-Impact Mode', '仍是 open，但埠上先套一條 ACL，只放行 DHCP、DNS、PXE。驗證成功後由 ISE 下發 <b>dACL</b> 開放更多權限。這個模式<b>不建議變更 VLAN</b>，因為設備已經先拿到 IP。', { tags: { s: 'pre-auth ACL' } }, [F('u>s', 'DHCP、DNS', 'g'), F('i>s', 'dACL：允許全部', 'g'), F('u>s>n>r', '放行', 'g')]],
      ['階段三：Closed Mode', '驗證成功前只允許 EAPoL。最安全，也最考驗前兩階段的盤點。', { tags: { s: 'Closed' } }, [F('c>s', '未驗證', 'r', { drop: true }), F('u>s>n>r', '已驗證', 'g')]],
      ['MAB：給不會 802.1X 的設備', '交換器先試 802.1X，逾時後改用 <b>MAC Authentication Bypass</b>，拿 MAC 位址去問 ISE。MAC 能偽造，所以要搭配 Profiling 與最小權限。', { hi: ['c'], tags: { c: 'MAB' } }, [F('c>s>i', 'MAC 位址', 'y'), F('i>s', '印表機角色', 'g')]],
      ['ISE 掛了怎麼辦：Critical VLAN', '所有 RADIUS 伺服器都沒回應時，<b>Critical Authentication</b> 把埠放進指定 VLAN，避免全公司斷網。伺服器恢復後會重新驗證。', { off: ['i'], links: { 's-i': 'down' }, tags: { s: 'Critical VLAN', c: '' } }, [F('u>s>n>r', '臨時放行', 'y')]],
      ['MACsec：這段線路全程加密', '802.1X 只確認身分；<b>MACsec（802.1AE）</b>把訊框逐段加密，有人在線上接分接器也看不到內容。金鑰由 <b>MKA</b> 協商，每到一台交換器就解密再加密。', { off: [], links: { 's-i': 'up', 's-n': 'good' }, tags: { s: 'MACsec', n: 'MACsec' } }, [F('s>n', '加密訊框', 'p', { L: ['ETH', 'ESP', 'DATA'] })]]
    ],
    keys: ['Host mode：single-host（預設）、multi-host、multi-domain（電話＋電腦）、<b>multi-auth</b>（每台都驗證）。', 'MACsec 交換器對主機加密時，<b>不支援 multi-auth</b>，選模式前要先決定。', '驗證順序 <code>order dot1x mab</code>，優先權 <code>priority dot1x mab</code>。', 'IBNS 2.0 用 policy-map 描述流程，指令從 <code>authentication</code> 變成 <code>access-session</code>。', 'CoA 讓 ISE 在連線中途改變權限，兩邊都要設定。', '交換器用 <code>show access-session interface … details</code> 看結果，ISE 端看 Live Logs。'],
    cli: { ios: 'aaa new-model\nradius server ISE1\n address ipv4 10.1.99.20 auth-port 1812 acct-port 1813\n key <請自訂強式金鑰>\naaa authentication dot1x default group radius\naaa authorization network default group radius\naaa accounting dot1x default start-stop group radius\naaa server radius dynamic-author\n client 10.1.99.20 server-key <請自訂強式金鑰>\ndot1x system-auth-control\nradius-server dead-criteria time 10 tries 3\ninterface GigabitEthernet1/0/1\n switchport mode access\n switchport access vlan 10\n switchport voice vlan 100\n authentication host-mode multi-auth\n authentication open\n authentication order dot1x mab\n authentication priority dot1x mab\n authentication event server dead action authorize vlan 999\n authentication port-control auto\n mab\n dot1x pae authenticator\n dot1x timeout tx-period 7\n spanning-tree portfast\nshow access-session\nshow access-session interface Gi1/0/1 details\nshow macsec summary\nshow mka sessions', cx: '! AOS-CX 的對應做法請看「802.1X、ClearPass 與動態分段」\nshow port-access clients\nshow macsec status\nshow mka statistics' },
    traps: ['跳過 Monitor Mode 直接上 Closed，隔天印表機、門禁與投影機全部離線。', 'IP 電話後面接電腦，卻用 single-host，第二個 MAC 觸發違規。', 'tx-period 用預設值，MAB 設備要等很久才上線，PXE 開機因此逾時。', 'ISE 上的交換器來源 IP 和實際送出的不同，請求被直接丟棄。'],
    src: ['c-dot1x', 'c-dot1xt', 'c-macsec']
  });

  add({
    id: 'nxvpc', track: 'ccie', t: 'Nexus 與 vPC：資料中心的雙活', min: 13, exam: '實務：Nexus 9000 維運',
    hook: '兩位機長各開各的駕駛艙，但乘客只看到一架飛機。vPC 讓伺服器以為自己只接了一台交換器。',
    scene: {
      nodes: { k: ['cloud', 0, -4.6, '管理網路'], n1: ['core', -3.6, -1.4, 'N9K-1\nprimary'], n2: ['core', 3.6, -1.4, 'N9K-2\nsecondary'], s: ['server', -2.2, 3, '伺服器\nvPC 20'], o: ['server', 4.8, 3, '單線主機\norphan'] },
      links: 'n1-n2 n1-k n2-k n1-s n2-s n2-o'
    },
    steps: [
      ['先建 Peer-Keepalive', '兩台用一條獨立的 L3 路徑互送心跳（UDP 3200，預設每秒 1 次）。<b>一定要先通，Peer-Link 才起得來</b>。通常走 mgmt0，絕對不要走在 Peer-Link 上面。', { links: { 'n1-k': 'good', 'n2-k': 'good' }, hi: ['k'] }, [[F('n1>k>n2', '我還活著', 'b'), F('n2>k>n1', '我還活著', 'g')]]],
      ['再建 Peer-Link', 'Peer-Link 是一個 L2 Port-channel trunk，同步 MAC、ARP、IGMP（CFS 協定）。建議至少兩條、分散在不同模組。', { links: { 'n1-n2': 'hot' } }, [[F('n1>n2', 'CFS 同步', 'p'), F('n2>n1', 'CFS 同步', 'p')]]],
      ['vPC：一條聚合跨兩台', '伺服器用一般 LACP，兩條線同時使用，沒有 STP 封鎖。兩台的 vPC 編號要相同。', { links: { 'n1-n2': 'up', 'n1-s': 'good', 'n2-s': 'good' }, hi: ['s'], tags: { s: 'LACP' } }, [[F('s>n1', '流量 1', 'o'), F('s>n2', '流量 2', 'b')]]],
      ['一致性檢查', '<b>Type 1</b> 不一致（例如 STP 模式、MTU）會讓 vPC 停擺；<b>Type 2</b> 只發出警告，但可能造成怪異的轉送。', { hi: ['n1', 'n2'], tbl: { t: 'show vpc consistency-parameters', h: ['參數', 'N9K-1', 'N9K-2'], r: [['STP mode', 'Rapid-PVST', 'Rapid-PVST'], ['MTU', '9216', '1500 ✕']] } }],
      ['Peer-Link 斷線', 'Keepalive 還通，代表對方活著。<b>Secondary 會關閉自己的 vPC 成員埠與 SVI</b>，避免兩台各走各的。這時只接在 secondary 的單線主機（orphan port）就會失聯。', { tbl: null, links: { 'n1-n2': 'down', 'n2-s': 'down' }, tags: { n2: '關閉 vPC 埠', o: '失聯', s: '' } }, [F('s>n1', '全部走 N9K-1', 'g'), F('o>n2', '出不去', 'r', { drop: true })]]
    ],
    keys: ['設定順序：<code>feature vpc</code> → domain → peer-keepalive → peer-link → 各 vPC。', 'vPC 是<b>兩個控制平面</b>，概念最接近 Aruba 的 VSX；StackWise Virtual 則是單一控制平面。', '建議一併開啟：<code>peer-switch</code>、<code>peer-gateway</code>、<code>ip arp synchronize</code>、<code>delay restore</code>。', '單線設備請盡量改雙線；做不到就接在 primary，或用 <code>vpc orphan-port suspend</code>。', 'NX-OS 的功能要先用 <code>feature</code> 開啟，存檔只能用 <code>copy running-config startup-config</code>。', '兩台 vPC 成對升級要一次一台，全程觀察 <code>show vpc</code>。'],
    cli: { ios: '! 這是 NX-OS，不是 IOS\nfeature lacp\nfeature vpc\nvpc domain 1\n  peer-switch\n  role priority 10\n  peer-keepalive destination 10.0.0.2 source 10.0.0.1 vrf management\n  delay restore 150\n  peer-gateway\n  ip arp synchronize\ninterface port-channel10\n  switchport mode trunk\n  vpc peer-link\ninterface port-channel20\n  switchport mode trunk\n  vpc 20\ninterface Ethernet1/1\n  switchport mode trunk\n  channel-group 20 mode active\nshow vpc\nshow vpc consistency-parameters global\nshow vpc orphan-ports', cx: '! 對應的 Aruba 技術是 VSX\nshow vsx status\nshow vsx config-consistency\nshow lacp interfaces multi-chassis' },
    traps: ['把 keepalive 走在 Peer-Link 上的 SVI。兩者一起斷，就會出現雙主。', '只在一台改 VLAN 或 MTU，另一台忘了改，一致性檢查失敗。', '兩組互相連接的 vPC 使用相同的 domain ID，LACP 系統 ID 會衝突。'],
    src: ['c-vpc', 'c-vpcbp', 'c-vpcdg']
  });

  /* ================= Cisco 無線 ================= */
  add({
    id: 'aireos', track: 'cwl', t: 'AireOS 控制器維運與移轉到 9800', min: 13, exam: '實務：2504／5508／5520／8540',
    hook: '老車還能開，但原廠已經不做零件了。你要會保養它，也要規劃什麼時候換車、行李怎麼搬。',
    scene: {
      nodes: { o: ['wlc', -4.4, -2.6, '2504／5508\nAireOS'], n: ['wlc', 4.4, -2.6, 'C9800\nIOS XE'], s: ['switch', 0, 0.4, '核心交換器'], a: ['ap', -4.2, 3.4, 'AP1'], b: ['ap', 0, 4, 'AP2'], c: ['ap', 4.2, 3.4, 'AP3'] },
      links: 'o-s n-s s-a s-b s-c o~n'
    },
    steps: [
      ['AireOS 的組成', '<b>Interface</b>（management、virtual、dynamic）對應 VLAN；<b>WLAN</b> 綁定 interface；<b>AP Group</b> 決定哪些 AP 廣播哪些 WLAN。', { links: { '*arc': 'hide', 'n-s': 'hide' }, hide: ['n'], hi: ['o'], tbl: { t: 'AireOS 物件', h: ['物件', '用途'], r: [['Dynamic interface', '用戶 VLAN 與閘道'], ['WLAN', 'SSID 與安全設定'], ['AP Group', 'AP 與 WLAN 的對應'], ['FlexConnect Group', '分店 VLAN 對應與本地驗證']] } }],
      ['升級技巧：AP 預先下載', '直接重開機，AP 要在加入時才下載映像，全公司會停很久。先用 <b>predownload</b> 把新映像送到 AP，WLC 重開後 AP 直接用新版開機。', { tbl: null, hi: ['a', 'b', 'c'] }, [[F('o>s>a', 'AP 映像', 'b'), F('o>s>b', 'AP 映像', 'b'), F('o>s>c', 'AP 映像', 'b')]]],
      ['先查支援狀態', '官方已列明 2504 於 <b>2018-04-18 停售、2023-04-30 終止支援</b>，之後沒有安全修補。5508 與 8510 的最後版本是 8.5。舊機種要列入汰換計畫，過渡期間限制管理介面的來源。', { hi: ['o'], tags: { o: '已終止支援' } }],
      ['對照到 9800', '9800 把設定拆成 Profile 與 Tag。照這張表搬，比逐行翻譯指令可靠。', { hide: [], links: { 'n-s': 'up' }, tags: { o: '' }, hi: ['n'], tbl: { t: 'AireOS → C9800', h: ['AireOS', 'C9800'], r: [['WLAN', 'WLAN Profile + Policy Profile'], ['Dynamic interface', 'Policy Profile 的 VLAN'], ['AP Group', 'Policy Tag + RF Tag'], ['FlexConnect Group', 'Flex Profile + Site Tag'], ['全域 AP 設定', 'AP Join Profile']] } }],
      ['IRCM：新舊並存的過渡橋樑', '<b>Inter-Release Controller Mobility</b> 讓用戶在新舊控制器之間漫遊。但官方明列 <b>2504 不支援 IRCM</b>；5508、5520、8540、3504 要用指定的版本。', { tbl: null, links: { '*arc': 'good' }, tags: { o: '5508／5520' } }, [F('o~n', 'Mobility 通道', 'p')]],
      ['分批搬 AP', '一次搬一個樓層：在 AP 上指定新的 Primary Controller，確認加入、Tag 正確、用戶正常，再搬下一批。2504 沒有 IRCM，<b>務必整層一起切換</b>，避免用戶在新舊之間來回。', { links: { '*arc': 'up' }, tags: { o: '', a: '已搬' }, hi: ['a'] }, [F('a>s>n', '加入 9800', 'g')]]
    ],
    keys: ['升級順序：查相容矩陣 → 下載映像 → predownload → 確認每台 AP 完成 → swap → 重開 WLC。', 'AireOS 有 Primary 與 Backup 兩個映像，出問題可切回 Backup。', '確認 AP 型號支援：很舊的 AP（例如 802.11n 世代）可能<b>無法加入新版 9800</b>，需要一起汰換。', 'Cisco 提供設定移轉工具，可把 AireOS 設定轉成 IOS XE 草稿，仍要人工檢查。', '設定備份用 <code>transfer upload</code>；備份檔含敏感資料，要加密保存。', 'AP 找 WLC：DHCP Option 43、DNS <code>CISCO-CAPWAP-CONTROLLER</code>、同網段廣播、先前記住的清單。'],
    cli: { ios: '! AireOS CLI（語法與 IOS 不同）\nshow sysinfo\nshow boot\nshow ap summary\nshow client summary\ntransfer download mode tftp\ntransfer download datatype code\ntransfer download serverip 10.1.99.30\ntransfer download filename <映像檔>.aes\ntransfer download start\nconfig ap image predownload primary all\nshow ap image all\nconfig ap image swap all\nreset system\n! 逐台指定新控制器\nconfig ap primary-base <WLC名稱> <AP名稱> <WLC-IP>', cx: '! Aruba 的類似情境：AOS 8 移轉到 AOS 10\n! 請看「AOS 8：Conductor、Controller 與 Cluster」' },
    traps: ['還沒全部 predownload 完就重開 WLC，沒完成的 AP 會一台台慢慢下載。', '以為 2504 可以和 9800 做跨控制器漫遊，結果用戶在交界處一直斷線。', '忘了調整 Option 43，新 AP 或重置過的 AP 又回到舊控制器。', '把管理介面留在使用者網段，已停止修補的設備直接暴露在內網。'],
    src: ['c-2504', 'c-ircm', 'c-map', 'c-roam']
  });

  add({
    id: 'cmesh', track: 'cwl', t: '戶外 Mesh 與定位服務', min: 11, exam: 'WLCOR 3.1.b、6.4／CCIE Wireless 3',
    hook: '廣場中央拉不到網路線，就讓 AP 像接力賽一樣，一棒傳一棒，把資料送回有線的那台。',
    scene: {
      nodes: { w: ['wlc', -7.2, 0, 'C9800'], r: ['ap', -3.2, 0, 'RAP\n有接線'], m1: ['ap', 1, -2.4, 'MAP1'], m2: ['ap', 1, 2.8, 'MAP2'], m3: ['ap', 5.2, 0.2, 'MAP3'], c: ['pc', 7.8, 3.6, '攝影機'] },
      links: 'w-r r.m1 r.m2 m1.m3 m2.m3 m3-c'
    },
    steps: [
      ['RAP 與 MAP', '<b>RAP</b>（Root AP）有接網路線，是出口；<b>MAP</b>（Mesh AP）靠無線回傳，通常使用 5 GHz。', { hi: ['r'], tags: { r: '出口' } }, [F('m1>r>w', '回傳', 'b')]],
      ['自動選父節點', 'MAP 依訊號品質與跳數選擇最好的上游。跳數越多，延遲越高、吞吐量越低。官方預設告警值是<b>最多 4 跳</b>。', { hi: ['m3'] }, [F('m3>m1>r>w', '2 跳', 'g')]],
      ['上游斷了，自動改道', 'MAP1 故障，MAP3 改走 MAP2。所以要<b>規劃至少兩條路</b>，最好也有兩台 RAP。', { off: ['m1'], links: { 'r-m1': 'hide', 'm1-m3': 'hide' } }, [F('m3>m2>r>w', '改走 MAP2', 'o')]],
      ['Bridge Group Name：認親用的暗號', 'BGN 決定哪些 MAP 能跟哪些 RAP 結成一家，<b>最多 10 個字元</b>。同一區有兩台 RAP 時，BGN 相同、頻道不同，才能互相備援。', { off: [], links: { 'r-m1': 'up', 'm1-m3': 'up' }, tags: { r: 'BGN YARD', m1: 'BGN YARD', m2: 'BGN YARD', m3: 'BGN YARD' } }],
      ['Ethernet Bridging：後面接有線設備', '攝影機接在 MAP 的網路埠上，流量由 Mesh 帶回去。官方要求 <b>RAP 與 MAP 都要啟用</b> Ethernet Bridging。', { tags: { r: 'Bridging', m1: '', m2: '', m3: 'Bridging' }, hi: ['c'] }, [F('c>m3>m2>r>w', '影像', 'p')]],
      ['定位：用三台 AP 找一台設備', '多台 AP 比較同一設備的訊號強度，推算位置。至少要 <b>3 台 AP</b> 聽得到它，AP 圍在外圍會比排成一直線準。Cisco Spaces 用這些資料做人流與資產追蹤。', { tags: { r: '−60', m1: '−65', m2: '−58', m3: '' }, hi: ['m1', 'm2', 'r'] }]
    ],
    keys: ['AP 模式要改成 <b>bridge</b>（或 flex+bridge）；AP 的乙太網路 MAC 要先加入 WLC 的授權清單。', '安全的做法：讓 MAP 先接線加入 WLC，設好角色與 BGN，再帶到戶外安裝。', '每台 RAP 的下游 MAP 建議不超過 20 台、MAP 下游不超過 10 台（官方預設建議值）。', '回傳鏈路的 SNR 是關鍵；中間不能有樹葉、招牌或車輛遮擋。', '戶外要注意接地、避雷、防水接頭與當地可用頻道。', '定位資料屬於個人資料，使用前要告知並限制保存時間。'],
    cli: { ios: '! Catalyst 9800\nusername <AP的MAC，不含符號> mac\nwireless profile mesh YARD-MESH\n bridge-group name YARD\n ethernet-bridging\nap profile OUTDOOR\n mesh-profile YARD-MESH\nend\nap name AP-YARD-1 mode bridge\nap name AP-YARD-1 role root-ap\nshow wireless mesh ap tree\nshow wireless mesh neighbor\nshow wireless mesh config', cx: '! Aruba 的 Mesh 角色叫 Portal（有接線）與 Point\n! 請看「無線入侵防護、遠端 AP 與 Mesh」' },
    traps: ['MAP 的 MAC 沒有加入授權清單，永遠無法加入。', 'BGN 打錯，MAP 可能仍暫時以預設方式連上，看似正常，之後又反覆斷線。', '兩台交換器之間同時有有線與 Mesh 橋接，形成迴圈。'],
    src: ['c-mesh', 'c-meshdg', 'c-meshtn', 'c-wbp']
  });

  /* ================= Aruba 有線 ================= */
  add({
    id: 'cxroute', track: 'asw', t: 'AOS-CX 進階路由：VRF、BGP、PBR、BFD', min: 13, exam: 'HPE7-A01：Routing 13%／HPE7-A08',
    hook: '同一條高速公路，公務車、訪客車、工程車走不同匝道，互相看不到彼此。這就是 VRF；指定某些車走特定出口，就是 PBR。',
    scene: {
      nodes: { e: ['pc', -7, -2.6, '員工\n10.1.10.0/24'], g: ['laptop', -7, 2.8, '訪客\n10.1.20.0/24'], s: ['cx', -2.2, 0, 'CX 8360'], f: ['fw', 2.8, -2.8, '防火牆'], p: ['router', 2.8, 2.8, 'ISP-B'], n: ['cloud', 7, 0, '網際網路'] },
      links: 'e-s g-s s-f s-p f-n p-n'
    },
    steps: [
      ['OSPF 與 BGP 都在 CX 上', 'CX 的 OSPF 在<b>介面下</b>啟用；BGP 要在 address-family 內 <b>activate</b> 鄰居才會交換路由。這兩點是 Cisco 工程師最常漏掉的。', { hi: ['s'], links: { 's-f': 'good', 's-p': 'good' } }, [[F('s>f', 'OSPF Hello', 'b'), F('s>p', 'BGP OPEN', 'p')]]],
      ['VRF：一台切成多台', '員工與訪客放在不同 VRF，路由表完全分開。先 <code>vrf attach</code> 再設 IP，順序不要顛倒。', { links: { 's-f': 'up', 's-p': 'up' }, tbl: { t: 'CX 的路由表', h: ['VRF', '目的', '下一跳'], r: [['default', '0.0.0.0/0', '防火牆'], ['GUEST', '0.0.0.0/0', 'ISP-B']] } }, [[F('e>s>f', 'default', 'g'), F('g>s>p', 'GUEST', 'b')]]],
      ['PBR：依來源決定出口', '用 <b>class</b> 挑流量、<b>pbr-action-list</b> 指定下一跳、<b>policy</b> 把兩者綁起來，套用在進入介面。', { tbl: { t: 'PBR 動作', h: ['動作', '意思'], r: [['nexthop', '不看路由表，直接走這裡'], ['default-nexthop', '路由表查不到時才走這裡'], ['interface null', '丟棄']] }, links: { 's-p': 'hot' } }, [F('e>s>p>n', '備份流量走 ISP-B', 'o')]],
      ['BFD：次秒級發現斷線', 'BFD 可以搭配 OSPF、BGP 與靜態路由。計時太緊會誤判，官方提醒 multiplier 設成 1 可能造成抖動。', { tbl: null, links: { 's-p': 'up', 's-f': 'down' } }, [F('s>f', 'BFD 沒回應', 'r', { drop: true }), F('e>s>p>n', '立即改道', 'g')]],
      ['Route-map 與重分發', 'route-map 可比對與設定 tag、metric、community。重分發一定要搭配過濾，避免把不該出去的路由送出去。', { links: { 's-f': 'up' }, hi: ['s'] }, [F('s>p', '只送 198.51.100.0/24', 'p')]]
    ],
    keys: ['靜態路由的特殊下一跳：<code>reject</code> 丟棄並通知，<code>nullroute</code> 默默丟棄。', '<code>nexthop</code> 會蓋過路由表，<code>default-nexthop</code> 只在沒有明確路由時生效。', 'PBR 套用指令是 <code>apply policy … routed-in</code>；用 <code>show pbr summary</code> 看下一跳是否 active。', '可用的路由功能依機種而不同：6000／6100 較基本，6300 以上支援 BGP 等完整功能，選型前查該機種的指南。', 'VSX 兩台都要設定路由協定；用 <code>vsx-sync</code> 同步共用部分，Router ID 與介面 IP 不同步。', 'Cisco 的 PBR 用 route-map；CX 用 class 加 policy，觀念相同、語法不同。'],
    cli: { cx: 'vrf GUEST\ninterface vlan 20\n    vrf attach GUEST\n    ip address 10.1.20.1/24\nip route 0.0.0.0/0 203.0.113.1 vrf GUEST\nbfd\nrouter ospf 1\n    router-id 1.1.1.1\n    bfd all-interfaces\n    area 0.0.0.0\nrouter bgp 65001\n    bgp router-id 1.1.1.1\n    neighbor 198.51.100.1 remote-as 100\n    address-family ipv4 unicast\n        neighbor 198.51.100.1 activate\nclass ip BACKUP\n    10 match any 10.1.10.0/24 any\npbr-action-list VIA-ISPB\n    10 nexthop 198.51.100.1\npolicy PBR-IN\n    10 class ip BACKUP action pbr VIA-ISPB\ninterface vlan 10\n    apply policy PBR-IN routed-in\nshow ip route vrf GUEST\nshow bgp ipv4 unicast summary\nshow bfd\nshow pbr summary', ios: '! Cisco 對應\nroute-map PBR-IN permit 10\n match ip address BACKUP\n set ip next-hop 198.51.100.1\ninterface Vlan10\n ip policy route-map PBR-IN\nshow route-map' },
    traps: ['BGP 鄰居 Established 卻沒有路由：忘了在 address-family 內 activate。', 'PBR 的 class 寫 any any，連到內部伺服器的流量也被送出網際網路。', 'ping 測試忘了指定 VRF，誤以為不通。請用 <code>ping 10.1.20.5 vrf GUEST</code>。'],
    src: ['a-route', 'a-pbr', 'a-pbract', 'a-ha']
  });

  add({
    id: 'cxqos', track: 'asw', t: 'AOS-CX 的 QoS 與群播', min: 12, exam: 'HPE7-A01：Performance 7%、Switching 14%',
    hook: '機場把旅客分成 8 條隊伍：機組員專用道永遠先走，其他隊伍依比例輪流放行。這就是佇列與排程。',
    scene: {
      nodes: { v: ['phone', -6.8, -3, 'IP 電話\nDSCP 46'], d: ['pc', -6.8, 0.4, '電腦'], c: ['server', -6.8, 3.8, '影像來源'], s: ['cx', -1.4, 0.4, 'CX 交換器'], q: ['bar', 3, 0.4, '8 條佇列', { arg: [2.2, 'b'], scale: 0.9 }], r: ['core', 7, -2.2, '上行'], t: ['pc', 7, 3, '群播接收者'] },
      links: 'v-s d-s c-s s-q q-r q-t'
    },
    steps: [
      ['信任模式：聽誰的？', '<code>qos trust</code> 有三種：<b>none</b> 不相信、<b>cos</b> 看 802.1p、<b>dscp</b> 看 IP 標頭。預設值依機種不同（官方文件載明 4100i、6000、6100 預設為 cos），所以<b>一定要明確設定</b>。', { hi: ['s'], tags: { s: 'trust dscp' } }, [F('v>s', 'DSCP 46', 'o'), F('d>s', 'DSCP 0', 'w')]],
      ['對應到 Local Priority', '交換器把 DSCP 轉成內部的 local priority，再由 <b>queue profile</b> 決定進哪一條佇列。', { tbl: { t: '對應範例', h: ['DSCP', 'Local priority', '佇列'], r: [['46（語音）', '5', '5'], ['34（視訊）', '4', '4'], ['0（一般）', '1', '1']] } }, [F('v>s>q', '語音佇列', 'o')]],
      ['排程：Strict 與 DWRR', '<b>Schedule profile</b> 決定出隊順序。常見做法是最高佇列用 <b>strict</b>，其他用 <b>DWRR</b> 依權重分配。', { hi: ['q'], tbl: { t: '排程範例', h: ['佇列', '演算法', '權重'], r: [['7', 'strict', '—'], ['5', 'dwrr', '18'], ['1', 'dwrr', '4']] } }, [[F('v>s>q>r', '先走', 'o'), F('d>s>q>r', '依權重', 'w', { at: 0.9 })]]],
      ['IGMP Snooping：只送給想看的埠', '沒有它，群播會像廣播一樣淹沒整個 VLAN。官方說明 10.16 起新建 VLAN 預設啟用，更早的版本要<b>自己開啟</b>。', { tbl: null, hi: ['t'], tags: { s: 'IGMP snooping' } }, [F('t>q>s', 'IGMP Join', 'b'), F('c>s>q>t', '群播', 'p')]],
      ['PIM 與 VSX：避免收斂過久', '跨 VLAN 群播要啟用 PIM-SM 並指定 RP。在 VSX 上開啟 <b>active-active</b>，故障時不必重建整棵樹。官方建議不要把 RP 放在 active-active 的 VSX 節點上。', { hi: ['s'], tags: { s: 'PIM active-active' } }, [F('c>s>q>r', '跨 VLAN 群播', 'p')]]
    ],
    keys: ['三步驟：trust（分類）→ queue profile（進哪條佇列）→ schedule profile（誰先走）。', '套用一次兩個：<code>apply qos queue-profile … schedule-profile …</code>，可全域也可單埠。', '同一時間每個介面都必須有一個 schedule profile。', '不信任的埠可以用 <code>qos dscp</code> 重新標記，但只有 trust 設為 none 時才有效。', '不使用 SSM 時，官方建議 IPv4 群播採 IGMPv2。', '用 <code>show interface 1/1/1 queues</code> 觀察哪條佇列在丟包。'],
    cli: { cx: 'qos trust dscp\nqos schedule-profile VOICE\n    dwrr queue 0 weight 2\n    dwrr queue 1 weight 4\n    dwrr queue 2 weight 6\n    dwrr queue 3 weight 10\n    dwrr queue 4 weight 14\n    dwrr queue 5 weight 18\n    dwrr queue 6 weight 22\n    strict queue 7\napply qos queue-profile factory-default schedule-profile VOICE\nvlan 10\n    ip igmp snooping enable\nrouter pim\n    enable\n    active-active\n    rp-address 10.255.255.1\ninterface vlan 10\n    ip igmp enable\n    ip pim-sparse enable\nshow qos trust\nshow qos schedule-profile VOICE\nshow interface 1/1/1 queues\nshow ip igmp snooping vlan 10\nshow ip pim neighbor', ios: '! Cisco 用 MQC：class-map → policy-map → service-policy\n! 請看「QoS：塞車時誰先走」' },
    traps: ['接入層標了 DSCP，上行交換器卻沒有 trust dscp，標記等於白做。', '語音走 strict 卻沒有限制來源，任何人標成 46 就能搶道。', '更換排程會短暫影響轉送，請在離峰時間套用。', 'IGMP snooping 開了，但網段內沒有 querier，群播過幾分鐘就停。'],
    src: ['a-qos', 'a-qos6k', 'a-mcast', 'a-pimaa']
  });

  /* ================= Aruba 無線與管理 ================= */
  add({
    id: 'cppm', track: 'awl', t: 'ClearPass 實戰：服務、角色對應與執行', min: 13, exam: 'HPE7-A01：AAA 8%、Security 9%',
    hook: '醫院掛號：先看你掛哪一科（服務），再確認身分（驗證），查病歷決定你是初診還是複診（角色），最後指引你去哪個診間（執行）。',
    scene: {
      nodes: { u: ['laptop', -7.4, 0, '使用者'], n: ['cx', -3.6, 0, '交換器／AP'], c: ['brain', 0.8, 0, 'ClearPass'], a: ['server', 5.4, -3, 'Active Directory'], e: ['server', 5.4, 0.4, '端點資料庫'], g: ['server', 5.4, 3.8, 'OnGuard\n健康檢查'] },
      links: 'u-n n-c c-a c-e c-g'
    },
    steps: [
      ['服務 Service：這是哪一種請求？', 'ClearPass 由上往下比對<b>服務規則</b>（例如連線類型、SSID 名稱），只會進入<b>第一個符合</b>的服務。順序錯了，後面設得再好也沒用。', { hi: ['c'], tbl: { t: '服務清單', h: ['順序', '服務', '條件'], r: [['1', '員工無線 802.1X', 'SSID = CORP'], ['2', '有線 802.1X', 'NAS-Port-Type = Ethernet'], ['3', 'MAC 驗證', 'MAC Auth']] } }, [F('u>n>c', 'RADIUS 請求', 'o')]],
      ['驗證來源：你是誰？', '到 AD、LDAP、SQL 或本地資料庫確認身分。使用 EAP-TLS 時驗證憑證，再向 AD 查群組作為<b>授權</b>資料。', { tbl: null, hi: ['a'] }, [F('c>a', '帳號與群組？', 'b'), F('a>c', '群組：Sales', 'g')]],
      ['角色對應 Role Mapping', '把 AD 群組、設備類型、時間等屬性，轉換成 ClearPass 內部的角色。端點資料庫的 <b>Profiling</b> 結果也在這裡用上。', { hi: ['e'], tags: { c: '角色：[Sales] [Laptop]' } }, [F('e>c', '類型：Windows 筆電', 'y')]],
      ['健康檢查 Posture', '<b>OnGuard</b> 檢查防毒、防火牆、修補狀態。不合格就放進隔離角色，修好後用 <b>CoA</b> 恢復權限。', { hi: ['g'] }, [F('g>c', '防毒過期', 'r'), F('c>n', '隔離角色', 'y')]],
      ['執行 Enforcement', '<b>Enforcement Policy</b> 是「如果…就…」的判斷；<b>Enforcement Profile</b> 是實際回傳的內容，例如 Aruba-User-Role、VLAN、dACL。', { tags: { c: '', u: 'role: sales' } }, [F('c>n', 'Accept + role: sales', 'g'), F('u>n', '上線', 'g')]],
      ['Access Tracker：排錯的第一站', '每一筆請求都看得到走了哪個服務、哪個來源、得到什麼角色、回傳什麼。<b>找不到紀錄</b>，代表請求根本沒到 ClearPass。', { hi: ['c'], tbl: { t: 'Access Tracker', h: ['結果', '看哪裡'], r: [['REJECT', 'Alerts 分頁的錯誤原因'], ['ACCEPT 但權限不對', 'Role 與 Enforcement'], ['TIMEOUT', '用戶端憑證信任設定'], ['沒有紀錄', '網路可達性、共享金鑰']] } }]
    ],
    keys: ['流程：Service → Authentication → Authorization → Role Mapping → Posture → Enforcement。', '一個服務只能有<b>一個</b> Role Mapping Policy，也可以不使用。', '模組分工：Policy Manager（決策）、Guest（訪客）、Onboard（自帶設備發憑證）、OnGuard（健康檢查）。', '叢集：Publisher 可寫入設定，Subscriber 複製並處理驗證；網路設備要填兩台以上的 IP。', '設備管理用 TACACS+ 服務，和使用者上網的 RADIUS 服務分開。', 'Cisco 對應產品是 ISE：Policy Set → Authentication → Authorization。'],
    cli: { cx: '! AOS-CX 端（ClearPass 為 10.1.99.20）\nradius-server host 10.1.99.20 key plaintext <請自訂強式金鑰>\nradius dyn-authorization enable\nradius dyn-authorization client 10.1.99.20 secret-key plaintext <請自訂強式金鑰>\naaa group server radius CPPM\n    server 10.1.99.20\nshow radius-server detail\nshow port-access clients detail\nshow radius dyn-authorization', ios: '! Cisco 交換器同樣可以使用 ClearPass\nradius server CPPM\n address ipv4 10.1.99.20 auth-port 1812 acct-port 1813\n key <請自訂強式金鑰>\ntest aaa group radius <測試帳號> <測試密碼> new-code' },
    traps: ['把條件很寬的服務排在最上面，所有請求都被它吃掉。', '憑證快到期沒人注意，某天早上全公司 802.1X 失敗。請設定到期提醒。', '訪客與員工共用同一個服務，改 A 壞 B。', '只看交換器 log 就下結論，沒有對照 Access Tracker。'],
    src: ['a-cppm', 'a-cppmsvc', 'a-cppmrole', 'a-cppmenf']
  });

  add({
    id: 'central', track: 'awl', t: 'Central 與 GreenLake：零接觸部署', min: 10, exam: 'HPE6-A85／A01：Connectivity、Managing',
    hook: '新門市開幕，店長只要把箱子打開、插上電和網路線。設定早就在雲端等著了。',
    scene: {
      nodes: { g: ['cloud', -4.4, -3.4, 'HPE GreenLake\n資產與訂閱'], c: ['cloud', 3, -3.4, 'Aruba Central\n設定與監控'], f: ['fw', -4.4, 1, '門市防火牆'], s: ['cx', 0, 1, 'CX 6200'], a: ['ap', 4.2, 1, 'AP'], m: ['laptop', 0, 4.4, '店長'] },
      links: 'g-c f-s s-a s.m f-g'
    },
    steps: [
      ['第一步：登記設備', '把序號與 MAC 加到 <b>GreenLake</b> 的設備清單。原廠出貨通常會自動帶入，也可以手動新增。', { hi: ['g'] }, [F('g>c', '設備清單', 'b')]],
      ['第二步：指派應用與訂閱', '把設備指派給 Central，並套用<b>訂閱（授權）</b>。漏了這步，設備會連得到雲端、但不會出現在 Central。', { tags: { g: '已指派訂閱' } }, [F('g>c', '授權', 'g')]],
      ['第三步：Group 與 Site', '<b>Group</b> 決定設定內容；<b>Site</b> 代表地理位置，用於監控、平面圖與 AI 分析。先建好，再把設備放進去。', { hi: ['c'], tags: { g: '', c: '群組：門市' }, tbl: { t: 'Group 與 Site', h: ['', 'Group', 'Site'], r: [['用途', '套用設定', '位置與監控'], ['例子', '門市-標準', '台北信義店']] } }],
      ['第四步：插電就好', '出廠設備拿到 DHCP 位址後連上雲端，被導向正確的 Central，下載設定與指定韌體。這就是 <b>ZTP</b>。', { tbl: null, hi: ['s', 'a'], links: { 'f-g': 'hot' } }, [F('s>f>g>c', '我是 6200，序號…', 'o'), F('c>g>f>s', '設定 + 韌體', 'g'), F('c>g>f>s>a', '設定 + 韌體', 'g')]],
      ['第五步：維運', '<b>韌體合規</b>規定每個群組的版本並排程升級；AI Insights 找出異常；稽核紀錄查得到誰改了什麼。', { hi: ['c'], links: { 'f-g': 'up' }, tags: { c: '合規檢查' } }, [F('s>f>g>c', '狀態與告警', 'b')]],
      ['雲端斷線會怎樣？', '設備以<b>最後一次收到的設定</b>繼續運作，用戶照常上網。暫時不能改設定、也看不到即時資料。', { links: { 'f-g': 'down' }, tags: { c: '連線中斷' } }, [F('m>s>f', '照常上網', 'g')]]
    ],
    keys: ['順序：GreenLake 帳號 → 加入設備 → 指派訂閱 → Group → Site → 上線。', '出廠設備才會走 ZTP；用過的設備要先恢復原廠設定。', '門市防火牆要放行到 Central 的 HTTPS（TCP 443）、DNS 與 NTP。確切網址清單依區域查官方文件。', '有新版 Central 與 Classic Central 兩種介面，教材與 API 不同，看文件時先分清楚。', '不能上雲的環境可用 Central On-Premises。', 'Cisco 對應：Meraki Dashboard（雲端）與 Catalyst Center 的 PnP（地端）。'],
    cli: { cx: '! AOS-CX\nshow aruba-central\nshow dns\nshow ntp status\nping <Central 網址>\n! 用過的設備恢復原廠（會清除所有設定）\nerase all zeroize\n! AP 主控台\nshow ap debug cloud-server', ios: '! Cisco Catalyst 的 PnP\nshow pnp tech-support\nshow pnp profile' },
    traps: ['設備上線了卻套到 default 群組，因為忘了事先指派。', '時間不正確，TLS 憑證驗證失敗，永遠連不上 Central。', '門市網路需要網頁登入才能上網，設備無法自己通過。', '在 Central 納管後又到 CLI 改設定，下次同步被蓋掉。'],
    src: ['a-ctlwf', 'a-ctlready', 'a-ctllic']
  });
}
