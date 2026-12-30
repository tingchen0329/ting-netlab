# 網路工程師養成模擬器

用 3D 封包動畫學 Cisco 與 Aruba 的有線和無線網路。80 堂課、23 個 CLI 實驗、353 題自編練習題，可線上或離線使用。

**線上網址：** https://tingchen0329.github.io/ting-netlab/

## 離線使用

| 方式 | 做法 | 適合 |
|---|---|---|
| 瀏覽器離線 | 連網開啟一次網址，首頁顯示「離線內容已就緒」後，之後沒有網路也能開 | 手機、電腦 |
| 安裝成 App | Android／Chrome／Edge：按「安裝到這台裝置」。iPhone：Safari → 分享 → 加入主畫面，並連網開啟一次 | 每天使用 |
| 下載檔案 | 本頁 **Code → Download ZIP**，解壓縮後開啟 `index.html` | 不能連外網的電腦 |

三種方式的學習進度分開保存。用首頁最下方的「備份與還原進度」搬移。

## 背景音樂

預設開啟，在第一次點畫面或按鍵時開始播放（瀏覽器規定）。按選單的「音樂」可以關閉，設定會記住。切到其他分頁或 App 時自動暫停。

曲目：[Uplifting Acoustic Guitar And Piano](https://freemusicarchive.org/music/fretbound/acoustic-background-music/uplifting-acoustic-guitar-and-piano/)，作者 Music for Creators，採用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授權，已調整音量、剪去結尾空白並重新壓縮。換曲子時，取代 `music.mp3`，並更新首頁最下方、本段與 `licenses/music.txt` 的標示。

## 修改網站

1. 修改檔案後執行 `node tools/build-sw.mjs`，更新離線版本。
2. 執行測試：`for t in tests/*.test.js; do node "$t"; done`，再執行瀏覽器測試 `node tests/ui.mjs`（需要 Chrome）。
3. 推送到 `main`，GitHub Actions 測試通過後自動部署。

每兩週檢視一次內容，步驟與紀錄在 [MAINTENANCE.md](MAINTENANCE.md)。

## 資料與安全

- 沒有後端、追蹤或廣告，也不會連到其他網站。進度只存在你的瀏覽器。
- 實驗室請用練習密碼，密碼不會存檔。
- 使用 [three.js](https://threejs.org/)（MIT）與 Inter、Outfit 字型（OFL），授權文字在 `licenses/`。
- 題目為自編練習，不是真實考題。本站與 Cisco、HPE 無關。
