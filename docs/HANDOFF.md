# 專案交接（desk-stand · 極簡立牌印製）

## 目標與使用情境
- 繁體中文顯示名稱：**極簡立牌印製**（英文：**Desk Stand**）
- 用途：極簡無印風 A4 對折立牌生成器，支援兩種日常場景切換：
  1. **臨時停車電話牌**：等寬大字手機號碼、客氣提示語與一鍵常用句、折線防窺設計（背面隱藏號碼並顯示防窺折線）、備用聯絡方式。
  2. **訪客 Wi-Fi 立牌**：SSID、密碼（可切換顯示／隱藏）、加密類型（WPA/WPA2/WPA3、WEP、開放網路）、隱藏網路與迎賓短句；純本機 `qr.js`（ISO/IEC 18004 Byte mode UTF-8，Versions 1–10，ECC L/M/Q/H）產生標準 `WIFI:T:...;S:...;;` QR Code。
- 版面即時預覽上下翻轉 180° 對稱的 A4 對折站立版面（淡灰色虛線折線與角落剪裁記號），支援 `@media print` 直印 A4 或匯出 300 dpi PNG（`2480 × 3508 px`），零網站浮水印。
- 裝置優先：全裝置通用（桌機雙欄即時預覽、手機單欄直覺觸控）。

## 使用者已確認的偏好、專案例外及原因
- 全權授權一次完成 `v001 · Beta` 建立、驗收、Git、GitHub 建倉、GitHub Pages 發布、Local 登記與目錄投遞箱。
- 視覺嚴格遵守 `TASTE.md`：低彩度暖紙色、線條 SVG 圖示（無 emoji 主按鈕）、等寬數字不抖動、首屏 1 秒可用、零外部執行期 CDN。
- 隱私底線：100% 本機處理與 `localStorage` 草稿保存，零上傳；分享按鈕（R053 工具型放主頁）只複製乾淨工具連結，絕不含電話號碼或 Wi-Fi 密碼；成品列印與匯出 PNG 零浮水印。
- `Beta` 標記：`version.js` 維持標準三位數 `v001`，頁首低調顯示 `v001 · Beta by TaiOne`（純文字不可點選）。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js` / `locales.js`（完整 18 語系）/ `qr.js`（純 JS ISO/IEC 18004 QR 編碼器）
- `site.js`（瀏覽器／主畫面獨立更新策略 + 僅正式站觸發 GoatCounter `/desk-stand/`）/ `sw.js` / `download.js` / `versions.js`
- `localStorage`：`desk-stand.language`、`desk-stand.state.v1`（含 `schemaVersion: 1`，損毀自動降級）
- 離線單檔：`offline.html`（由 `tools/prepare-preview.mjs` 產生，僅保留 R042 說明頁底部 `webApps` 單一外連）

## 單檔離線版產生與驗收、授權和素材來源
- MIT License（TaiOne），全部圖示（`tools/icons.mjs`）、SVG 與 `qr.js` 皆為自製，使用系統字型，詳見 `docs/RIGHTS.md`。
- `tools/offline.mjs` 產出之 `offline.html` 已通過 `file://` 直接開啟與 Wi-Fi QR 渲染驗證。

## 本次更新（v002 · Beta，2026-12-26 依 `docs/REVIEW.md` 完成 Top 3 與關鍵 Bug 修繕）
- **手機端動線重排（`<=860px`）與消除輸入退格稅**：將 `.action-bar` 拆為 `.workspace` 獨立區塊，桌機維持左欄表單＋操作列／右欄預覽；手機版改為「精簡預覽置頂（`34dvh`）→ 編輯表單 → 底部拇指熱區輸出操作列」，終結盲打與折返跑。為 `#phoneInput`、`#ssidInput`、`#passwordInput` 加上預設值 `focus` 自動全選與 44px 一鍵清除鈕（`×`）。
- **修復 300 dpi PNG 匯出長文字截斷與重疊**：重寫 `drawCanvasHalf()` Wi-Fi 憑證與迎賓短句排版，動態量測左側多語標籤寬度並對長 SSID／長密碼／長迎賓短句啟用 `wrapLines()` 自動折行，確保 PNG 與 HTML 預覽一致；另補齊 WPA/WEP 空密碼提醒與 `preset1`–`preset3` 切換語系同步。
- **去工程腔、淨化複製與 R098/R099 強化**：卡片預覽與 PNG 改用 18 語系 `wifiNameShort` 取代硬編碼 `SSID`；`buildCopyPayload()` Wi-Fi 模式改複製乾淨人話（移除 `WIFI:T:...;;` 原始字串），停車模式隱藏複製鈕；`#resetBtn` 與高頻操作以細分隔線區隔並維持 4.5 秒 Undo（R099）；`#toast` 升級 `popover="manual"` Top Layer（R098）；`previewMeta` 與 `exportedToast` 補上白話折疊與超商列印提示（18 語系同步更新）。
- **驗收結果（v002）**：
  - `node tools/offline.mjs`：已重建 `offline.html`
  - `node --test tools/verify.mjs`：**PASS（19/19）**
  - `stability-lint desk-stand --strict`：**PASS（0 error, 0 warn）**
  - `stability-smoke desk-stand`：**PASS（5/5 gates）**

## 本次更新的通用偏好與範本同步狀態
- 2026-12-25 依據 `webapp-kit` 最新範本建立（含 `TASTE.md`、`R042`、`R053`、`stability-lint`、`stability-smoke`）。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- Local 測試清單（`catalog.local`）：已登記 `"desk-stand": "極簡立牌印製"`；執行 `catalog.mjs --refresh` 時本機 4417 服務未啟動回報 `fetch failed`（待服務開啟後自動刷新）。
- GitHub 公開目錄（`webApps`）：已投遞佇列 `directory-queue.mjs`（`id: 5`、`status: pending`、`version: v001`、`sha: d8fc508b5d2565f7f1bbbc0fb7db399f3a348d34`），由總排程統一 `flush`。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
node ..\webapp-kit\tools\stability-lint.mjs desk-stand --strict
node ..\webapp-kit\tools\stability-smoke.mjs desk-stand
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/desk-stand`（公開，分支 `main`）
- Pages 來源：`main` 分支根目錄
- 正式網址：`https://peterkuo.github.io/desk-stand/`
- 發布提交 SHA（`v001 · Beta`）：`d8fc508b5d2565f7f1bbbc0fb7db399f3a348d34`（Pages API `status: built`、`error: null`）
- 正式站 HTTP 查核備註：自本機執行 `curl -4`／Node `fetch` 連線 `peterkuo.github.io` 發生逾時（同時測 `https://peterkuo.github.io/webApps/` 亦逾時，屬本機網路連線 GitHub Pages CDN 問題，非專案異常）；已透過 `gh api` 確認遠端 `main` 之 `version.js` 為 `const RELEASE = 'v001';` 且 `index.html` 含 `v001`、`· Beta`、`by TaiOne`，以及 Pages build `1502728015` 狀態為 `built`。
- 注意：因目前本機 `gh` OAuth 權杖未含 `workflow` scope，已自初始提交移除範本內 `.github/workflows/verify.yml`（GitHub Pages 直接由 `main` 根目錄靜態部署，不依賴 Actions）。

## 如何查核線上版本與本機待發布內容
- `git rev-parse HEAD` / `git ls-remote origin refs/heads/main`
- 線上核對：`https://peterkuo.github.io/desk-stand/version.js` 與首頁 `v001 · Beta by TaiOne`

## 統計、搜尋驗證及索引狀態
- GoatCounter 端點：`https://taione.goatcounter.com/count`，固定路徑 `/desk-stand/`、固定標題 `desk-stand`，僅正式站連線時送出（已以 `verify.mjs` 模擬驗證，未對正式後台造假流量）。
- Google Search Console：尚未設定個別驗證碼。

## 已測項目與結果、實機待測項目
- `node --test tools/verify.mjs`：**PASS（19/19）**
- `stability-lint desk-stand --strict`：**PASS（0 error, 0 warn）**
- `stability-smoke desk-stand`：**PASS（5/5 gates）**
- 暫存無頭 Edge CDP E2E + QR 數學回讀（測畢已刪）：**PASS** — QR 35 組 ISO/IEC 18004 回讀（V1–V10、L/M/Q/H、特殊字元與中文 SSID）、停車牌／折線防窺／備用聯絡、Wi-Fi QR／開放網路／隱藏網路、300 dpi PNG（`2480×3508`）、`@media print` 樣式與 `printToPDF`、複製／分享隱私隔離、重置／復原、`localStorage` 重載與損毀自癒、說明窗 `?`/`Esc`/R042 連結、桌面 `1280×800` 與手機 `390×844`/`844×390` 及 `de`/`ar` RTL 零溢位、`file://` 開啟 `offline.html`，0 筆 `console.error`/`pageerror`/失敗請求。
- 待實機確認：iPhone Safari / Android Chrome 實際加入主畫面、實體印表機 A4 實尺邊界與實機相機掃描 Wi-Fi QR Code。

## 已知限制與下一步
- `qr.js` 支援 UTF-8 Byte mode 至 Version 10（L 等級最多 271 bytes），已覆蓋絕大多數 Wi-Fi SSID／密碼。
- 後續轉正（移除 `· Beta`）時可依實機列印與掃碼回饋微調字距與折線對比，並更新版號發布。
