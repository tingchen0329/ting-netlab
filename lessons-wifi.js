'use strict';
/* 課程資料：無線基礎、Cisco 無線、Aruba 無線 */
{
  const F = NL.F, add = l => NL.lessons.push(l);

  /* ================= 無線基礎 ================= */
  add({
    id: 'wifistd', track: 'wifi', t: '802.11 標準：從 Wi-Fi 4 到 Wi-Fi 7', min: 12, exam: 'WLCOR 2.0／HPE6-A85：WLAN',
    hook: '早期馬路只有一線道，後來變寬、變多層，還能同時走好幾條路。每一代 Wi-Fi 都是在蓋更好的路。',
    scene: {
      nodes: { ap: ['ap', 0, -1.6, 'AP'], a: ['laptop', -5, 2.2, '筆電'], b: ['phone', -1.7, 3.6, '手機'], c: ['phone', 1.7, 3.6, 'IoT'], d: ['laptop', 5, 2.2, 'Wi-Fi 7 筆電'] },
      links: 'ap.a ap.b ap.c ap.d'
    },
    steps: [
      ['世代與頻段', 'Wi-Fi 4 是 802.11n、5 是 ac、6 是 ax（6E 加入 6 GHz）、7 是 be。每一代都向下相容。', { tbl: { t: 'Wi-Fi 世代', h: ['名稱', '標準', '頻段', '最高調變'], r: [['Wi-Fi 4', 'n', '2.4／5', '64-QAM'], ['Wi-Fi 5', 'ac', '5', '256-QAM'], ['Wi-Fi 6／6E', 'ax', '2.4／5／6', '1024-QAM'], ['Wi-Fi 7', 'be', '2.4／5／6', '4096-QAM']] } }],
      ['調變：一次搬多少', '訊號越乾淨，一次能搬越多位元。離 AP 遠、SNR 低時會自動降到較慢但穩定的方式。<b>MCS</b> 就是這個組合的編號。', { tbl: null, tags: { a: '1024-QAM', c: 'QPSK' } }, [[F('ap>a', '10 bits', 'g'), F('ap>c', '2 bits', 'y')]]],
      ['MIMO 與 MU-MIMO', '多根天線同時傳不同資料流叫 <b>MIMO</b>。同時服務多個用戶叫 <b>MU-MIMO</b>。', { tags: { a: '2 條資料流', c: '' } }, [[F('ap>a', '資料流 1', 'o'), F('ap>a', '資料流 2', 'b', { at: 0.25 }), F('ap>d', '另一個用戶', 'g')]]],
      ['OFDMA：一台車載多人的貨', 'Wi-Fi 6 把頻道切成小塊（<b>RU</b>），一次傳輸就能服務多個小封包用戶。IoT 與語音受益最大。', { tags: { a: 'RU 1', b: 'RU 2', c: 'RU 3' } }, [[F('ap>a', 'RU 1', 'o'), F('ap>b', 'RU 2', 'g'), F('ap>c', 'RU 3', 'p')]]],
      ['Wi-Fi 7：MLO 同時走多條路', '<b>Multi-Link Operation</b> 讓一個裝置同時用 5 GHz 與 6 GHz，降低延遲並提高可靠度。6 GHz 還支援 320 MHz 頻寬。', { hi: ['d'], tags: { a: '', b: '', c: '', d: 'MLO' } }, [[F('ap>d', '5 GHz', 'b'), F('ap>d', '6 GHz', 'p', { at: 0.3 })]]]
    ],
    keys: ['頻寬：20、40、80、160 MHz；Wi-Fi 7 在 6 GHz 可到 320 MHz。', '三種管理者：各國主管機關（台灣是 NCC）管頻率與功率、<b>IEEE</b> 訂標準、<b>Wi-Fi Alliance</b> 做認證。', '訊框三類：管理（Beacon、Auth、Assoc）、控制（RTS、CTS、ACK）、資料。', '實際吞吐量約是標示連線速率的 50～60%，因為半雙工與額外負擔。', 'TWT（Target Wake Time）讓裝置約好時間醒來，省電。', '6 GHz 的 AP 分為 LPI（室內低功率）、SP（標準功率，需 AFC）與 VLP（極低功率）。', '<b>台灣的 6 GHz</b> 開放 5945–6425 MHz，共 480 MHz：室內 23 dBm 以下、VLP 14 dBm 以下。美國開放到 7125 MHz，所以國外文章的頻道數不能直接套用。', '480 MHz 只排得下 <b>3 個</b>不重疊的 160 MHz，或 <b>1 個</b> 320 MHz。多台 AP 的辦公室不要追求 320 MHz。'],
    cli: { ios: 'show ap dot11 5ghz summary\nshow ap dot11 6ghz summary\nshow wireless client mac-address <MAC> detail\nap dot11 5ghz rrm channel dca chan-width 40', cx: '! AOS AP\nshow ap bss-table\nshow ap association\nshow ap debug radio-stats radio 0' },
    traps: ['買了 Wi-Fi 7 AP，但上行只有 1 GbE、PoE 只有 15.4 W，效能完全出不來。', '以為 AP 規格的總速率就是單一手機能跑到的速度。'],
    src: ['x-wlcor', 'x-cciew']
  });

  add({
    id: 'wconn', track: 'wifi', t: '連上 Wi-Fi 的每一步', min: 11, exam: 'WLCOR 5.0、6.3',
    hook: '進會場的流程：看到招牌、走到櫃台、出示證件、換好通行證、拿座位表。哪一步卡住，處理方法就不同。',
    scene: {
      nodes: { u: ['laptop', -6.6, 0, '筆電'], ap: ['ap', -1.8, 0, 'AP'], w: ['wlc', 2.8, 0, '控制器／Gateway'], r: ['brain', 7, -2.6, 'RADIUS'], d: ['server', 7, 2.6, 'DHCP'] },
      links: 'u.ap ap-w w-r w-d'
    },
    steps: [
      ['1. 發現網路', 'AP 每約 100 毫秒送一次 <b>Beacon</b>。筆電也可以主動送 <b>Probe Request</b> 問有哪些 SSID。', { tags: { u: '掃描中' } }, [F('ap>u', 'Beacon', 'b'), F('u>ap', 'Probe Request', 'o'), F('ap>u', 'Probe Response', 'b')]],
      ['2. 驗證與關聯', '802.11 的 <b>Authentication</b>（多半是 Open System，或 WPA3 的 SAE）與 <b>Association</b>。這時還不能傳資料。', { tags: { u: '已關聯' } }, [F('u>ap', 'Auth + Assoc', 'o'), F('ap>u', '成功', 'g')]],
      ['3. 802.1X（企業模式）', '控制器把 EAP 轉給 RADIUS。成功後雙方得到 <b>PMK</b>（主金鑰）。用密碼的 PSK 則跳過這步。', { hi: ['r'], tags: { u: 'EAP' } }, [F('u>ap>w>r', 'EAP', 'o'), F('r>w>ap>u', 'Access-Accept', 'g')]],
      ['4. 四向交握', '用 PMK 加上雙方的隨機數算出 <b>PTK</b>（單播金鑰）與 <b>GTK</b>（群播金鑰）。密碼打錯，就會在這裡失敗。', { hi: ['ap'], tags: { u: '4-way handshake' } }, [F('ap>u', 'M1', 'y'), F('u>ap', 'M2', 'y'), F('ap>u', 'M3', 'y'), F('u>ap', 'M4', 'y')]],
      ['5. DHCP 與上網', '加密完成後，才輪到 DHCP、ARP、DNS。看用戶停在哪一步，就知道該查誰。', { hi: ['d'], tags: { u: '10.1.10.50' }, tbl: { t: '停在這裡，先查這個', h: ['階段', '可能原因'], r: [['關聯', '訊號、速率、負載上限'], ['802.1X', 'RADIUS、憑證、帳號'], ['四向交握', '密碼錯誤'], ['DHCP', 'VLAN、trunk、位址用完']] } }, [F('u>ap>w>d', 'DHCP', 'o'), F('d>w>ap>u', '10.1.10.50', 'g')]]
    ],
    keys: ['順序：Beacon／Probe → Auth → Assoc →（802.1X）→ 4-way → DHCP → ARP／DNS。', 'BSSID 是 AP 無線電的 MAC；SSID 是網路名稱。每多一個 SSID 就多一份 Beacon 負擔，建議 3～4 個以內。', '反覆的 Deauth 或 Disassoc 訊框要看 reason code。', 'WPA2 密碼錯誤的特徵：M1、M2 一直重複，沒有 M3。', '抓無線封包要用監聽模式的網卡或 AP 的 sniffer 功能。'],
    cli: { ios: 'show wireless client summary\nshow wireless client mac-address <MAC> detail\n! 單一用戶追蹤（Radioactive Trace）\ndebug wireless mac <MAC> monitor-time 600\nshow wireless stats client delete reasons', cx: '! AOS 8 Controller／AOS 10 Gateway\nshow auth-tracebuf mac <MAC>\nshow user-table mac <MAC>\nshow log user-debug all\nlogging user-debug <MAC> level debugging' },
    traps: ['用戶說「連不上」就直接重開 AP。先問：看得到 SSID 嗎？有沒有要求密碼？有沒有拿到 IP？', '隨機 MAC（Private Address）會讓 MAC 白名單與計費紀錄失準。'],
    src: ['x-wlcor', 'c-wbp', 'm-trb']
  });

  add({
    id: 'wdesign', track: 'wifi', t: '天線、場勘與無線設計', min: 12, exam: 'WLCOR 1.4／CCIE Wireless 1.3',
    hook: '燈泡照亮整個房間，手電筒只照一個方向，但亮度總和一樣。天線增益不會創造能量，只是把光集中。',
    scene: {
      nodes: { o: ['ap', -5.4, -1.4, '全向天線'], d: ['ap', 1.8, -1.4, '指向天線'], w1: ['bar', -1.8, 0, '水泥牆', { arg: [0.6, 'k'] }], u1: ['laptop', -5.4, 3, '辦公區'], u2: ['laptop', -0.2, 3.4, '牆後'], u3: ['laptop', 6.8, 2.4, '倉庫走道'] },
      links: 'o.u1 o.u2 d.u3', zones: { a: [-5.4, 0.6, 5, 7, 'b', '辦公室：高密度'], b: [4.4, 0.6, 7, 7, 'o', '倉庫：長走道'] }
    },
    steps: [
      ['天線類型', '<b>全向</b>像甜甜圈，適合天花板。<b>指向</b>（patch、sector、Yagi）把能量集中，適合走道、場館與戶外。增益單位是 dBi。', { hi: ['o', 'd'] }, [[F('o>u1', '四面八方', 'b'), F('d>u3', '集中一方', 'o')]]],
      ['材質會吃掉訊號', '粗略估計：石膏板 3 dB、磚牆 6～8 dB、水泥 12 dB 以上、金屬與電梯幾乎全擋。頻率越高衰減越多。', { tags: { u2: '−82 dBm', w1: '−15 dB' } }, [F('o>u2', '被牆吃掉', 'r', { drop: true })]],
      ['先問用途，再談 AP 數量', '三種設計目標：<b>覆蓋</b>、<b>容量</b>、<b>語音／定位</b>。上網 −70 dBm 夠用；語音要 −67；定位要三台以上 AP 聽得到。', { tbl: { t: '設計目標', h: ['用途', '最低訊號', 'SNR'], r: [['一般資料', '−70 dBm', '20 dB'], ['語音', '−67 dBm', '25 dB'], ['定位', '−72 dBm，至少 3 台 AP', '—']] } }],
      ['三階段場勘', '<b>預測</b>：軟體匯入平面圖模擬。<b>實測</b>：現場架一台 AP 量測（AP-on-a-stick）。<b>驗證</b>：安裝後走一遍，確認符合需求。', { tbl: null, hi: ['u1', 'u3'] }],
      ['頻道與功率規劃', '同頻的 AP 要盡量隔遠。高密度用 20 或 40 MHz，並<b>降低功率</b>讓格子變小。2.4 GHz 可以每隔幾台關掉一個。', { tags: { o: 'Ch 36、低功率', d: 'Ch 149' } }, [[F('o>u1', '小格子', 'g'), F('d>u3', '不同頻道', 'g')]]]
    ],
    keys: ['EIRP = 發射功率 − 損耗 + 增益，必須符合當地法規上限。', '自由空間中，距離加倍約損失 6 dB。', '上下行要平衡：AP 功率應接近終端設備（手機約 12～15 dBm）。', '估算容量看<b>空中時間</b>：同時使用人數 × 每人所需頻寬 ÷ 每個無線電的實際吞吐量。', '安裝細節：全向天線不要側掛在牆上；離金屬與風管至少 1 公尺。', '常見工具：Ekahau、Hamina、Catalyst Center／Central 平面圖。'],
    cli: { ios: '! 9800 上查看 AP 功率與頻道\nshow ap dot11 5ghz summary\nshow ap auto-rf dot11 5ghz <AP 名稱>', cx: 'show ap active\nshow ap arm rf-summary\nshow ap monitor ap-list' },
    traps: ['依「每 100 坪一台」這種口訣決定數量，完全不看牆壁與人數。', '只做預測圖就下單，沒有現場實測。', '把 AP 藏在金屬天花板上方或設備櫃裡。'],
    src: ['x-wlcor', 'x-cciew']
  });

  add({
    id: 'wsec', track: 'wifi', t: '無線安全：WPA2、WPA3、OWE 與 PMF', min: 11, exam: 'WLCOR 5.1、5.2／CCIE Wireless 4',
    hook: '無線電波會穿牆出去，停車場的人也聽得到。加密就是讓他聽得到，卻聽不懂。',
    scene: {
      nodes: { u: ['laptop', -5.6, -1, '員工'], g: ['phone', -5.6, 3, '訪客'], ap: ['ap', 0, 0.6, 'AP'], h: ['laptop', 0, 5, '停車場的駭客'], c: ['brain', 5.6, 0.6, 'RADIUS'] },
      links: 'u.ap g.ap h.ap ap-c'
    },
    steps: [
      ['WPA2-PSK 的弱點', '駭客錄下四向交握後，回家用字典<b>離線猜密碼</b>，想試幾億次都行。密碼越短越危險。', { hi: ['h'] }, [F('u>ap', '四向交握', 'y'), F('ap>h', '被錄下', 'r')]],
      ['WPA3-Personal：SAE', '每次猜密碼都必須<b>跟 AP 互動</b>，無法離線猜。就算日後密碼外洩，也解不開以前的流量（前向保密）。', { hi: ['ap'], tags: { ap: 'WPA3-SAE' } }, [F('u>ap', 'SAE 交換', 'g'), F('h>ap', '離線猜測無效', 'r', { drop: true })]],
      ['WPA3-Enterprise', '搭配 802.1X，每人各自的身分。<b>192-bit 模式</b>只能用 EAP-TLS，適合政府與金融。', { hi: ['c'], tags: { ap: 'WPA3-Enterprise' } }, [F('u>ap>c', 'EAP-TLS', 'o'), F('c>ap>u', 'Accept', 'g')]],
      ['OWE：開放網路也加密', '咖啡廳 Wi-Fi 不用密碼，但每個人的流量<b>各自加密</b>。注意：它不驗證身分，仍可能連到假 AP。', { hi: ['g'], tags: { ap: 'OWE' } }, [F('g>ap', '加密，免密碼', 'g'), F('ap>h', '只看到亂碼', 'w')]],
      ['PMF：保護管理訊框', '沒有保護時，駭客能偽造 <b>Deauth</b> 把人踢下線。<b>802.11w（PMF）</b>讓假訊框無效，WPA3 強制啟用。', { hi: ['h'], tags: { ap: 'PMF 必要' } }, [F('h>ap', '假 Deauth', 'r', { drop: true }), F('u>ap', '連線不受影響', 'g')]]
    ],
    keys: ['WEP 與 TKIP 已不安全，不可再用。', '過渡模式（WPA2+WPA3）相容舊設備，但安全性受限於較弱的一方；長期應改為純 WPA3。', '<b>6 GHz 只允許 WPA3 或 OWE</b>，PMF 必開。', 'iPSK／MPSK：同一個 SSID，每台設備不同密碼，適合 IoT。', 'EAP-TLS 最安全；PEAP 務必強制驗證伺服器憑證。', '隱藏 SSID 與 MAC 過濾都<b>不是</b>安全機制。'],
    cli: { ios: 'wlan CORP 1 CORP\n no security wpa wpa2\n security wpa wpa3\n security wpa akm dot1x-sha256\n security pmf mandatory\n security dot1x authentication-list ISE-LIST\n no shutdown\nwlan HOME 2 HOME\n no security wpa akm dot1x\n no security wpa wpa2\n security wpa wpa3\n security wpa akm sae\n security wpa psk set-key ascii 0 <請自訂強式密碼>\n security pmf mandatory\n no shutdown\nshow wlan name CORP', cx: '! AOS 8 Controller\nwlan ssid-profile "CORP"\n    essid "CORP"\n    opmode wpa3-aes-ccm-128\n! Central：WLAN → Security → Key Management\nshow wlan ssid-profile CORP' },
    traps: ['直接把全公司 SSID 改成純 WPA3，舊印表機與掃描器全部斷線。先盤點設備。', '員工與訪客用同一組 PSK，離職後也不換。'],
    src: ['c-wpa3', 'c-6e', 'x-cciew']
  });

  /* ================= Cisco 無線 ================= */
  add({
    id: 'c9800', track: 'cwl', t: 'Catalyst 9800 架構與 CAPWAP', min: 12, exam: 'WLCOR 3.1、4.2',
    hook: 'AP 像剛到職的店員，第一天要先找到店長（WLC）報到，拿制服（韌體）和工作手冊（設定），才能開始服務客人。',
    scene: {
      nodes: { ap: ['ap', -6.4, 0, '新 AP'], sw: ['switch', -2.4, 0, '接入交換器'], d: ['server', -2.4, -4, 'DHCP／DNS'], w: ['wlc', 3.6, 0, 'C9800 WLC'], n: ['cloud', 7.6, 0, '公司網路'], u: ['laptop', -6.4, 4, '用戶'] },
      links: 'ap-sw sw-d sw-w w-n u.ap ap~w'
    },
    steps: [
      ['控制器集中管理', 'C9800 執行 <b>IOS XE</b>，有實體機（9800-L、-40、-80）、雲端／虛擬機（9800-CL），也能內嵌在 Catalyst 9000 交換器。', { links: { '*arc': 'hide' }, hi: ['w'] }],
      ['AP 怎麼找到 WLC', '依序嘗試：先前記住的 WLC、同網段<b>廣播</b>、<b>DHCP Option 43</b>、DNS 查詢 <code>CISCO-CAPWAP-CONTROLLER.網域</code>。', { hi: ['ap'], tbl: { t: 'AP 探索方式', h: ['方式', '適用'], r: [['同網段廣播', '小型環境'], ['DHCP Option 43', '跨網段最常用'], ['DNS', '全公司統一'], ['手動設定', '單台除錯']] } }, [F('ap>sw>d', 'DHCP', 'o'), F('d>sw>ap', 'Option 43 = WLC IP', 'g')]],
      ['Discovery 與 Join', 'AP 送 Discovery，選負載最低或指定的主要 WLC，建立 <b>DTLS</b> 加密的控制通道，互相檢查憑證。', { tbl: null, hi: ['ap', 'w'] }, [F('ap>sw>w', 'Discovery', 'o'), F('w>sw>ap', 'Response', 'b'), F('ap>sw>w', 'DTLS + Join', 'g')]],
      ['同步韌體與設定', '版本不同時，AP 會下載相同版本並重新開機，然後拿到設定，開始發射 SSID。', { links: { '*arc': 'good' }, tags: { ap: '運作中' } }, [F('w~ap', '韌體 + 設定', 'p')]],
      ['CAPWAP 兩條通道', '<b>控制</b> UDP 5246（預設加密）、<b>資料</b> UDP 5247（預設不加密，可選 DTLS）。Local mode 下，用戶流量都由通道送到 WLC 才進入 VLAN。', { links: { '*arc': 'hot' } }, [F('u>ap', 'Wi-Fi', 's'), F('ap~w', 'CAPWAP 資料 5247', 'p'), F('w>n', '進入 VLAN', 'g')]]
    ],
    keys: ['Local mode 的 AP 交換器埠設 <b>access</b> 就好；使用者 VLAN 只需要在 WLC 端 trunk。', '跨防火牆要放行 UDP 5246、5247。', 'C9800 必須指定 <b>Wireless Management Interface（WMI）</b>，AP 與 mobility 都用它。', '9800-CL 等虛擬機需要自簽憑證（SSC）給 AP 驗證；時間錯誤會讓 join 失敗。', '國碼（regulatory domain）不符，無線電不會啟用。', '舊款 AireOS（2504、5508、5520）已停止發展，移轉時要查 AP 相容性。'],
    cli: { ios: 'wireless management interface Vlan100\nwireless country TW\nip dhcp pool AP\n network 10.1.5.0 255.255.255.0\n default-router 10.1.5.1\n option 43 hex f104.0a01.6464\nshow ap summary\nshow wireless stats ap join summary\nshow ap uptime\n! 在 AP 主控台\nshow capwap client rcb\ncapwap ap primary-base <WLC 名稱> <WLC IP>', cx: '! Aruba 對應：AP 找 Controller 用 DHCP Option 43、ADP、\n! DNS 名稱 aruba-master 或 aruba-conductor' },
    traps: ['Option 43 的十六進位算錯。格式：f1 + 長度（04 代表 1 台）+ WLC IP 的十六進位。', 'AP 能 ping 到 WLC 卻無法 join：先看時間、憑證、國碼與授權清單。'],
    src: ['c-wcfg', 'c-wbp', 'x-wlcor']
  });

  add({
    id: 'tags', track: 'cwl', t: 'Profile 與 Tag：9800 的設定模型', min: 13, exam: 'WLCOR 4.1、4.4', lab: 'wlan9800',
    hook: '把衣服、褲子、鞋子分開放，再搭成一套「上班裝」、「運動裝」。AP 只要換一個標籤，整套就換好了。',
    scene: {
      nodes: { wl: ['bar', -6.4, -3, 'WLAN Profile\nSSID、加密', { arg: [2.6, 'o'] }], pp: ['bar', -6.4, 0, 'Policy Profile\nVLAN、QoS、ACL', { arg: [2.6, 'o'] }], jp: ['bar', -6.4, 3, 'AP Join／Flex\nProfile', { arg: [2.6, 'b'] }], pt: ['bar', -1.2, -1.6, 'Policy Tag', { arg: [2.2, 'o'] }], st: ['bar', -1.2, 1.4, 'Site Tag', { arg: [2.2, 'b'] }], rt: ['bar', -1.2, 4, 'RF Tag', { arg: [2.2, 'g'] }], ap: ['ap', 4, 1, 'AP'], u: ['laptop', 7.6, 1, '用戶'] },
      links: 'wl-pt pp-pt jp-st pt-ap st-ap rt-ap ap.u'
    },
    steps: [
      ['WLAN Profile：名稱與加密', '定義 SSID、WPA 版本、驗證方式。它<b>不包含 VLAN</b>，這點跟舊 AireOS 很不同。', { hi: ['wl'] }],
      ['Policy Profile：連上後怎麼處理', '定義用戶 VLAN、ACL、QoS、逾時，以及流量要集中還是本地轉送。預設是<b>關閉</b>的，記得啟用。', { hi: ['pp'] }],
      ['Policy Tag：把兩者配對', '一個 Policy Tag 可以有多組「WLAN + Policy」。A 棟、B 棟用同一個 SSID，卻能進不同 VLAN。', { links: { 'wl-pt': 'hot', 'pp-pt': 'hot' }, tags: { pt: 'CORP + VLAN 10' } }, [[F('wl>pt', 'WLAN', 'o'), F('pp>pt', 'Policy', 'o')]]],
      ['Site Tag 與 RF Tag', '<b>Site Tag</b> 決定 AP 加入設定，以及是 Local 還是 FlexConnect。<b>RF Tag</b> 決定 2.4／5／6 GHz 的無線電設定。', { links: { 'wl-pt': 'up', 'pp-pt': 'up', 'jp-st': 'hot' }, hi: ['ap'] }, [F('jp>st', 'Join／Flex', 'b')]],
      ['每台 AP 貼三個標籤', 'AP 一定有 Policy、Site、RF 三個 Tag，沒指定就用 default。<b>換 Tag 會讓 AP 重新加入</b>，請在維護時段做。', { links: { 'jp-st': 'up', 'pt-ap': 'good', 'st-ap': 'good', 'rt-ap': 'good' } }, [[F('pt>ap', 'Policy', 'o'), F('st>ap', 'Site', 'b'), F('rt>ap', 'RF', 'g')], F('ap>u', 'SSID 上線', 'g')]]
    ],
    keys: ['口訣：WLAN + Policy → <b>Policy Tag</b>；Join + Flex → <b>Site Tag</b>；無線電 → <b>RF Tag</b>。', 'Tag 來源優先序：靜態指定與 Location 最高，其次是 Filter（依 AP 名稱規則）、AP 自帶、預設。', '一個 Site Tag 對應一個漫遊區域。同一區域的 AP 放在同一個 Site Tag，並避免全部用 default-site-tag。', 'WLAN 與 Policy Profile 都要 <code>no shutdown</code>。', '沒有放進 AP 所屬 Policy Tag 的 WLAN，就不會廣播。'],
    cli: { ios: 'wlan CORP 1 CORP\n security dot1x authentication-list ISE-LIST\n no shutdown\nwireless profile policy PP-CORP\n vlan 10\n no shutdown\nwireless tag policy PT-HQ\n wlan CORP policy PP-CORP\nwireless tag site ST-HQ\n ap-profile default-ap-profile\nwireless tag rf RT-HQ\n 5ghz-rf-policy Typical_Client_Density_rf_5gh\nap 0011.2233.4455\n policy-tag PT-HQ\n site-tag ST-HQ\n rf-tag RT-HQ\nshow ap tag summary\nshow wireless tag policy summary', cx: '! Aruba 對應概念\n! AOS 8：ap-group + virtual-ap profile\n! AOS 10：Central 的 Group + WLAN 設定' },
    traps: ['新 SSID 看不到：依序檢查 WLAN 啟用、Policy 啟用、有放進 Policy Tag、AP 有貼該 Tag。', '上班時間改 Tag，整區 AP 斷線重新加入。'],
    src: ['c-wmodel', 'c-wtags', 'c-wbp']
  });

  add({
    id: 'flex', track: 'cwl', t: 'AP 模式與 FlexConnect', min: 12, exam: 'WLCOR 4.3／CCIE Wireless 3.5', lab: 'flex9800',
    hook: '分店賣的東西沒必要先運回總公司再出貨。FlexConnect 讓資料在分店直接處理，就算跟總公司斷線也能營業。',
    scene: {
      nodes: { u: ['laptop', -7.4, 1.6, '分店用戶'], ap: ['ap', -4, 0, '分店 AP'], sw: ['switch', -0.6, 0, '分店交換器'], s: ['server', -0.6, 4, '分店伺服器'], w: ['cloud', 3.2, 0, 'WAN'], c: ['wlc', 7, 0, '總部 WLC'] },
      links: 'u.ap ap-sw sw-s sw-w w-c ap~c'
    },
    steps: [
      ['Local mode 的問題', 'AP 在分店、WLC 在總部。用戶要印表機資料，流量先繞到總部再回來，浪費專線。', { links: { '*arc': 'hot' } }, [F('u>ap', '列印', 'o'), F('ap~c', 'CAPWAP', 'r'), F('c>w>sw>s', '繞一大圈', 'r')]],
      ['FlexConnect：本地交換', '控制仍在總部，<b>資料在 AP 直接進入本地 VLAN</b>。交換器埠要改成 trunk，native VLAN 給 AP 管理。', { links: { '*arc': 'up' }, hi: ['ap'], tags: { sw: 'trunk native 5' } }, [F('u>ap>sw>s', '直接到達', 'g')]],
      ['WAN 斷線：Standalone', '連不到 WLC 時，AP 進入 <b>standalone</b>。已連線的本地交換用戶不受影響；新用戶需要 PSK 或本地驗證。', { links: { 'sw-w': 'down', '*arc': 'down' }, tags: { ap: 'Standalone' } }, [F('u>ap>sw>s', '繼續運作', 'g')]],
      ['其他 AP 模式', '同一台 AP 可切換成不同工作：監聽、抓封包、頻譜分析、無線橋接。', { links: { 'sw-w': 'up', '*arc': 'up' }, tags: { ap: '' }, tbl: { t: 'AP 模式', h: ['模式', '用途'], r: [['Local', '預設，流量集中'], ['FlexConnect', '分店，本地交換'], ['Monitor', '只監聽：rogue、wIPS、定位'], ['Sniffer', '抓無線封包送到 Wireshark'], ['Bridge／Mesh', '沒有網路線的地方'], ['Fabric', 'SD-Access，流量走 VXLAN']] } }],
      ['Mesh：沒有線也能延伸', '有接線的叫 <b>RAP</b>，沒接線的叫 <b>MAP</b>，用 5 GHz 當骨幹。每多一跳，可用頻寬約減半。', { tbl: null, hi: ['ap'] }]
    ],
    keys: ['Site Tag 關閉 <b>Local Site</b>（<code>no local-site</code>），AP 就變成 FlexConnect。', 'Policy Profile 關閉 <b>central switching</b>；使用 Flex AP 時，central association 也要一起關閉。', 'VLAN 對應寫在 <b>Flex Profile</b>。', '同一個 Flex Site Tag 內的 AP 才能快速漫遊，建議一站台一個 Tag。', '9800-CL 小型雲端版只支援 Flex 本地交換。', '單無線電可另開掃描；部分 AP 有專用的 CleanAir Pro 掃描無線電。'],
    cli: { ios: 'wireless profile flex FP-BRANCH\n native-vlan-id 5\n vlan-name BR-DATA\n  vlan-id 20\nwireless profile policy PP-BRANCH\n no central association\n no central dhcp\n no central switching\n vlan BR-DATA\n no shutdown\nwireless tag site ST-BRANCH\n no local-site\n flex-profile FP-BRANCH\n! 分店交換器埠\ninterface GigabitEthernet1/0/1\n switchport mode trunk\n switchport trunk native vlan 5\n switchport trunk allowed vlan 5,20\nshow ap config general | include Mode', cx: '! Aruba 對應\n! AOS 10 Bridged 模式 ＝ FlexConnect 本地交換\n! AOS 10 Tunneled 模式 ＝ Local mode' },
    traps: ['改成本地交換，卻忘了把 AP 的交換器埠改成 trunk，用戶拿不到 IP。', '分店與總部的 VLAN 編號相同但網段不同，漫遊與除錯會混淆。'],
    src: ['c-flex', 'c-flexdg', 'c-wbp']
  });

  add({
    id: 'wguest', track: 'cwl', t: 'ISE：802.1X、MAB 與訪客入口', min: 13, exam: 'WLCOR 5.1、5.5／CCIE Wireless 4.2',
    hook: '員工刷識別證進門；訪客先到櫃台登記，拿臨時證；快遞機器人不會刷卡，就看車牌放行。',
    scene: {
      nodes: { e: ['laptop', -7, -3, '員工'], g: ['phone', -7, 0.6, '訪客'], i: ['phone', -7, 4.2, '印表機'], ap: ['ap', -3, 0.6, 'AP'], w: ['wlc', 1.2, 0.6, 'C9800'], s: ['brain', 5.8, -2.6, 'Cisco ISE'], n: ['cloud', 5.8, 3.4, '網際網路'] },
      links: 'e.ap g.ap i.ap ap-w w-s w-n'
    },
    steps: [
      ['員工：802.1X', 'WLC 把 EAP 轉給 ISE。ISE 查 AD 與憑證，回傳 VLAN、dACL 或 <b>SGT</b>。', { hi: ['e'], tags: { e: 'VLAN 10' } }, [F('e>ap>w>s', 'EAP-TLS', 'o'), F('s>w', 'Accept + SGT 10', 'g')]],
      ['設備：MAB + Profiling', '印表機不會 802.1X，用 MAC 查詢，並由 ISE 依 DHCP、HTTP 等特徵辨識設備類型。', { hi: ['i'], tags: { i: 'Printer' } }, [F('i>ap>w>s', 'MAB', 'y'), F('s>w', '只准到列印主機', 'g')]],
      ['訪客：中央網頁驗證 CWA', '訪客連上後，ISE 對未知的 MAC 回傳<b>重新導向網址</b>與<b>導向 ACL</b>，瀏覽器被帶到登入頁。', { hi: ['g'], tags: { g: '導向入口' } }, [F('g>ap>w>s', 'MAB：不認識', 'o'), F('s>w', 'redirect URL + ACL', 'p'), F('w>ap>g', '請先登入', 'b')]],
      ['登入完成：CoA', '訪客輸入帳密後，ISE 送出 <b>CoA</b> 要求 WLC 重新授權，這次回傳「允許上網」。', { hi: ['s'], tags: { g: '已授權' } }, [F('g>ap>w>s', '登入', 'o'), F('s>w', 'CoA', 'p'), F('g>ap>w>n', '上網', 'g')]],
      ['Anchor：把訪客關在外面', '訪客流量用 mobility 通道送到放在 DMZ 的 <b>Anchor WLC</b>，不進內部網路。', { hi: ['w'], tags: { w: 'Foreign → Anchor' } }, [F('g>ap>w>n', '直達 DMZ', 'g')]]
    ],
    keys: ['CWA 的導向 ACL 邏輯是反的：<b>deny = 不導向</b>（DNS、DHCP、ISE），<b>permit = 導向</b>。', 'WLC 上要啟用 <b>AAA Override</b>、NAC（RADIUS NAC），並允許 CoA。', '三種網頁驗證：LWA（WLC 本地頁）、EWA（外部頁）、CWA（ISE）。', '訪客類型：Hotspot（按同意）、自助註冊、接待人（sponsor）核准。', 'BYOD：由入口頁自動安裝憑證與 Wi-Fi 設定檔。', '6 GHz 的訪客 SSID 要用 OWE，不能完全開放。'],
    cli: { ios: 'radius server ISE\n address ipv4 10.1.99.20 auth-port 1812 acct-port 1813\n key <請自訂強式金鑰>\naaa group server radius ISE-GRP\n server name ISE\naaa authorization network CWA-LIST group ISE-GRP\naaa server radius dynamic-author\n client 10.1.99.20 server-key <請自訂強式金鑰>\nip access-list extended REDIRECT\n deny ip any host 10.1.99.20\n deny ip host 10.1.99.20 any\n deny udp any any eq domain\n deny udp any eq domain any\n permit tcp any any eq www\nwlan GUEST 3 GUEST\n mac-filtering CWA-LIST\n no security wpa\n no security wpa akm dot1x\n no shutdown\nwireless profile policy PP-GUEST\n aaa-override\n nac\n vlan 30\n no shutdown', cx: '! Aruba 對應：ClearPass Guest + Captive Portal 角色\n! 請看「角色、防火牆政策與訪客入口」課程' },
    traps: ['導向 ACL 把 DNS 也導向，用戶連登入頁網址都解析不出來。', '忘了設 CoA，訪客登入成功後畫面卻一直轉回登入頁。', '手機的 HTTPS 首頁不會被導向。靠作業系統的 captive portal 偵測（HTTP）觸發。'],
    src: ['c-cwa', 'c-6e', 'c-lwa']
  });

  add({
    id: 'rrm', track: 'cwl', t: 'RRM、CleanAir 與 AI-RRM', min: 11, exam: 'WLCOR 2.2、7.6／CCIE Wireless 1.4',
    hook: '會議室裡每個人各自調整音量，最後大家都在吼。RRM 像主持人，告訴每個人該多大聲、坐哪裡。',
    scene: {
      nodes: { w: ['wlc', 0, -4, 'WLC\nRRM'], a: ['ap', -5, 0, 'AP1'], b: ['ap', 0, 0, 'AP2'], c: ['ap', 5, 0, 'AP3'], m: ['bar', -2.4, 3, '微波爐', { arg: [1.2, 'r'], scale: 0.8 }], u: ['laptop', 2.6, 3.2, '用戶'] },
      links: 'w-a w-b w-c b.u a.b c.b c.u m.b'
    },
    steps: [
      ['AP 互相聽', '每台 AP 定期送出 <b>Neighbor Discovery Protocol</b> 訊息，WLC 因此知道誰聽得到誰、多大聲。', { hi: ['w'], links: { 'c-u': 'hide', 'm-b': 'hide' } }, [[F('a>b', 'NDP', 'b'), F('c>b', 'NDP', 'b')], [F('a>w', '回報', 'p'), F('b>w', '回報', 'p'), F('c>w', '回報', 'p')]]],
      ['DCA：自動選頻道', '<b>Dynamic Channel Assignment</b> 讓相鄰 AP 避開彼此與干擾。', { tags: { a: 'Ch 36', b: 'Ch 52', c: 'Ch 149' } }, [[F('w>a', 'Ch 36', 'g'), F('w>b', 'Ch 52', 'g'), F('w>c', 'Ch 149', 'g')]]],
      ['TPC：自動調功率', '<b>Transmit Power Control</b> 讓格子大小剛好，不會互相蓋台。', { tags: { a: '14 dBm', b: '11 dBm', c: '14 dBm' } }],
      ['覆蓋洞與故障補償', 'AP2 故障，<b>Coverage Hole Detection</b> 發現用戶訊號變差，讓鄰近 AP 提高功率補上。', { off: ['b'], links: { 'b-u': 'hide', 'w-b': 'down', 'a-b': 'hide', 'c-b': 'hide', 'c-u': 'up' }, tags: { a: '17 dBm ↑', c: '17 dBm ↑' } }, [F('c>u', '補上覆蓋', 'g')]],
      ['CleanAir 與 AI-RRM', '<b>CleanAir</b> 用專用晶片辨識非 Wi-Fi 干擾（微波爐、藍牙）。<b>AI-RRM</b> 由 Catalyst Center 雲端分析長期趨勢，避免上班時間亂跳頻道。', { off: [], links: { 'b-u': 'up', 'w-b': 'up', 'c-u': 'hide', 'm-b': 'up' }, tags: { a: '', b: 'CleanAir', c: '', m: '干擾源' }, hi: ['b'] }, [F('m>b', '2.4 GHz 噪音', 'r'), F('b>w', '是微波爐', 'p')]]
    ],
    keys: ['RRM 四件事：<b>DCA</b>（頻道）、<b>TPC</b>（功率）、<b>CHD</b>（覆蓋洞）、<b>FRA</b>（彈性無線電分工）。', 'RF Group 由同名 RF group 的 WLC 選出 Leader 統一計算。', 'RF Profile 可針對高密度區限制功率上下限、關閉低速率。', 'RX-SOP 忽略太弱的封包，縮小接收範圍，適合體育館。設太高會讓遠端用戶斷線。', 'DFS 頻道遇到雷達必須立即離開；機場、港口附近要謹慎。', 'Aruba 對應：AirMatch（集中計算）。'],
    cli: { ios: 'ap dot11 5ghz rrm channel dca global auto\nap dot11 5ghz rrm channel dca chan-width best\nap dot11 5ghz rrm txpower auto\nap dot11 5ghz rf-profile HIGH-DENSITY\n tx-power max 14\n tx-power min 8\n channel chan-width 20\n no shutdown\nshow ap dot11 5ghz channel\nshow ap dot11 5ghz txpower\nshow ap dot11 5ghz cleanair device type all', cx: '! Aruba 對應\nshow ap arm rf-summary\nshow airmatch solution' },
    traps: ['覆蓋不足時，靠 RRM 把功率拉高來補。根本原因是 AP 數量或位置不對。', '把頻道寬度開 80 MHz，5 GHz 可用頻道只剩幾個，同頻干擾大增。'],
    src: ['x-wlcor', 'c-wbp', 'x-cciew']
  });

  add({
    id: 'mobility', track: 'cwl', t: '漫遊、Mobility 與 WLC 高可用', min: 12, exam: 'WLCOR 5.4／CCIE Wireless 3.4、3.6',
    hook: '你從一館走到二館，電話不能斷，號碼也不能變。兩館的總機要先互相認識，才能幫你轉接。',
    scene: {
      nodes: { u: ['phone', -6.8, 3.4, '手機'], a1: ['ap', -5.4, 0, 'AP1'], a2: ['ap', 0, 0, 'AP2'], a3: ['ap', 5.4, 0, 'AP3'], w1: ['wlc', -2.6, -4, 'WLC-1'], w2: ['wlc', 5.4, -4, 'WLC-2'], u2: ['phone', 5, 3.4, '手機'] },
      links: 'u.a1 a1-w1 a2-w1 a3-w2 w1-w2 u2.a3 u2.a2'
    },
    steps: [
      ['同一台 WLC 內漫遊', '從 AP1 走到 AP2，WLC 只要更新「用戶在哪台 AP」，IP 與金鑰都不變，最快。', { hide: ['u2'], hi: ['w1'] }, [F('u>a1>w1', '在 AP1', 'b'), F('w1>a2', '移到 AP2', 'g')]],
      ['跨 WLC：需要 Mobility Group', '兩台 WLC 設成 mobility peer，建立加密通道（UDP <b>16666、16667</b>），用戶資料才能交接。', { hide: ['u'], links: { 'w1-w2': 'hot', 'u2-a2': 'hide' } }, [F('w1>w2', '用戶狀態', 'p')]],
      ['L2 與 L3 漫遊', '兩邊 VLAN 相同就是 <b>L2 漫遊</b>。VLAN 不同時，原 WLC 當 <b>Anchor</b>，新 WLC 當 <b>Foreign</b>，流量經通道送回，IP 不變。', { hide: ['u'], tags: { w1: 'Anchor', w2: 'Foreign' } }, [F('u2>a3>w2>w1', 'IP 不變', 'g')]],
      ['HA SSO：一對一熱備援', '兩台同型號 WLC 以 <b>RP（備援埠）</b>相連，設定與 AP、用戶狀態即時同步。主機故障，AP 不用重新加入。', { hide: ['u'], off: ['w1'], tags: { w2: 'Active', w1: '' }, links: { 'w1-w2': 'down', 'a1-w1': 'down', 'a2-w1': 'down' } }, [F('u2>a3>w2', '不中斷', 'g')]],
      ['N+1：多台共用一台備援', '不同地點各有主要 WLC，共用一台備援。成本低，但切換時 <b>CAPWAP 要重新建立</b>，會短暫中斷。', { hide: ['u'], off: [], links: { 'w1-w2': 'up', 'a1-w1': 'good', 'a2-w1': 'good' }, tags: { w1: '主要', w2: '備援' } }, [F('a2>w1', '主要', 'b')]]
    ],
    keys: ['Mobility peer 需要：對方 WMI 的 IP、MAC、group 名稱；雙方都要設。', '同一個 mobility group 內共享金鑰，支援快速漫遊；不同 group 同一 domain 可漫遊，但要重新驗證。', 'SSO：同型號、同版本、時間同步；建議同時接 RP 與 RMI 做雙重偵測。', 'N+1 可以是不同型號，在 AP Join Profile 指定主要與次要 WLC。', '升級減少中斷：<b>ISSU</b>、AP 滾動升級、SMU 修補。', '快速漫遊 11r、OKC 與 11k／v 的概念，請看「漫遊、AirMatch 與 ClientMatch」。'],
    cli: { ios: 'wireless mobility group name CAMPUS\nwireless mobility mac-address 001e.e67e.75ff\nwireless mobility group member mac-address 001e.bd0c.5aff ip 10.1.100.12 public-ip 10.1.100.12 group CAMPUS\nshow wireless mobility summary\n! HA SSO（兩台都要設定後重開機）\nchassis redundancy ha-interface GigabitEthernet 3 local-ip 169.254.10.1 /24 remote-ip 169.254.10.2\nredundancy-management interface Vlan100 chassis 1 address 10.1.100.21 chassis 2 address 10.1.100.22\nshow redundancy\nshow chassis rmi', cx: '! Aruba 對應\n! AOS 8：Cluster（AAC／UAC）\n! AOS 10：Gateway Cluster（DDG／UDG）\nshow lc-cluster group-membership' },
    traps: ['mobility 狀態顯示 Control Path Down：防火牆擋了 UDP 16666；Data Path Down：擋了 16667。', '跨 WLC 的 WLAN 或 Policy Profile 設定不一致，漫遊時用戶被踢掉。'],
    src: ['c-roam', 'c-n1', 'c-wbp']
  });

  add({
    id: 'wqos', track: 'cwl', t: '無線 QoS、群播與 mDNS', min: 11, exam: 'CCIE Wireless 5.3–5.5',
    hook: '無線是大家輪流講話的房間。語音就像急診病患，要讓他先說，而且話要簡短。',
    scene: {
      nodes: { v: ['phone', -6.8, -2.8, '語音'], d: ['laptop', -6.8, 0.8, '下載'], t: ['phone', -6.8, 4.4, 'iPad'], ap: ['ap', -2.2, 0.8, 'AP'], w: ['wlc', 2.4, 0.8, 'WLC'], s: ['server', 7, -2.4, '影像來源'], tv: ['pc', 7, 3.6, 'Apple TV\n另一個 VLAN'] },
      links: 'v.ap d.ap t.ap ap-w w-s w-tv'
    },
    steps: [
      ['WMM：四條隊伍', '無線的 QoS 是 <b>WMM</b>（802.11e）：Voice、Video、Best Effort、Background。優先權高的<b>等待時間較短</b>，比較容易搶到發話權。', { hi: ['ap'] }, [[F('v>ap', 'Voice 先', 'o'), F('d>ap', 'Best Effort 等', 'w', { at: 0.9 })]]],
      ['有線與無線的標記對應', 'DSCP 46 對應 WMM Voice（UP 6）。C9800 預設信任 DSCP。整條路徑的交換器都要信任，否則標記中途被清掉。', { tbl: { t: '標記對應', h: ['應用', 'DSCP', 'WMM'], r: [['語音', '46 EF', 'Voice（UP 6）'], ['視訊', '34 AF41', 'Video（UP 4／5）'], ['一般', '0', 'Best Effort（UP 0）']] } }, [F('v>ap>w', 'DSCP 46', 'o')]],
      ['AVC 與限速', '<b>AVC</b> 辨識應用程式（Teams、YouTube），可標記、限速或封鎖。訪客可做<b>雙向限速</b>。', { tbl: null, hi: ['w'], tags: { d: '限速 5 Mbps' } }, [[F('v>ap>w', 'Teams 優先', 'o'), F('d>ap>w', 'YouTube 限速', 'b', { at: 0.8 })]]],
      ['群播在無線很昂貴', '群播用最低的基本速率傳送，而且沒有 ACK。<b>Media Stream（VideoStream）</b>把它轉成單播，用高速率個別送出。', { tags: { d: '' } }, [F('s>w>ap', '群播 1 份', 'p'), [F('ap>v', '轉單播', 'g'), F('ap>d', '轉單播', 'g')]]],
      ['mDNS Gateway：跨 VLAN 找 AirPlay', 'Bonjour／AirPrint 用鏈路本地群播 224.0.0.251，過不了路由器。WLC 當 <b>mDNS 閘道</b>快取服務，並依規則回應給另一個 VLAN。', { hi: ['w'] }, [F('tv>w', '我是 Apple TV', 'p'), F('t>ap>w', '有誰能投影？', 'o'), F('w>ap>t', 'Apple TV 在這', 'g')]]
    ],
    keys: ['語音要件：RSSI −67、SNR 25、重傳率 < 10%、頻道使用率 < 50%。', '<b>CAC</b>（准入控制）限制同時通話數，避免多一通電話害大家都斷。', 'Fastlane／Fastlane+ 是 Cisco 與 Apple、部分 Android 裝置的優先化合作。', '群播轉送模式建議用 <b>multicast-multicast</b>：WLC 只送一份給 AP 群組。', '開啟 IGMP snooping；關閉不需要的廣播轉送。', 'Aruba 對應：AirGroup（mDNS）、DMO（群播轉單播）、Air Slice。'],
    cli: { ios: 'wireless profile policy PP-VOICE\n service-policy input platinum-up\n service-policy output platinum\n vlan 20\n no shutdown\nwireless multicast\nwireless multicast 239.1.1.1\nmdns-sd gateway\nap dot11 5ghz cac voice acm\nshow wireless multicast\nshow mdns-sd summary\nshow policy-map interface wireless client mac <MAC> input', cx: '! Aruba 對應\n! AOS 8 virtual-ap profile\nwlan virtual-ap "CORP"\n    dynamic-mcast-optimization\n! AirGroup\nshow airgroup status' },
    traps: ['只在 WLC 設 QoS，接 AP 的交換器卻把 DSCP 重設成 0。', '為了 AirPlay 把所有設備放進同一個大 VLAN，廣播量暴增。'],
    src: ['x-cciew', 'c-wbp', 'm-voip']
  });

  add({
    id: 'meraki', track: 'cwl', t: 'Meraki 雲端無線', min: 10, exam: 'WLCOR 3.1.d、3.3／CCIE Wireless 3.9',
    hook: '不用自己養機房管理員，全部交給雲端。AP 插電上網就會自己下載設定，像新手機登入帳號一樣。',
    scene: {
      nodes: { c: ['cloud', 0, -4, 'Meraki\nDashboard'], ap: ['ap', -2.4, 0.4, 'MR／CW AP'], sw: ['switch', 2.4, 0.4, 'MS 交換器'], mx: ['fw', 6.8, 0.4, 'MX 防火牆'], u: ['laptop', -6.6, 2.6, '用戶'], s: ['server', 2.4, 4.6, '內部伺服器'] },
      links: 'c-ap ap-sw sw-mx sw-s u.ap ap~mx'
    },
    steps: [
      ['管理走雲端，資料走本地', 'AP 只把<b>管理資訊</b>送到雲端，用戶流量不經過雲端。雲端斷線時，網路照常運作，只是暫時不能改設定。', { links: { '*arc': 'hide' } }, [F('ap>c', '管理資料', 'p'), F('u>ap>sw>s', '用戶流量', 'g')]],
      ['Bridge mode', 'AP 直接把用戶放進有線網路，由上游 DHCP 配 IP。用戶可以存取內部資源，也最適合漫遊。', { hi: ['ap'], tags: { u: '10.1.10.50' } }, [F('u>ap>sw>s', 'VLAN 10', 'g')]],
      ['NAT mode', 'AP 自己發 10.x.x.x 位址，閘道與 DNS 是 10.128.128.128，出去時換成 AP 的 IP。適合小型訪客網路；換 AP 會重新 NAT，<b>不適合語音</b>。', { tags: { u: '10.x.x.x' } }, [F('u>ap', '10.x.x.x', 'o'), F('ap>sw>mx', 'AP 的 IP', 'b')]],
      ['Layer 3 漫遊與通道', '跨 VLAN 漫遊有兩種做法：<b>分散式 L3 漫遊</b>（AP 之間互相轉送）；或把 SSID 用通道集中到 <b>MX</b> 或 Campus Gateway。', { links: { '*arc': 'hot' }, tags: { u: 'IP 不變' } }, [F('u>ap', 'Wi-Fi', 's'), F('ap~mx', '通道', 'p')]],
      ['健康狀態與故障排除', 'Dashboard 的 <b>Wireless Health</b> 顯示用戶卡在關聯、驗證、DHCP 還是 DNS，並可直接遠端抓封包。', { links: { '*arc': 'hide' }, hi: ['c'], tbl: { t: '連線步驟成功率', h: ['步驟', '成功率'], r: [['關聯', '99%'], ['驗證', '97%'], ['DHCP', '82%'], ['DNS', '99%']] } }, [F('c>ap', '開始抓封包', 'p')]]
    ],
    keys: ['階層：Organization → Network → 設備。授權到期會影響管理，甚至服務，要追蹤到期日。', '新款 CW 系列 AP 可在 Meraki 雲端與 Catalyst（WLC）兩種管理模式之間切換。', 'AP 的上行要能連到雲端（TCP 443 等，清單在 Dashboard 的 Firewall info）。', '群組政策（Group Policy）可依設備類型或 RADIUS 屬性套用頻寬與防火牆規則。', 'Auto RF 類似 RRM；API 支援 REST 與 Webhook。', '本地狀態頁：連上 AP 後開啟 <code>my.meraki.com</code>，可在沒有雲端時查看狀態。'],
    cli: { ios: '! Meraki 沒有傳統 CLI，以 Dashboard 或 API 管理', cx: '! 概念對應：Meraki Dashboard ≈ HPE Aruba Networking Central\n! Bridge mode ≈ AOS 10 Bridged\n! 通道到 MX ≈ AOS 10 Tunneled 到 Gateway', py: 'import os, requests\n\nkey = os.environ["MERAKI_API_KEY"]  # 不要寫死在程式裡\nr = requests.get(\n    "https://api.meraki.com/api/v1/organizations",\n    headers={"Authorization": f"Bearer {key}"},\n    timeout=10,\n)\nr.raise_for_status()\nfor org in r.json():\n    print(org["id"], org["name"])' },
    traps: ['訪客 SSID 用 NAT mode，卻要求訪客能互傳檔案。NAT mode 會隔離用戶。', 'AP 顯示離線就以為 Wi-Fi 斷了。那只是「連不到雲端」，先確認用戶是否仍能上網。'],
    src: ['m-access', 'm-arch', 'm-trb']
  });

  add({
    id: 'wtrbl', track: 'cwl', t: '無線監控與故障排除', min: 12, exam: 'WLCOR 6.0、7.0',
    hook: '「Wi-Fi 很慢」就像跟醫生說「我不舒服」。要一步步問：哪裡、什麼時候、只有你嗎？',
    scene: {
      nodes: { u: ['laptop', -7, 0, '用戶'], ap: ['ap', -3.2, 0, 'AP'], w: ['wlc', 0.8, 0, 'C9800'], cc: ['brain', 0.8, -4, 'Catalyst Center\nAssurance'], sp: ['cloud', 6, -3.6, 'Cisco Spaces'], s: ['server', 6, 0.8, '應用伺服器'], r: ['ap', -3.2, 4.2, 'Rogue AP'] },
      links: 'u.ap ap-w w-cc w-s cc-sp r.ap'
    },
    steps: [
      ['先分段：無線、有線、還是應用', '用戶到 AP（RF）、AP 到 WLC（有線）、WLC 到伺服器（網路）。先看<b>重傳率</b>與<b>頻道使用率</b>，再決定往哪查。', { hi: ['u', 'ap'], tbl: { t: '分段檢查', h: ['段落', '看什麼'], r: [['用戶 ↔ AP', 'RSSI、SNR、重傳率、頻道使用率'], ['AP ↔ WLC', 'CAPWAP 狀態、介面錯誤、PoE'], ['WLC ↔ 伺服器', '延遲、DNS、防火牆']] } }, [F('u>ap>w>s', '哪一段慢？', 'o')]],
      ['Radioactive Trace：只追一個人', '輸入用戶 MAC，9800 會記下這台設備從關聯到拿 IP 的每一步，不影響其他人。', { tbl: null, hi: ['w'], tags: { u: '追蹤中' } }, [F('u>ap>w', '每一步都記錄', 'y')]],
      ['Catalyst Center Assurance', '<b>Client 360</b> 可回到過去看昨天下午 3 點的狀況。AI 建立基準線，異常才通知，並建議處理方式。', { hi: ['cc'], tags: { u: '健康分數 4/10' } }, [F('w>cc', '串流遙測', 'p'), F('cc>w', 'DHCP 逾時，建議檢查位址池', 'g')]],
      ['Rogue AP 與 wIPS', '不明 AP 若接在你的有線網路上，就是嚴重風險。先<b>分類與定位</b>。主動圍堵（containment）可能違法，只在確認是自己的網路時使用。', { hi: ['r'], tags: { r: '是否接在內網？' } }, [F('r>ap', '偵測到不明 SSID', 'r'), F('ap>w', '回報', 'p')]],
      ['Spaces 與 API', '<b>Cisco Spaces</b> 用位置資料做人流分析、資產追蹤與 IoT。C9800 支援 <b>NETCONF／RESTCONF</b>，Catalyst Center 與 Spaces 有 REST API。', { hi: ['sp'], tags: { r: '' } }, [F('w>cc>sp', '位置資料', 'p')]]
    ],
    keys: ['頻道使用率超過 50～60% 就會明顯變慢；重傳率應低於 10%。', '最有用的問題：只有一個人、一個區域、還是全部？什麼時候開始？', '用戶驅動程式是常見元凶，先更新再換 AP。', 'AP 主控台可用 <code>show controllers</code> 與 <code>show interfaces dot11Radio</code>。', 'iCAP（Intelligent Capture）能從 Catalyst Center 直接抓無線封包。', '驗證「變快了」要在相同位置、相同設備、相同時段比較。'],
    cli: { ios: 'show wireless client mac-address <MAC> detail\nshow wireless stats client delete reasons\nshow ap dot11 5ghz load-info\ndebug wireless mac <MAC> monitor-time 600\nshow wireless wps rogue ap summary\nshow logging profile wireless start last 10 minutes to-file bootflash:wlc.txt\nshow tech-support wireless', cx: '! Aruba 對應請看「Aruba 無線故障排除」\nshow auth-tracebuf mac <MAC>', py: 'import os, requests\n\n# 用 RESTCONF 讀取 9800 的 AP 資訊\nhost = "10.1.100.10"\nurl = f"https://{host}/restconf/data/Cisco-IOS-XE-wireless-access-point-oper:access-point-oper-data/capwap-data"\nr = requests.get(url, headers={"Accept": "application/yang-data+json"},\n                 auth=(os.environ["NET_USER"], os.environ["NET_PASS"]),\n                 verify="/etc/ssl/certs/corp-ca.pem", timeout=15)\nr.raise_for_status()\nfor ap in r.json().get("Cisco-IOS-XE-wireless-access-point-oper:capwap-data", []):\n    print(ap.get("name"), ap.get("ip-addr"))' },
    traps: ['只跑一次測速就下結論。無線會隨時間與位置變動，至少測三次。', '對隔壁公司的 AP 做圍堵，可能違反電信法規。'],
    src: ['x-wlcor', 'c-wbp', 'c-ccwl']
  });

  /* ================= Aruba 無線 ================= */
  add({
    id: 'aos8', track: 'awl', t: 'AOS 8：Conductor、Controller 與 Cluster', min: 13, exam: '實務：7005／7200 維運',
    hook: '總教練不下場打球，只負責排戰術；場上的隊長帶著球員打。Mobility Conductor 是總教練，Controller 是隊長。',
    scene: {
      nodes: { mc: ['brain', 0, -4.2, 'Mobility Conductor\nMCR'], c1: ['gw', -3.4, -0.6, 'Controller 1\nMD'], c2: ['gw', 3.4, -0.6, 'Controller 2\nMD'], a1: ['ap', -4.6, 3.4, 'AP1'], a2: ['ap', 4.6, 3.4, 'AP2'], u: ['laptop', 0, 4.6, '用戶'] },
      links: 'mc-c1 mc-c2 c1-c2 a1-c1 a2-c2 u.a1 u.a2 a1~c2'
    },
    steps: [
      ['階層式設定', '在 <b>Mobility Conductor</b> 的節點（例如 <code>/md/Taipei</code>）設定一次，往下繼承到所有 Managed Device。<b>AP 不能</b>接在 Conductor 上。', { links: { '*arc': 'hide', 'u-a2': 'hide' }, hi: ['mc'] }, [[F('mc>c1', '設定', 'p'), F('mc>c2', '設定', 'p')]]],
      ['也可以單機運作', '小型環境（例如一台 7005）用 <b>Standalone</b> 模式，自己就是全部，不需要 Conductor，但沒有 Cluster 與 AirMatch。', { hi: ['c1'], tags: { c1: 'Standalone 也可以' } }],
      ['Cluster 的角色：AAC 與 UAC', '每台 AP 有一個 <b>AAC</b>（AP Anchor Controller）；每個用戶依 MAC 雜湊分配到一個 <b>UAC</b>（User Anchor Controller）。兩者可以是不同台。', { links: { '*arc': 'hot' }, tags: { c1: 'AAC', c2: 'UAC' } }, [F('u>a1', 'Wi-Fi', 's'), F('a1~c2', 'GRE 到 UAC', 'p')]],
      ['漫遊時 UAC 不變', '用戶從 AP1 走到 AP2，還是由<b>同一台 UAC</b> 服務，IP、角色與防火牆連線都不變。', { links: { 'u-a1': 'hide', 'u-a2': 'up', '*arc': 'hide' }, tags: { c1: '', c2: 'UAC' } }, [F('u>a2>c2', '同一台 UAC', 'g')]],
      ['一台故障：Hitless Failover', '每個用戶都有 <b>S-UAC</b>（備援）並已同步狀態。L2 連通的 cluster 可以無感切換。', { off: ['c2'], links: { 'c1-c2': 'down', 'mc-c2': 'down', 'a2-c2': 'down', 'u-a1': 'up', 'u-a2': 'hide' }, tags: { c1: 'S-UAC 接手' } }, [F('u>a1>c1', '不中斷', 'g')]]
    ],
    keys: ['名稱對照：舊文件的 Mobility Master 就是現在的 <b>Mobility Conductor</b>；Local／Branch Controller 現在稱 Managed Device。', 'Cluster 需要 Conductor；成員必須<b>同一軟體版本</b>；不可與 HA-AP fast failover 並用。', '設定流程：ssid-profile + aaa-profile → <b>virtual-ap</b> → <b>ap-group</b>。', 'AP 找 Controller：靜態、DHCP Option 43、ADP 廣播、DNS（aruba-master／aruba-conductor）。', '授權用 AP 數計算：LIC-AP、LIC-PEF（防火牆）、LIC-RFP（無線入侵防護）等。', '存檔前設定只是暫存：修改後要 <code>write memory</code>，並確認目前所在節點。'],
    cli: { cx: '! 在 Mobility Conductor\ncd /md/Taipei\nconfigure terminal\nwlan ssid-profile "CORP-SSID"\n    essid "CORP"\n    opmode wpa2-aes\naaa profile "CORP-AAA"\n    authentication-dot1x "CORP-DOT1X"\n    dot1x-server-group "CLEARPASS"\n    dot1x-default-role "employee"\nwlan virtual-ap "CORP-VAP"\n    aaa-profile "CORP-AAA"\n    ssid-profile "CORP-SSID"\n    vlan 10\nap-group "HQ"\n    virtual-ap "CORP-VAP"\nwrite memory\nshow switches\nshow ap database\nshow ap active\nshow lc-cluster group-membership\nshow user-table', ios: '! Cisco 對應\n! ap-group ≈ Policy Tag；virtual-ap ≈ WLAN + Policy Profile\n! Cluster ≈ HA SSO + 負載分擔' },
    traps: ['在 Managed Device 直接改設定，會被提示要到 Conductor 改；用 disaster-recovery 硬改則會造成不同步。', 'AP 顯示 Inactive：先看 <code>show ap database long</code> 的旗標，常見是沒授權或國碼不符。', '舊機種（例如 7005）要先查官方支援的最高版本，再規劃升級。'],
    src: ['a-aos8c', 'a-aos8ug', 'a-aos8uac']
  });

  add({
    id: 'iap', track: 'awl', t: 'Instant AP 與 Instant On', min: 10, exam: '實務：中小型站台',
    hook: '一群朋友出遊，沒有導遊也沒關係，第一個到的人先當隊長。他累了，就換下一個人接手。',
    scene: {
      nodes: { a1: ['ap', -4, -1.4, 'IAP1\nVirtual Controller'], a2: ['ap', 0, -1.4, 'IAP2'], a3: ['ap', 4, -1.4, 'IAP3'], sw: ['cx', 0, 2.6, '交換器'], u: ['laptop', -6.8, 2.6, '用戶'], n: ['cloud', 5.6, 3.6, '網際網路'] },
      links: 'a1-sw a2-sw a3-sw u.a1 sw-n'
    },
    steps: [
      ['沒有控制器也能管', '同一個 VLAN 的 Instant AP 用廣播互相找到，自動組成一個 <b>Cluster</b>。', { hi: ['a1', 'a2', 'a3'] }, [[F('a1>sw>a2', 'Hello', 'b'), F('a1>sw>a3', 'Hello', 'b')]]],
      ['選出 Virtual Controller', '第一台啟動的 AP 通常成為 <b>Conductor</b>，擔任虛擬控制器。設定一次，同步給所有 AP。', { tags: { a1: 'Conductor' } }, [[F('a1>sw>a2', '設定', 'p'), F('a1>sw>a3', '設定', 'p')]]],
      ['流量直接落地', '每台 AP 自己把用戶放進 VLAN，不必繞到 Conductor。所以 AP 的交換器埠要 trunk 使用者 VLAN。', { hi: ['a1'] }, [F('u>a1>sw>n', '直接出去', 'g')]],
      ['Conductor 故障：自動改選', '其他 AP 幾秒內選出新的 Conductor，服務不中斷。建議指定 <b>Virtual Controller IP</b>，管理位址不會跟著變。', { off: ['a1'], links: { 'a1-sw': 'down', 'a1-u': 'hide' }, tags: { a2: '新 Conductor' } }, [F('a2>sw>a3', '我接手', 'g')]],
      ['Instant 與 Instant On 不一樣', '<b>Instant</b> 是企業級 AP 的一種運作模式，可納入 Central 或轉成 Campus AP。<b>Instant On</b> 是另一條小型企業產品線，用手機 App 管理，不能混用。', { off: [], links: { 'a1-sw': 'up', 'a1-u': 'up' }, tags: { a2: '' }, tbl: { t: '名稱很像，差別很大', h: ['', 'Instant（IAP）', 'Instant On'], r: [['對象', '中小至多站台', '小型商店'], ['管理', 'Web UI、Central、AirWave', '手機 App／雲端'], ['可轉 Campus AP', '可以', '不行']] } }]
    ],
    keys: ['出廠的 IAP 會發出 <code>SetMeUp-xx:xx:xx</code> 的設定用 SSID。', 'Unified AP（UAP）可依環境自動決定當 Instant、Campus 或 AOS 10 AP。', '角色與防火牆在 IAP 上也能用（Access Rules）。', 'IAP-VPN：分店 AP 直接與總部 Controller 建立 IPsec。', '不同 VLAN 的 IAP 不會自動成為同一個 Cluster。', 'Cluster 規模大或需要跨 L3 漫遊時，改用 AOS 10 + Gateway。'],
    cli: { cx: '! Instant AP 主控台／SSH\nconfigure terminal\nvirtual-controller-ip 10.1.5.10\nwlan ssid-profile CORP\n    essid CORP\n    type employee\n    opmode wpa2-aes\n    vlan 10\nend\ncommit apply\nshow summary\nshow clients\nshow aps\nshow election statistics\nconvert-aos-ap cap <Controller IP>', ios: '! Cisco 對應：Embedded Wireless Controller（EWC，已停止發展）\n! 或 Meraki 雲端管理' },
    traps: ['設定後忘了 <code>commit apply</code>，重開機就消失。', '交換器上的 port isolation 讓 IAP 彼此聽不到，結果每台都自認是 Conductor。', '採購時把 Instant On 當成 Instant，之後無法納入 Central。'],
    src: ['a-iap', 'a-rogue', 'a-iap85']
  });

  add({
    id: 'arole', track: 'awl', t: '角色、防火牆政策與訪客入口', min: 12, exam: 'HPE7-A01：Security、AAA',
    hook: '迪士尼手環不只是門票，還記得你能玩哪些設施、是不是貴賓。Aruba 的 User Role 就是網路手環。',
    scene: {
      nodes: { e: ['laptop', -7, -2.8, '員工'], g: ['phone', -7, 0.8, '訪客'], i: ['phone', -7, 4.4, '感測器'], ap: ['ap', -3, 0.8, 'AP'], gw: ['gw', 1.4, 0.8, 'Gateway\nPEF 防火牆'], cp: ['brain', 5.8, -3, 'ClearPass'], s: ['server', 6.6, 0.8, '內部主機'], n: ['cloud', 6.6, 4.4, '網際網路'] },
      links: 'e.ap g.ap i.ap ap-gw gw-cp gw-s gw-n'
    },
    steps: [
      ['每個人都有一個角色', '用戶一連上就拿到<b>初始角色</b>（例如 logon），只能做 DHCP、DNS。驗證後換成正式角色。', { tags: { e: 'logon', g: 'logon', i: 'logon' } }, [F('e>ap>gw', 'DHCP／DNS 可', 'g')]],
      ['角色 = 防火牆規則 + VLAN + 頻寬', '政策跟著人走，不管在哪台 AP、哪個 VLAN。<b>PEF</b> 是有狀態防火牆，能辨識應用程式。', { hi: ['gw'], tags: { e: 'employee' }, tbl: { t: '角色政策', h: ['角色', '允許'], r: [['employee', '內部 + 網際網路'], ['guest', '只有網際網路、限速'], ['sensor', '只到錄影主機']] } }, [F('e>ap>gw>s', '允許', 'g')]],
      ['ClearPass 決定給誰什麼角色', '依身分、設備類型、健康狀態、時間、地點組合判斷，回傳 <code>Aruba-User-Role</code>。', { hi: ['cp'], tags: { i: 'sensor' } }, [F('i>ap>gw>cp', 'MAC Auth + Profiling', 'y'), F('cp>gw', 'role = sensor', 'g')]],
      ['訪客入口 Captive Portal', '訪客拿到「需登入」的角色，HTTP 被導向 ClearPass Guest 登入頁。', { hi: ['g'], tags: { g: 'guest-logon' } }, [F('g>ap>gw', '開啟網頁', 'o'), F('gw>ap>g', '導向登入頁', 'b')]],
      ['登入後換角色', '登入成功，角色變成 guest：只能上網、碰不到內部。用 <b>MAC Caching</b> 可以讓他明天不用再登入。', { tags: { g: 'guest' } }, [F('g>ap>gw>n', '上網', 'g'), F('g>ap>gw>s', '禁止', 'r', { drop: true })]]
    ],
    keys: ['角色來源優先序（高到低）：伺服器回傳（VSA）→ 伺服器規則 → 驗證方式的預設角色 → 初始角色。', '規則由上往下比對，最後隱含拒絕；<code>user</code> 是別名，代表這個用戶自己的 IP。', '規則要允許的基本項目：DHCP、DNS、到登入頁伺服器的 HTTPS。', 'ClearPass 服務順序：Service 比對 → Authentication → Role Mapping → Enforcement。', 'ClearPass 套件：Policy Manager、Guest、Onboard（BYOD 憑證）、OnGuard（健康檢查）。', '登入頁要用公認 CA 的憑證，避免訪客看到警告。'],
    cli: { cx: '! AOS 8 Controller\nip access-list session GUEST-ACL\n    any any svc-dhcp permit\n    user any svc-dns permit\n    user alias INTERNAL any deny\n    user any svc-http permit\n    user any svc-https permit\nuser-role guest\n    access-list session GUEST-ACL\naaa authentication captive-portal "CP-GUEST"\n    server-group "CLEARPASS"\n    login-page "https://guest.example.com/guest/login.php"\nshow rights guest\nshow user-table role guest\nshow datapath session table <用戶 IP>', ios: '! Cisco 對應\n! User Role ≈ ISE 授權結果（dACL、SGT、VLAN）\n! ClearPass ≈ Cisco ISE' },
    traps: ['把 DHCP 規則放在 deny 後面，用戶連 IP 都拿不到。', '訪客角色只擋 10.0.0.0/8，忘了公司也用 172.16.0.0/12。', 'ClearPass 回傳的角色名稱與設備上的拼字不同，用戶會落到預設角色。'],
    src: ['a-roles', 'a-aos8ug', 'a-ubt']
  });

  add({
    id: 'awip', track: 'awl', t: '無線入侵防護、遠端 AP 與 Mesh', min: 11, exam: 'HPE7-A01：Security／A07',
    hook: '有人在你家門口擺了一個長得一模一樣的門。無線入侵防護就是巡邏員，專門找出假門。',
    scene: {
      nodes: { ap: ['ap', -2.4, -0.6, '你的 AP'], am: ['ap', 2.4, -0.6, 'Air Monitor'], r: ['ap', -6.4, 3, 'Rogue AP'], n: ['ap', 6.6, 3, '隔壁公司 AP'], sw: ['cx', 0, -4, '公司交換器'], u: ['laptop', -2.4, 4, '員工'], h: ['laptop', 2.4, 4.4, '假熱點'] },
      links: 'ap-sw am-sw r-sw u.ap n.am h.am u.h'
    },
    steps: [
      ['三種外來 AP', '<b>Interfering</b>：只是鄰居。<b>Rogue</b>：<b>接在你的有線網路上</b>，最危險。<b>Honeypot／Evil Twin</b>：假冒你的 SSID 騙員工連線。', { hi: ['r'], links: { 'u-h': 'hide' }, tags: { r: 'Rogue', n: 'Interfering', h: 'Evil Twin' } }],
      ['怎麼判斷是不是 Rogue', '比對無線聽到的 MAC 與有線交換器看到的 MAC。兩邊都出現，代表它接在公司內網。', { tags: { sw: '看到相同 MAC' } }, [F('r>sw', '有線端', 'r'), F('am>sw', '無線端也聽到', 'p')]],
      ['AP 模式與 Air Monitor', '一般 AP 邊服務邊抽空掃描；<b>Air Monitor（AM）</b>專職監聽；<b>Spectrum Monitor</b> 分析非 Wi-Fi 干擾。高安全環境可配置專用 AM。', { tags: { sw: '' }, hi: ['am'] }, [[F('n>am', '掃描', 'b'), F('h>am', '掃描', 'r')]]],
      ['防護：保護自己的用戶', '可以阻止<b>自己的員工</b>連到 Evil Twin。對別人的 AP 做圍堵可能違法，請先確認法規與公司政策。', { hi: ['u'], links: { 'u-h': 'up' } }, [F('u>h', '連到假熱點', 'r', { drop: true }), F('u>ap', '連到公司 AP', 'g')]],
      ['遠端工作：RAP 與 Microbranch', '<b>RAP</b>（AOS 8）：在家插上 AP，自動建 IPsec 回公司，就有公司 SSID。<b>Microbranch</b>（AOS 10）：由 Central 管理，可做分流與政策路由。', { hi: ['ap'], tags: { ap: 'RAP／Microbranch', r: '', n: '', h: '' } }, [F('u>ap>sw', 'IPsec 回公司', 'g')]]
    ],
    keys: ['Rogue 的關鍵是「<b>是否接在有線內網</b>」，不是訊號強弱。', '啟用 802.11w／WPA3 可讓 Deauth 攻擊失效。', '接入交換器啟用 802.1X 或 port security，從源頭阻止私接 AP。', 'Mesh：<b>Portal</b> 有接線，<b>Point</b> 靠無線回傳。戶外與難拉線處適用，跳數越少越好。', '發現 Rogue 的處理：定位 → 在交換器上關閉該埠 → 找到實體設備 → 記錄。', 'Cisco 對應：wIPS、Rogue 分類、OEAP、Mesh RAP／MAP（注意 Cisco 的 RAP 是 Root AP，意思不同）。'],
    cli: { cx: '! AOS 8\nshow wms rogue-ap list\nshow ap monitor ap-list ap-name <AP>\nids general-profile "default"\nshow ap mesh topology\nshow ap remote debug mgmt-frames ap-name <AP>', ios: '! Cisco 9800 對應\nshow wireless wps rogue ap summary\nshow wireless wps rogue ap detailed <MAC>' },
    traps: ['把隔壁公司的 AP 全部標為 Rogue 並啟動圍堵。', '看到 Rogue 告警就忽略，結果是員工私接的家用分享器，繞過所有防護。'],
    src: ['a-rogue', 'a-aos8ug', 'a-iap']
  });

  add({
    id: 'awqos', track: 'awl', t: '體驗最佳化：QoS、DMO、Air Slice 與 UXI', min: 10, exam: 'HPE7-A01：Performance',
    hook: '餐廳出菜慢，不一定是廚師的錯，可能是走道塞住了。先量測，再對症下藥。',
    scene: {
      nodes: { ux: ['phone', -6.6, -2.4, 'UXI 感測器'], v: ['phone', -6.6, 1, 'Teams 通話'], i: ['phone', -6.6, 4.4, 'IoT'], ap: ['ap', -1.8, 1, 'AP'], sw: ['cx', 2.4, 1, 'CX 交換器'], s: ['server', 7, 1, '應用'], c: ['cloud', 2.4, -3.6, 'Central AI'] },
      links: 'ux.ap v.ap i.ap ap-sw sw-s sw-c'
    },
    steps: [
      ['端到端的優先權', 'WMM 只管空中。AP 把 WMM 轉成 DSCP，交換器要 <b>trust dscp</b>，優先權才不會中斷。', { tags: { sw: 'qos trust dscp' } }, [F('v>ap>sw>s', 'DSCP 46', 'o')]],
      ['DMO：群播轉單播', '<b>Dynamic Multicast Optimization</b> 把群播影像轉成單播，用高速率送出；用戶太多時再切回群播。', { hi: ['ap'], tags: { sw: '' } }, [F('s>sw>ap', '群播', 'p'), [F('ap>v', '單播', 'g'), F('ap>i', '單播', 'g')]]],
      ['Air Slice：為應用保留空中時間', '利用 Wi-Fi 6 的 OFDMA 排程，讓 Teams、Zoom 或 AR／VR 優先取得資源。', { tags: { v: 'Air Slice' } }, [[F('v>ap', '保證時槽', 'o'), F('i>ap', '剩餘時槽', 'w', { at: 0.8 })]]],
      ['UXI：像真人一樣測試', '感測器定時連 Wi-Fi、拿 IP、解析 DNS、開應用程式。使用者還沒抱怨，你就先知道。', { hi: ['ux'], tbl: { t: 'UXI 測試結果', h: ['項目', '結果'], r: [['關聯', '0.2 秒'], ['DHCP', '4.8 秒（異常）'], ['DNS', '20 毫秒'], ['Teams', '正常']] } }, [F('ux>ap>sw>s', '模擬使用者', 'y')]],
      ['Central AI Insights', '比較同規模的其他站台，指出「這裡的 DHCP 失敗率偏高」並建議處理。', { tbl: null, hi: ['c'] }, [F('sw>c', '遙測', 'p'), F('c>sw', '建議：檢查 DHCP relay', 'g')]]
    ],
    keys: ['先看空中：頻道使用率、低速率用戶、重傳率。', '關閉低於 12 Mbps（或 24 Mbps）的基本速率，減少管理訊框佔用時間。', '限制 SSID 數量，最好 4 個以內。', '<b>ClientMatch</b> 引導用戶到較好的 AP 與頻段。', '丟棄不需要的廣播與群播：broadcast-filter all／arp。', 'AirGroup 讓 AirPlay、AirPrint 跨 VLAN，並可依角色或位置限制。'],
    cli: { cx: '! AOS 8\nwlan virtual-ap "CORP-VAP"\n    broadcast-filter all\n    dynamic-mcast-optimization\nwlan ssid-profile "CORP-SSID"\n    a-basic-rates 12 24\n    a-tx-rates 12 18 24 36 48 54\n    wmm\nshow ap debug radio-stats ap-name <AP> radio 0\n! CX 交換器\ninterface 1/1/1\n    qos trust dscp', ios: '! Cisco 對應\n! DMO ≈ Media Stream；UXI ≈ Catalyst Center Sensor／ThousandEyes\n! Air Slice ≈ Fastlane+ 與 OFDMA 排程' },
    traps: ['broadcast-filter 開太嚴，讓需要廣播的舊系統失效。', '看到慢就加 AP。同頻干擾變多，反而更慢。'],
    src: ['a-aos8ug', 'x-acp', 'a-vsg']
  });

  add({
    id: 'awts', track: 'awl', t: 'Aruba 無線故障排除', min: 12, exam: 'HPE7-A01：Troubleshooting',
    hook: '偵探辦案先看時間線：幾點幾分發生什麼。無線排錯也一樣，先把用戶的連線過程排出來。',
    scene: {
      nodes: { u: ['laptop', -7, 0, '用戶'], ap: ['ap', -3.2, 0, 'AP'], sw: ['cx', 0.6, 0, '交換器'], g: ['gw', 4.4, 0, 'Controller／Gateway'], cp: ['brain', 7.6, -3, 'ClearPass'], d: ['server', 7.6, 3, 'DHCP'] },
      links: 'u.ap ap-sw sw-g g-cp g-d ap~g'
    },
    steps: [
      ['AP 起不來', '由下往上：燈號與 <b>PoE</b> → 有沒有 IP → 找不找得到 Controller 或 Central → 憑證與白名單 → 授權。', { links: { '*arc': 'hide' }, hi: ['ap'], tbl: { t: 'AP 開機檢查', h: ['現象', '先查'], r: [['沒有燈', 'PoE、網路線'], ['有燈沒 IP', 'VLAN、DHCP'], ['有 IP 不上線', 'DNS、Option 43、防火牆'], ['上線但沒 SSID', 'ap-group／群組、國碼']] } }, [F('ap>sw>g', '我要報到', 'o')]],
      ['看得到 SSID 卻連不上', '<code>show auth-tracebuf</code> 列出每一步：關聯、EAP、四向交握。停在哪一行，就查哪一段。', { tbl: null, hi: ['g'], tags: { u: 'EAP 失敗' } }, [F('u>ap>sw>g>cp', 'EAP', 'o'), F('cp>g', 'Reject', 'r')]],
      ['ClearPass Access Tracker', '看這筆請求落在哪個 Service、為什麼拒絕、回傳什麼角色。<b>完全沒紀錄</b>代表 RADIUS 根本沒到。', { hi: ['cp'] }, [F('g>cp', 'RADIUS', 'b'), F('cp>g', '錯誤：憑證不受信任', 'r')]],
      ['連上了但不通', '<code>show user-table</code> 看角色與 IP；<code>show datapath session table</code> 看流量是不是被防火牆擋（<b>D 旗標 = 被拒絕</b>）。', { hi: ['g'], tags: { u: 'role: logon（不對）' } }, [F('u>ap>sw>g', '流量', 'o', { drop: true })]],
      ['連得上、但很慢', '看用戶訊號、連線速率、重傳與頻道使用率，並確認流量走向：Bridged 看交換器，Tunneled 看 Gateway。', { links: { '*arc': 'hot' }, tags: { u: '−79 dBm、6 Mbps' } }, [F('u>ap', '低速率', 'r'), F('ap~g', '通道正常', 'g')]]
    ],
    keys: ['五個必背：<code>show ap database</code>、<code>show ap active</code>、<code>show user-table</code>、<code>show auth-tracebuf</code>、<code>show datapath session table</code>。', 'AP 與 Controller 之間：PAPI UDP 8211、GRE 協定 47、IPsec UDP 4500（CPsec、RAP）。', 'GRE 額外負擔要考慮 MTU；大封包不通先測 jumbo 或調整。', 'AOS 10 主要在 Central 排錯：Live Events、AI Insights、遠端主控台。', '時間不同步會讓憑證驗證與 log 對照全部失準。', '收集 <code>show tech-support</code> 再開案，並附上發生時間與用戶 MAC。'],
    cli: { cx: 'show ap database long\nshow log all 50\nshow ap active\nshow ap association client-mac <MAC>\nshow auth-tracebuf mac <MAC>\nshow user-table mac <MAC>\nshow rights <角色名稱>\nshow datapath session table <用戶 IP>\nshow ap debug client-stats client-mac <MAC>\npacket-capture datapath mac <MAC> all\nshow tech-support', ios: '! Cisco 對應\nshow wireless client mac-address <MAC> detail\ndebug wireless mac <MAC> monitor-time 600' },
    traps: ['在 ClearPass 找不到紀錄，就一直改 ClearPass 政策。問題在前面，封包根本沒到。', '只重開 AP 沒留紀錄，問題下週又回來。'],
    src: ['a-aos8ug', 'a-oto', 'a-fwd']
  });
}
