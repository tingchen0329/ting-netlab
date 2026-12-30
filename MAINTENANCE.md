# 每兩週檢視

上次完成：2026-12-28

每兩週檢視一次。做完整輪後，才更新上面的日期，並在最下方加一筆紀錄。

## 1. 開始前

- `git status`、`git fetch`。有未提交的修改先看清楚，不要覆蓋；本機落後時用 `git pull --ff-only`。
- 檔案一律用 LF 換行（`.gitattributes` 已設定）。`sw.js` 的版本號由檔案內容算出，換行不同就會和 CI 不一致。

## 2. 查更新

只採用官方來源。第三方文章只當線索，查不到官方佐證就不要寫進網站。

| 項目 | 查哪裡 | 對應檔案 |
|---|---|---|
| Cisco 考綱與版本 | Cisco Learning Network 的 exam topics 頁；考綱 PDF 在 `learningcontent.cisco.com` | `catalog.js`、`questions.js`、`reference.js` |
| CCIE 實作形式與 AI 模組時程 | Learning Network「CCIE Practical Exam Format with AI DOO Module」 | `reference.js`、`lessons-ccna.js` 的 `aiops` |
| HPE 考試 | `certification-learning.hpe.com/tr/datasheet/exam/<代號>`（PDF，最後一行有修訂日期） | `reference.js`、`questions.js` |
| Cisco 軟體與產品 | IOS XE 版本說明清單、C9000 智慧交換器常見問題 | `reference.js` 的 `NL.gear` |
| Aruba 軟體與產品 | `support.hpe.com` 的 AOS-CX、AOS-10、AOS-8 版本說明 | `reference.js` 的 `NL.gear` |
| 重大資安公告 | Cisco Security Advisories、HPE Security Bulletins | `NL.news`、`lessons-ccna.js` 的 `patch` |
| 標準與法規 | IEEE 802.11、Wi-Fi Alliance、數位發展部與 NCC（6 GHz） | `lessons-wifi.js` |

`www.cisco.com` 與 `arubanetworking.hpe.com` 會擋大量的自動請求（403）。放慢速度，或改用瀏覽器查看。

## 3. 納入網站

- 課程：每課都要有官方文件（`src`）、至少 2 題題目、對應到考綱（`NL.blue`）。
- 新課程要在 `catalog.js` 排順序，並在 `guide.js` 的 `NL.pre` 填先備課程。適合新手的課再加進 `NL.path`，先備課程要排在前面。
- 新指令要在 `explain.js` 加一行白話說明。新手路線與實驗解答裡的指令沒有說明時，測試會失敗。
- 動畫：每一步盡量有封包，標籤寫短。封包的 `L` 要由外到內列出，用到新的標頭時，在 `scene.js` 的 `LAYER` 加圖例。
- 題目：自編，不可使用考古題。正確答案放第一個；錯誤選項要一樣完整，不要讓正解總是最長。新題加在各領域最後，題號才不會變動。
- 改 `NL.checked` 日期，並在 `NL.news` 最前面加上重要變更（首頁顯示 5 筆）。
- 課程、實驗、題數有變時，更新 `README.md`。

## 4. 測試

```
node tools/build-sw.mjs
node tests/content.test.js
node tests/sim.test.js
node tests/store.test.js
node tests/ui.mjs
```

- `tests/ui.mjs` 用本機 Chrome 或 Edge，不必安裝套件，約 1 到 3 分鐘，沒有顯示卡的電腦比較慢。可以只跑一組，例如 `node tests/ui.mjs labs`；分組說明在檔案最上方。
- 測試不可以依賴電腦速度：等待條件成立，不要等固定秒數；次數固定，不要用時間決定。
- 發現 bug 先補一個會失敗的測試，再修程式。連續兩輪全部通過才算完成。
- 這台電腦沒有安裝 Node.js，可以用 VS Code 內建的版本（PowerShell）：

```
$env:ELECTRON_RUN_AS_NODE = '1'
& "$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe" tests/ui.mjs | Out-Host
```

## 5. 上線

使用者在 2026-12-28 同意：每兩週的更新，測試通過後自動上線。

1. 第 4 節的測試連續兩輪全部通過，才可以上線。有任何一項失敗就不要推送，並回報原因。
2. 提交到 `main` 後執行 `git push origin main`。不可使用強制推送。
3. GitHub Actions 會再測試一次，通過才部署。等到部署成功，並確認公開網站的 `sw.js` 版本號和本機相同。
4. 部署失敗時，公開網站會維持舊版。找出原因修好後再推送。

## 紀錄

### 2026-12-30（使用者要求的改善，不是例行檢視）

- 新手路線：6 關，課程與實驗穿插。新增 3 課（網路是什麼、IP 位址怎麼看、第一次用命令列）與 9 題。
- 新增名詞解釋、指令白話說明、先備課程、下一步。
- 動畫：封包逐站走，新增字幕、封包組成圖例、封裝過程、丟棄與無線電波效果、重播、逐站停。手機版重新安排標籤。
- 模擬器：新增 ARP 表、MAC 表、`show interfaces <埠>`；`no access-list`、`no username`、`permit host` 可以使用。
- 修正 bug：
  - 快速捲動或換頁後，動畫可能停住不動。
  - 字型載入後，標籤位置不準。
  - 3D 檔案下載失敗一次後，要重新整理才會再試。
  - 同時開兩個分頁時，後存檔的會蓋掉另一頁的進度。
  - 安裝提示被瀏覽器拒絕時出現錯誤。
  - SSH 實驗連到錯的課程；部分課程的封包標頭名稱錯誤。
- 測試：壓力測試改成固定 200 次換頁（原本看時間，慢的電腦只測到 3 到 5 次）；瀏覽器中斷時立刻失敗，不會卡住；新增 `beginner` 與 `scene` 兩組。
- 移除沒有用到的雲端同步程式。

### 2026-12-28

- 新增 CCNA v2.0：7 課、52 題、考綱對照、模擬考。另新增「資安公告怎麼讀」。
- 新增 4 個實驗：PAT、浮動靜態路由、TACACS+、OSPF 鄰居排錯。模擬器支援 NAT、標準 ACL、TACACS+。
- 更新 CCIE 的 AI 模組時程、HPE 考試比重、產品近況、台灣 6 GHz 規定。
- 修正 bug：
  - 在介面模式輸入 `do configure terminal` 後，設定會寫到錯的位置。
  - 先設 access 再改 trunk 時，`show running-config` 的順序錯誤，貼回設備會被拒絕。
  - 在 Windows 產生的 `sw.js` 版本號和 CI 不同。
  - 5 個官方文件連結失效。
- 待確認：HPE 不再公布各技術主題的比重，HPE 模擬考仍依舊的主題比重抽題。
