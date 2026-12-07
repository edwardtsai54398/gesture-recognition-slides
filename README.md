# 在瀏覽器裡做即時手勢辨識（Slidev）

黑底配 #76B900 綠色強調的投影片，共 29 頁，另加 1 頁問答備用頁。講稿已放進每頁的演講者備註（按 `P` 或開 `/presenter` 可看），完整講稿也另存一份文件。

## 使用方式

```bash
npm install
npm run dev      # 開發模式，瀏覽器開 http://localhost:3030
npm run build    # 輸出靜態網站到 dist/
npm run export   # 匯出 PDF（需要 playwright-chromium）
```

## 檔案

| 檔案 | 內容 |
| --- | --- |
| `slides.md` | 投影片本體（講稿在每頁最後的 `<!-- -->` 註解裡） |
| `slides.src.md` | 不含講稿的原始檔；改講稿後可再合併 |
| `style.css` | 主題：黑底、綠色強調、表格與程式碼樣式 |
| `components/Placeholder.vue` | 還沒放圖的位置會顯示虛線框 |
| `setup/mermaid.ts` | 第 29 頁流程圖的配色 |
| `public/img/worker_timeline.svg` | 第 16 頁時間序圖 |

## 待放的圖片

原稿裡的截圖沒辦法從文件匯出，請放到 `public/img/` 下，再把對應的 `<Placeholder … />` 換成 `<img src="/img/檔名" />`。

| 頁 | 圖片 | 建議檔名 |
| --- | --- | --- |
| 3 | 影像 → 數字 → 神經網路 → 座標 四格示意圖 | `model-overview.png` |
| 4 | HandLandmarker 兩階段流程圖 | `hand_landmarker_pipeline.png` |
| 7 | vision 物件內容 | `vision-object.png` |
| 8 | wasm 示意圖 | `wasm.webp` |
| 11 | IMAGE 與 VIDEO 模式對照圖 | `image-vs-video.png` |
| 23 | 愛心手勢：正面／旋轉／側拍 | `heart-angles.png` |
| 26 | heart／ok／none 樣本各一張 | `sample-*.png` |
| 28 | 規則版與 KNN 版的鏡頭對比畫面（或錄好的影片） | — |
| 29 | Model Maker 影片、中文註解版 Colab 的 QR code | — |

第 5 頁的偵測結果截圖已改用程式碼呈現，沒有放圖片位置。

## 動畫

- **Magic Move**：第 7、12、14、21、22 頁。第 21、22 頁左側的步驟清單會跟著程式碼一起切換。
- **逐行標亮**：第 17 頁左右兩欄同步標亮（對照原稿的 7 個點擊步驟），第 27、28 頁也逐段標亮。
- **v-click**：依各頁的視覺建議排了點擊順序。
