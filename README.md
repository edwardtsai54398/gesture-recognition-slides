# 在瀏覽器裡做即時手勢辨識（Slidev）

**線上簡報：<https://gesture-recognition-slides.netlify.app>**

共 29 頁。講稿已放進每頁的演講者備註（按 `P` 或開 `/presenter` 可看），完整講稿也另存一份文件。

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

