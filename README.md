# Vivian 心肺監測

寵物（Vivian）的心跳/呼吸計次紀錄 PWA + 趨勢儀表板。回診時可直接把折線圖拿給醫生看。

## 功能

- **記錄畫面**：超大按鈕「💗 點一下計次」，目前 23/50 + 即時推估「下/分」。
- **計到 50 自動切到結果頁**：顯示時間 + 心跳 + 呼吸 + 備註欄。
- **歷史紀錄**：列表 + 折線圖（紅=心跳、藍=呼吸）。
- **資料寫到 Google Sheet「vivian 心肺監測」**：欄位 日期 / 時間 / 心跳/分 / 呼吸/分 / 備註 / 體重(kg)。
- **PWA**：加到手機桌面就像 App，離線可記錄（本地暫存）。

## 檔案

| 檔案 | 用途 |
|---|---|
| `index.html` | App 殼 + 三個畫面（記錄 / 結果 / 歷史） |
| `style.css` | 手機優先樣式 |
| `app.js` | 計次邏輯、推估、本地存、上傳 Sheets、折線圖 |
| `manifest.json` | PWA 設定（裝置上的名稱/圖示/顏色） |
| `sw.js` | Service Worker（離線快取） |
| `Code.gs` | Google Apps Script — 收前端 POST、寫進 Sheet |
| `部署指南.md` | 一步一步教怎麼部署 |

## 快速開始

1. 看 [部署指南](./部署指南.md) 把 Apps Script 部署起來，拿到網址。
2. 把網址貼進 [app.js](./app.js) 第 3 行 `SHEETS_API_URL`。
3. 把整包丟上 GitHub Pages / Netlify。
4. 手機開網址 → 加到主畫面。

## 目前狀態

✅ **已上線可用**（5/14 確認）

- 三個畫面、計次邏輯、推估、本地存、折線圖、Sheets 寫入、PWA 設定 — 全完成
- 圖示 PNG（`icon-192.png` 6.8KB / `icon-512.png` 30KB）— 已產
- `SHEETS_API_URL` 已填入真實 Apps Script Web App
- GitHub repo：[live90200-Elio/vivian-vitals](https://github.com/live90200-Elio/vivian-vitals)（`main` 分支）
- `.gitignore` 已補（排除 OS 雜檔 + IDE 設定 + node_modules）
