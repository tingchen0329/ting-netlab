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

- `tests/ui.mjs` 用本機 Chrome 或 Edge，不必安裝套件，約 25 秒。可以只跑一組，例如 `node tests/ui.mjs labs`。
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
