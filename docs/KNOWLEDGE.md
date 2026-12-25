# desk-stand 知識庫

## 🎯 第一層：願景、憲法與真人原話（神聖不可動）

- **全權授權啟動原話（2026-12-25）**：「全都做，一個對話負責一個 app，直接開工、git、gh 收尾、全程自己判斷、不要問我。」
- **核心規格原話**：「極簡無印風 A4 對折立牌生成器，專攻兩種高質感日常場景切換：1. 『臨時停車電話牌』（大字等寬手機號碼、一句客氣提示語如『暫停一下，馬上移車』、支援一鍵勾選折線防窺設計或顯示備用聯絡方式）；2. 『訪客 Wi-Fi 立牌』（輸入 SSID、密碼與加密類型，純本機產生標準 WIFI:T:WPA;S:...;; QR Code，免裝任何外部 CDN 庫）。畫面即時預覽上下翻轉對稱的 A4 對折站立版面（標示淡灰色虛線折線與剪裁記號），一鍵 @media print 直接印 A4 或匯出高清 300dpi 等級 PNG，零網站浮水印、100% 本機不洩漏住家 Wi-Fi 與手機號碼。」
- **版本標記**：沿用三位數版號 `v001`，頁首低調顯示 `v001 · Beta` 與純文字 `by TaiOne`。

## 💡 第二層：給人看的技術真相與決策依據

- **為什麼自己寫 `qr.js` 而不載 CDN 庫？** 為了做到真正的「100% 本機處理、零外部依賴、斷網與單檔 `offline.html` 長久可用」，並符合住家 Wi-Fi 密碼絕不觸網的隱私底線。`qr.js` 實作 ISO/IEC 18004 Byte mode（UTF-8，Version 1–10，ECC L/M/Q/H，上限 271 bytes at level L），足夠容納所有常見 Wi-Fi SSID／密碼。
- **為什麼 `version.js` 仍是 `'v001'` 而不是 `'v001 · Beta'`？** 因為共用庫 `sw.js`、`prepare-preview.mjs`、`publish.mjs` 與 `catalog.mjs` 以嚴格正則 `^const RELEASE = 'v(\d+)';$` 解析版號。`· Beta` 只呈現在頁首 UI，轉正時移除標記並升版即可。
- **為什麼分享鍵（R053）放在主頁，卻不包含用戶的電話或 Wi-Fi？** 立牌生成器屬於 R053 的「工具／生成器型」，分享按鈕應放在主頁；但電話號碼與 Wi-Fi 密碼屬於敏感隱私，因此分享按鈕嚴格只分享乾淨網址 `https://peterkuo.github.io/desk-stand/?lang=<lang>`，絕不夾帶個人輸入。
- **300 dpi PNG 尺寸怎麼來的？** 標準 A4 紙為 `210 × 297 mm`，換算 300 dpi 像素即 `round(210/25.4*300) = 2480`、`round(297/25.4*300) = 3508`。瀏覽器預覽採用 `aspect-ratio: 210 / 297` 與 `container-type: inline-size` 等比例縮放，列印則透過 `@media print` 與 `@page { size: A4 portrait; margin: 0; }` 精確輸出實尺 A4。
- **為什麼 `offline.html` 保留 `webApps` 連結？** 依 R042，說明頁底部連結在離線單檔亦須保留（僅使用者主動點擊才連線，不自動觸網）；專案內 `tools/verify.mjs` 與 `tools/history.mjs` 已放行該單一 `https://peterkuo.github.io/webApps/` 錨點，同時維持禁止所有其他外連與動態資源。

## ⭐ 第三層：核心決策與踩坑解法

- **折線防窺設計**：開啟後背面（上半 180° 旋轉面）改顯示極簡「臨時停車中／防窺背面」提示框，隱藏電話號碼，避免停在巷弄或私人車位時從車後／車內視角露出手機；雙面皆加上淡灰防窺折線記號供彈性內折。
- **防抖與等寬**：電話號碼、備用號碼與 Wi-Fi 密碼皆採 `font-variant-numeric: tabular-nums` 等寬字體；Toast 採底部 `position: fixed` 不擠動版面，重置支援 4.5 秒 Undo 復原。
- **Safe `localStorage`**：所有存取包在 `try/catch` 中並含 `schemaVersion: 1`，損毀 JSON 自動降級至安全範例值（`0900-000-000` / `Guest-WiFi`），嚴格只呼叫 `.getItem(`/`.setItem(`/`.removeItem(` 以相容 `history.mjs` 封存隔離。

## 📥 第四層：近期收件區

- （尚無待決項目；轉正前建議補實機 iPhone/Android 列印邊界與實際手機相機掃碼實測）
