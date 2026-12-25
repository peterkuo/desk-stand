# desk-stand 專案規則

此為獨立的 GitHub Pages Web App（繁中顯示名稱：**極簡立牌印製**，英文：**Desk Stand**）。先讀共用庫 `../webapp-kit/AGENTS.md` 及其共用章節，無法存取時讀 [完整規則快照](docs/WEBAPP-RULES.md)。使用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新，再依序閱讀 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先完整讀完第一、二層，絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 狀態。
- 本專案預設零外部執行期 CDN，所有輸入與 QR Code 編碼（`qr.js`）均 100% 本機執行，絕不將電話號碼或 Wi-Fi 密碼寫入網址、分享內容或統計請求。
- 頁首採低調純文字版號與署名 `v001 · Beta by TaiOne`（`version.js` 維持標準 `const RELEASE = 'v001';` 格式）；`Beta` 轉正時移除 `· Beta` 標記並編下一版。
- 列印與匯出 PNG（300 dpi `2480 × 3508 px`）維持**零網站浮水印**，不可加入站名、網址或作者標誌。
- 離線單檔 `offline.html` 僅保留 R042 說明頁底部指向 `https://peterkuo.github.io/webApps/` 的單一外連（使用者主動點擊才連線），其餘外部連結、統計與動態資源一律禁止。
- 公開工具每次存檔並發布須同步 Local 測試清單與 GitHub 公開 `webApps` 目錄（多對話並行優先使用 `directory-queue.mjs` 投遞箱）。
