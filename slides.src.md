---
theme: default
title: 在瀏覽器裡做即時手勢辨識
info: 手勢辨識簡報：視覺辨識入門、前端實作、手勢特效渲染、訓練自己的手勢
colorSchema: dark
highlighter: shiki
lineNumbers: false
drawings:
  persist: false
transition: fade
mdc: true
fonts:
  sans: Noto Sans TC
  mono: JetBrains Mono
  weights: '400,500,700'
layout: cover
class: cover
---

<div class="kicker">前言</div>

# 在瀏覽器裡做即時手勢辨識

<div class="mt-2 text-lg muted">主播比個手勢，直播畫面就出現特效</div>

<div v-click class="mt-6">

- 手勢辨識能不能在瀏覽器裡完成？難在哪裡？
- 最花功夫的部分，正好是**前端擅長的事**

</div>

<div v-click class="route">
  <div class="stop"><span class="kicker">01</span><b>視覺辨識入門</b></div>
  <div class="arrow">→</div>
  <div class="stop"><span class="kicker">02</span><b>前端實作</b></div>
  <div class="arrow">→</div>
  <div class="stop"><span class="kicker">03</span><b>手勢特效渲染</b></div> 
  <div class="arrow">→</div>
  <div class="stop"><span class="kicker">04</span><b>訓練自己的手勢</b></div>
</div>

<!--NOTES 1-->

---

<div class="kicker">一、視覺辨識入門</div>

# 電腦眼中的手：2,764,800 個數字

- 一張 1280 × 720 的畫面 = 921,600 個像素，每個像素 3 個顏色值
- 我們只想知道兩件事：**手在哪裡？每根手指在哪裡？**
- 不用自己訓練：Google MediaPipe 提供現成模型，`npm install` 就能在瀏覽器使用
- 同一個工具箱還有臉部、姿勢、**手勢辨識**、物件偵測，這次要用的是 `HandLandmarker`

<div class="grid grid-cols-4 gap-3 mt-6 text-sm">
  <div class="card muted">Face Landmarker</div>
  <div class="card hl"><strong>Hand Landmarker</strong></div>
  <div class="card muted">Gesture Recognizer</div>
  <div class="card muted">Pose Landmarker</div>
</div>
<div class="small muted mt-2">MediaPipe Tasks › Vision</div>

<!--NOTES 2-->

---

<div class="kicker">一、視覺辨識入門</div>

# 模型在做什麼？影像進去，座標出來

<div class="grid grid-cols-2 gap-8">
<div>

- 影像對電腦來說是一長串數字：每個像素的顏色值
- 神經網路一層一層地把數字乘上權重、加總，傳給下一層
- 最後輸出 **63 個數字**：21 個點的 x、y、z

<div v-click class="card hl mt-4 text-sm">

**模型** ＝ 函式　**權重** ＝ 函式裡訓練好的常數　**推論** ＝ 呼叫一次

</div>
</div>
<div>
<Placeholder label="影像 → 數字 → 神經網路 → 座標 四格示意圖" file="model-overview.png" h="16rem" />
</div>
</div>

<!--NOTES 3-->

---

<div class="kicker">一、視覺辨識入門</div>

# `HandLandmarker` 的兩階段辨識

<div class="grid grid-cols-2 gap-8">
<div>

1. **找手掌**：整張畫面掃一遍，框出手在哪裡
2. **看細節**：只看框裡的區域，標出 21 個關節
3. **省力的設計**：下一幀直接沿用這一幀的位置，找不到手時才重新從第 1 步開始

<div v-click class="mt-4">

> 為什麼找手掌，不找整隻手？手指會彎曲、會交疊；手掌的形狀幾乎不變。

</div>
</div>
<div>
<img src="/img/hand_landmarker_pipline.png" class="w-full rounded" style="max-height:17rem;object-fit:contain" />
</div>
</div>

<!--NOTES 4-->

---

<div class="kicker">一、視覺辨識入門</div>

# 偵測結果長什麼樣子

<div class="grid grid-cols-[1fr_1.05fr] gap-6">
<div class="text-sm">

- `landmarks`：第一層是手，第二層是 21 個關節點；x、y 是畫面中的正規化座標，z 是以手腕為原點的相對深度
- `worldLandmarks`：結構同上，單位是真實世界的公尺，數值是節點和手掌中心的距離
- `handedness`：第一層是左／右手判斷，第二層是該隻手的其他可能

```js
const result = handLandmarker.detect(image);
```

</div>
<div>

```js
{
  landmarks: [            // 每隻手一組
    [ { x: 0.52, y: 0.71, z: 0 },      // 0 手腕
      { x: 0.47, y: 0.66, z: -0.02 },  // 1
      ...                               // 共 21 個點
    ]
  ],
  worldLandmarks: [ ... ], // 結構相同，單位是公尺
  handedness: [
    [ { categoryName: "Right", score: 0.97, ... } ]
  ]
}
```

</div>
</div>

<!--NOTES 5-->

---

<div class="kicker">一、視覺辨識入門</div>

# 正規化座標

<div class="grid grid-cols-2 gap-8">
<div>

- x、y 是相對影像寬高的**比例**，原點在左上角
- 換算：1280 × 720 的影像，x = 0.5 → 640 px，y = 0.25 → 180 px
- 手部分超出畫面時，數值可能小於 0 或大於 1
- z：以手腕為原點的相對深度，越小越靠近鏡頭
- `worldLandmarks`：以手的中心為原點，單位公尺

</div>
<div>
<svg viewBox="0 0 400 250" class="w-full">
  <rect x="20" y="20" width="360" height="202" fill="#0d0d0d" stroke="#76b900" stroke-width="2"/>
  <text x="24" y="14" fill="#8a8a8a" style="font-size:12px">(0, 0)</text>
  <text x="330" y="240" fill="#8a8a8a" style="font-size:12px">(1, 1)</text>
  <line x1="200" y1="20" x2="200" y2="70" stroke="#76b900" stroke-dasharray="4 4"/>
  <line x1="20" y1="70" x2="200" y2="70" stroke="#76b900" stroke-dasharray="4 4"/>
  <circle cx="200" cy="70" r="7" fill="#76b900"/>
  <text x="212" y="66" fill="#fff" style="font-size:14px">(0.5, 0.25)</text>
  <text x="212" y="86" fill="#76b900" style="font-size:14px">→ (640px, 180px)</text>
  <text x="150" y="150" fill="#555" style="font-size:13px">1280 × 720</text>
</svg>
</div>
</div>

<!--NOTES 6-->

---

<div class="kicker">一、視覺辨識入門</div>

# 建立 handLandmarker 實例

<div class="grid grid-cols-[1.25fr_1fr] gap-6">
<div>

````md magic-move {lines: false}
```js
const vision = await FilesetResolver.forVisionTasks(".../wasm");
```
```js
const vision = await FilesetResolver.forVisionTasks(".../wasm");
const handLandmarker = await HandLandmarker.createFromOptions(vision, {
  baseOptions: { modelAssetPath: ".../hand_landmarker.task" },
  runningMode: "VIDEO",
  numHands: 2,
});
```
````

<div v-click="1" class="mt-3">
<img src="/img/vision-object.png" class="w-full rounded" style="max-height:7rem;object-fit:contain" />
</div>

</div>
<div v-click="1">

| 參數 | 意義 |
| --- | --- |
| `vision` | .js、.wasm 執行引擎的路徑清單 |
| `modelAssetPath` | 模型檔路徑 |
| `.task` | 模型壓縮檔，包含模型 meta、兩階段的模型權重 |

</div>
</div>

<!--NOTES 7-->

---

<div class="kicker">一、視覺辨識入門</div>

# WebAssembly（wasm）是什麼

<div class="grid grid-cols-[1.3fr_1fr] gap-8 text-[0.95rem]">
<div>

### 為什麼 MediaPipe 要用 wasm

- C++、Rust 等語言編譯成的二進位指令，在瀏覽器裡以**接近原生的速度**執行
- MediaPipe 核心是 C++，編譯成 wasm 後，瀏覽器與 Android、iOS 共用同一套程式，不必改寫成 JS
- 每一幀都有大量像素與模型運算，正是 wasm 擅長的工作

### wasm 與 .js 的分工

- `.wasm`：讀取 `.task` 模型、前處理、執行兩個模型與追蹤、輸出 21 個座標
- `.js`：下載並初始化 wasm、連接瀏覽器 API、在兩邊傳遞 `detect()` 的影像與結果

</div>
<div>
<Placeholder label="wasm 示意圖" file="wasm.webp" h="17rem" />
</div>
</div>

<!--NOTES 8-->

---

<div class="kicker">一、視覺辨識入門</div>

# 有了座標，手勢怎麼判斷

- `HandLandmarker` 只輸出座標，沒有手勢名稱
- 第三階段「**分類**」：把 21 個座標判斷成手勢，有三種方案

<div class="route text-sm" style="margin-bottom:0.8rem">
  <div class="stop end"><b>找手掌</b></div><div class="arrow">→</div>
  <div class="stop end"><b>21 個關節</b></div><div class="arrow">→</div>
  <div class="stop"><b>分類</b>規則／內建／自訂</div>
</div>

| 方案 | 做法 | 特點 |
| --- | --- | --- |
| 前端寫規則 | 用關鍵點的相對距離與角度判斷 | 不需訓練，但角度一變就容易失效 |
| 內建手勢 | `GestureRecognizer` 現成清單 | 直接可用，但只有固定幾種手勢 |
| 自訂訓練 | Model Maker，或自建分類器 | 能辨識任何手勢，需要收集資料 |

<!--NOTES 9-->

---

<div class="kicker">二、前端實作</div>

# 從一張圖片，到即時影像上的特效

- 起點：一張圖片 → 一次推論 → 21 個座標
- 目標：鏡頭每秒 30 張畫面 → 即時判斷手勢 → 畫出特效

<div class="route">
  <div class="stop end"><b>一張圖片</b>21 個座標</div>
  <div class="arrow">→</div>
  <div v-click class="stop"><span class="kicker">1</span><b>推論迴圈</b>影片模式、只在新影格推論<div class="small muted">第 11–13 頁</div></div>
  <div v-click class="stop"><span class="kicker">2</span><b>手勢分類</b>Gesture Recognizer 補上最後一段<div class="small muted">第 14 頁</div></div>
  <div v-click class="stop"><span class="kicker">3</span><b>效能</b>時間預算、Web Worker、CPU 與 GPU<div class="small muted">第 15–18 頁</div></div>
  <div v-click class="stop"><span class="kicker">4</span><b>畫上畫面</b>座標轉換與特效渲染<div class="small muted">第 19–22 頁</div></div>
  <div class="arrow">→</div>
  <div class="stop"><b>即時特效</b></div>
</div>

<!--NOTES 10-->

---

<div class="kicker">二、前端實作</div>

# 圖片模式與影片模式

| | IMAGE | VIDEO |
| --- | --- | --- |
| 呼叫方式 | `detect(image)` | `detectForVideo(video, 時間戳)` |
| 每次呼叫 | 都從手掌偵測開始 | 沿用上一幀，手掌追丟才重新偵測 |
| 狀態 | 沒有，每張圖互不相關 | 保留上一幀的結果 |

<div class="mt-4 text-sm muted">模式在建立實例時決定：第 7 頁的 <code>runningMode: "VIDEO"</code></div>

<div class="mt-4">
<img src="/img/image-vs-video.png" class="w-full rounded" style="max-height:9rem;object-fit:contain" />
</div>

<!--NOTES 11-->

---

<div class="kicker">二、前端實作</div>

# VIDEO 模式與重複影格

<div v-click="1" class="card mb-3 text-sm" style="display:inline-block">迴圈每秒約 <strong>60</strong> 次，鏡頭每秒 <strong>30</strong> 張影格</div>

````md magic-move {lines: true}
```js
function loop() {
  const result = handLandmarker.detectForVideo(video, performance.now());
  requestAnimationFrame(loop);
}
```
```js {2,3,5}
function loop() {
  if (video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    const result = handLandmarker.detectForVideo(video, performance.now());
  }
  requestAnimationFrame(loop);
}
```
```js {1,2}
video.requestVideoFrameCallback(function loop(now, metadata) {
  const result = handLandmarker.detectForVideo(video, now);
  video.requestVideoFrameCallback(loop);
});
```
````

<!--NOTES 12-->

---

<div class="kicker">二、前端實作</div>

# requestVideoFrameCallback 瀏覽器支援度

<div class="grid grid-cols-[1.4fr_1fr] gap-6">
<div class="text-[0.78rem]">

| 平台 | 瀏覽器 | 支援起始版本 |
| --- | --- | --- |
| 桌面 | Chrome／Edge／Opera | 83／83／69 |
| 桌面 | Firefox | **132** |
| macOS／iOS | Safari | **15.4** |
| Android | Chrome、Firefox、WebView | 目前版本支援 |
| Android | Samsung Internet | 13.0 |
| Android | Opera Mini | 未知 |

</div>
<div class="text-sm">

- iOS 上的 Chrome、Edge 都使用 Safari 核心，看 Safari 這一列即可
- 舊瀏覽器：偵測 API 是否存在，不存在就退回 `requestAnimationFrame` ＋ 上一頁的判斷

```js
if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) {
  // 新影格才觸發
} else {
  // rAF + currentTime 判斷
}
```

</div>
</div>

<!--NOTES 13-->

---

<div class="kicker">二、前端實作</div>

# Gesture Recognizer 補上管線的最後一段

<div class="grid grid-cols-[1.45fr_1fr] gap-6">
<div class="code-sm">

<div class="route text-xs" style="margin-top:0">
  <div class="stop end"><b>手部偵測</b></div><div class="arrow">→</div>
  <div class="stop end"><b>關鍵點</b></div><div class="arrow">→</div>
  <div v-click="1" class="stop"><b>分類</b></div>
</div>

<div class="mt-3"></div>

````md magic-move
```js
const result = handLandmarker.detectForVideo(video, timestamp);
```
```js
const result = gestureRecognizer.recognizeForVideo(video, timestamp);
```
````

<div v-click="1" class="text-sm">

- `result.gestures`：每隻手一組，包含 `categoryName` 與 `score`
- `landmarks`、`handedness` 與之前相同

</div>
</div>
<div v-click="2">

| 內建手勢 |
| --- |
| `Thumb_Up`、`Victory`、`Closed_Fist`、`Open_Palm`、`Pointing_Up`、`Thumb_Down`、`ILoveYou` |
| `None`：沒有比出手勢 |

<div class="small muted mt-2">

[Gesture Recognizer 官方文件](https://ai.google.dev/edge/mediapipe/solutions/vision/gesture_recognizer/web_js)

</div>
</div>
</div>

<!--NOTES 14-->

---

<div class="kicker">二、前端實作</div>

# 每張畫面的時間預算

<div class="grid grid-cols-[1fr_auto] gap-6 items-center">
<div>

- 60Hz 螢幕：每 **16.7ms** 交出一張畫面
- 瀏覽器自己要做樣式、排版、繪製、合成：約 **6ms**
- 留給 JavaScript 的時間：約 **10ms**

</div>
<div class="card text-sm" style="min-width:15rem">
  <div class="flex h-6 rounded overflow-hidden">
    <div style="flex:10;background:#76b900"></div>
    <div style="flex:6.7;background:#333"></div>
  </div>
  <div class="flex justify-between mt-1 small"><span>JavaScript ≈ 10ms</span><span class="muted">瀏覽器 ≈ 6ms</span></div>
</div>
</div>

<div v-click class="mt-4">

**推論 ＋ 畫特效（都是 JavaScript） ≤ 約 10ms**

| 情境（60Hz） | JavaScript 要做的事：推論 ＋ 畫特效 | JavaScript 可用時間 | 結果 |
| --- | --- | --- | --- |
| 推論 5ms | 5 ＋ 4 ＝ 9ms | 約 10ms | **足夠** |
| 推論 12ms | 12 ＋ 4 ＝ 16ms | 約 10ms | <span class="warn">不足</span> |
| 推論 30ms | 30 ＋ 4 ＝ 34ms | 約 10ms | <span class="warn">不足</span> |

</div>

<div class="foot">「畫特效」＝ 我們在 Canvas 上呼叫 drawImage；「瀏覽器繪製」＝ 我們的程式跑完後，瀏覽器把頁面畫到螢幕上。兩者不同。</div>

<!--NOTES 15-->

---

<div class="kicker">二、前端實作</div>

# 超出預算時，把推論移到 Web Worker

<img src="/img/worker_timeline.svg" class="w-full mt-1 rounded" style="max-height:19rem;object-fit:contain;filter:invert(0.92) hue-rotate(180deg)" />

<div class="grid grid-cols-3 gap-3 text-sm mt-2">
  <div v-click class="card">不使用 Worker：5 張畫面只更新 <span class="warn">2</span> 張</div>
  <div v-click class="card hl">使用 Worker：5 張畫面<strong>全部更新</strong></div>
  <div v-click class="card">推論沒有變快，但不再佔用畫面更新的時間</div>
</div>

<!--NOTES 16-->

---

<div class="kicker">二、前端實作</div>

# 主執行緒與 Worker 的資料流動

<div class="grid grid-cols-[1.15fr_1fr] gap-4 code-sm">
<div>
<div class="small muted mb-1">主執行緒</div>

```js {none|1-3|4-6|4-6|4-6|4-6|9|11}
video.requestVideoFrameCallback(async function sendFrame(now) {
  video.requestVideoFrameCallback(sendFrame);
  if (isInferenceBusy) return;
  isInferenceBusy = true;
  const bitmap = await createImageBitmap(video);
  worker.postMessage({ bitmap, timestamp: now }, [bitmap]);
});

worker.onmessage = (e) => { isInferenceBusy = false; latest = e.data; };

function render() { drawEffect(latest); requestAnimationFrame(render); }
```

</div>
<div>
<div class="small muted mb-1">Worker</div>

```js {none|none|none|2|3-4|5|none|none}{at:1}
self.onmessage = (e) => {
  const { bitmap, timestamp } = e.data;
  const result = gestureRecognizer.recognizeForVideo(bitmap, timestamp);
  bitmap.close();
  self.postMessage({ result, timestamp });
};
```

<div v-click="2" class="mt-3 text-sm card">→ ImageBitmap <strong>轉移</strong>給 Worker，不複製</div>
<div v-click="5" class="mt-2 text-sm card">← 結果連同時間戳送回</div>
</div>
</div>

<!--NOTES 17-->

---

<div class="kicker">二、前端實作</div>

# 同一個模型，在 CPU 與 GPU 上的推論時間

<div class="grid grid-cols-[1fr_1.2fr] gap-8 items-center">
<div>

- 裝置：MacBook Pro M1
- 推論時間會在**手剛進入畫面**、**畫面中有兩隻手**時突然變高
- 判斷會不會卡頓，要看**慢的那一端**（PR95）
- 同一個模型在其他裝置上的推論時間會不同，請在你要支援的裝置上量測

</div>
<div class="card">
  <div class="small muted mb-2">推論時間（ms）</div>
  <div class="text-sm mb-1">CPU</div>
  <div class="flex items-center gap-2 small"><span class="w-10 muted">中位數</span><div style="width:calc(24.5 * 0.55rem);height:0.9rem;background:#555"></div><span>24.5</span></div>
  <div class="flex items-center gap-2 small mt-1"><span class="w-10 muted">PR95</span><div style="width:calc(25.6 * 0.55rem);height:0.9rem;background:#777"></div><span>25.6</span></div>
  <div class="text-sm mb-1 mt-3" style="color:#76b900">GPU</div>
  <div class="flex items-center gap-2 small"><span class="w-10 muted">中位數</span><div style="width:calc(15.9 * 0.55rem);height:0.9rem;background:#5a8f00"></div><span>15.9</span></div>
  <div class="flex items-center gap-2 small mt-1"><span class="w-10 muted">PR95</span><div style="width:calc(20.3 * 0.55rem);height:0.9rem;background:#76b900"></div><span>20.3</span></div>
</div>
</div>

<div class="foot">測試裝置、瀏覽器版本、輸入解析度、樣本數；排除前 30 筆初始化數據</div>

<!--NOTES 18-->

---

<div class="kicker">三、手勢特效渲染</div>

# 結合影片與特效

<style>.slidev-page table td:first-child{white-space:nowrap}</style>

- 拿到推論的手部座標後，特效如何呈現在觀眾畫面中？
- 特效要在主播端就處理，還是觀眾端補上？

<div v-click>

| | 主播端合成 | 觀眾端渲染 |
| --- | --- | --- |
| 做法 | 特效畫進影像，再推流 | 影像照常推流，另外傳送手勢事件，由觀眾端畫特效 |
| 優點 | 特效與畫面天生同步；沿用既有推流與播放器；觀眾端不用修改 | 特效不受影像壓縮影響；觀眾可關閉、自訂、互動 |
| 缺點 | 特效隨影像壓縮，細節可能模糊 | 影像與事件走不同路徑，<span class="warn">需要對齊時間</span>；不同平台要各自對齊以及載入特效檔 |

</div>

<div v-click class="grid grid-cols-[1fr_1.4fr] gap-4 items-center">
<div>

- 結論：**選主播端合成**
- 影片和特效每一幀都畫到**同一張 Canvas** 上

</div>
<div>

```js
const stream = canvas.captureStream(30); // 合成後的畫面 → MediaStream，接到既有推流管道
```

</div>
</div>

<!--NOTES 19-->

---

<div class="kicker">三、手勢特效渲染</div>

# 特效可以是什麼格式？

| 格式 | 原理 | 適合的特效 |
| --- | --- | --- |
| **Lottie** | **向量動畫 JSON** | **圖示類、扁平風格的動畫** |
| SVGA / PAG | 直播禮物專用的動畫格式 | 直播禮物、可替換文字的貼紙 |
| Alpha MP4（VAP） | 彩色與透明度並排的影片 | 畫面複雜的大型禮物 |

<div v-click class="card hl mt-6">

**本報告選用 Lottie**：素材最容易取得

</div>

<!--NOTES 20-->

---

<div class="kicker">三、手勢特效渲染</div>

# 影片和 Lottie 合成到 Canvas

<div class="grid grid-cols-[0.8fr_1.6fr] gap-5">
<div>
<ol class="steps">
  <li :class="{ on: $clicks === 0 }">取得鏡頭畫面：<code>&lt;video&gt;</code> 不顯示，只當作影像來源</li>
  <li :class="{ on: $clicks === 1 }">讓 Lottie 畫在看不見的畫布上：關閉 <code>autoResize</code>、<code>freezeOnOffscreen</code></li>
  <li :class="{ on: $clicks >= 2 }">每一幀合成到主 Canvas：先畫影片，再疊上特效</li>
</ol>

<div class="flex items-center gap-2 mt-6 text-xs">
  <div class="card" :class="{ hl: $clicks === 0 || $clicks >= 2 }">video</div>
  <div class="card" :class="{ hl: $clicks >= 1 }">lottieCanvas</div>
  <div style="color:#76b900">→</div>
  <div class="card" :class="{ hl: $clicks >= 2 }">主 Canvas</div>
</div>
</div>
<div>

````md magic-move {lines: true}
```js {2}
const stream = await navigator.mediaDevices.getUserMedia({ video: true });
const video = document.createElement('video');   // 不放進 DOM
video.srcObject = stream;
video.muted = true;                               // 瀏覽器只允許靜音影片自動播放
await video.play();
```
```js {1,10,11}
const lottieCanvas = document.createElement('canvas');   // 不放進 DOM
lottieCanvas.width = lottieCanvas.height = 200;
new DotLottie({
  canvas: lottieCanvas,
  src: '/effects/good/1.lottie',
  autoplay: true,
  loop: true,
  renderConfig: {
    autoResize: false,         // 沒有容器可以參考尺寸
    freezeOnOffscreen: false,  // 不在畫面上也要持續渲染
  },
});
```
```js {3,4}
const ctx = canvas.getContext('2d');   // 唯一顯示在畫面上的 Canvas
function render() {
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);  // 底層：影片
  ctx.drawImage(lottieCanvas, x, y, 200, 200);              // 上層：特效
  requestAnimationFrame(render);
}
render();
```
````

</div>
</div>

<!--NOTES 21-->

---

<div class="kicker">三、手勢特效渲染</div>

# 從模型結果到畫出特效位置

<div class="grid grid-cols-[0.55fr_1.9fr] gap-4">
<div>
<ol class="steps">
  <li :class="{ on: $clicks === 0 }">模型判斷出手勢名稱及手部關鍵點位置</li>
  <li :class="{ on: $clicks === 1 }">對應的特效</li>
  <li :class="{ on: $clicks === 2 }">計算特效的大小和位置</li>
  <li :class="{ on: $clicks >= 3 }">畫在畫布上</li>
</ol>

<div v-if="$clicks === 2" class="mt-4">

```js
/**
 * 輸入：landmarks      21 個關鍵點（0～1）
 *       width, height  畫布尺寸（px）
 * 輸出：{ x, y, size }  左上角座標與邊長（px）
 */
function getRect(landmarks, width, height) {
  // 1. 選定錨點：指尖、掌心……
  // 2. 正規化座標 × 畫布尺寸 → 像素座標
  // 3. 依手的大小決定 size，讓特效中心對準錨點
  return { x, y, size };
}
```

</div>
</div>
<div class="code-sm">

````md magic-move {lines: true, maxHeight: '26rem'}
```js {2-4}
let result = null;
worker.onmessage = (e) => {
  result = e.data.result;   // 模型在 Worker 裡推論後回傳
};
function render() {
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  requestAnimationFrame(render);
}
```
```js {1-4,13-17}
const EFFECTS = {
  Pointing_Up: { src: '/effects/loading/1.lottie', getRect: getFingerPointRect },
  Thumb_Up:    { src: '/effects/good/1.lottie',    getRect: getPalmRect },
};
const lottieCanvas = document.createElement('canvas');
lottieCanvas.width = lottieCanvas.height = 200;
let result = null, gesture = null, effect = null, dotLottie = null;
worker.onmessage = (e) => {
  result = e.data.result;
  const newGesture = result?.gestures[0]?.[0]?.categoryName;
  if (newGesture === gesture) return;          // 手勢沒變，不重建
  gesture = newGesture;
  effect = EFFECTS[gesture];                   // 手勢 → 特效
  dotLottie?.destroy();
  dotLottie = effect
    ? new DotLottie({ canvas: lottieCanvas, src: effect.src, autoplay: true, loop: true,
        renderConfig: { autoResize: false, freezeOnOffscreen: false } })
    : null;
};
function render() {
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  requestAnimationFrame(render);
}
```
```js {22-25}
const EFFECTS = {
  Pointing_Up: { src: '/effects/loading/1.lottie', getRect: getFingerPointRect },
  Thumb_Up:    { src: '/effects/good/1.lottie',    getRect: getPalmRect },
};
const lottieCanvas = document.createElement('canvas');
lottieCanvas.width = lottieCanvas.height = 200;
let result = null, gesture = null, effect = null, dotLottie = null;
worker.onmessage = (e) => {
  result = e.data.result;
  const newGesture = result?.gestures[0]?.[0]?.categoryName;
  if (newGesture === gesture) return;
  gesture = newGesture;
  effect = EFFECTS[gesture];
  dotLottie?.destroy();
  dotLottie = effect
    ? new DotLottie({ canvas: lottieCanvas, src: effect.src, autoplay: true, loop: true,
        renderConfig: { autoResize: false, freezeOnOffscreen: false } })
    : null;
};
function render() {
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const hand = result?.landmarks[0];
  if (effect && hand) {
    const { x, y, size } = effect.getRect(hand, canvas.width, canvas.height);
  }
  requestAnimationFrame(render);
}
```
```js {25}
const EFFECTS = {
  Pointing_Up: { src: '/effects/loading/1.lottie', getRect: getFingerPointRect },
  Thumb_Up:    { src: '/effects/good/1.lottie',    getRect: getPalmRect },
};
const lottieCanvas = document.createElement('canvas');
lottieCanvas.width = lottieCanvas.height = 200;
let result = null, gesture = null, effect = null, dotLottie = null;
worker.onmessage = (e) => {
  result = e.data.result;
  const newGesture = result?.gestures[0]?.[0]?.categoryName;
  if (newGesture === gesture) return;
  gesture = newGesture;
  effect = EFFECTS[gesture];
  dotLottie?.destroy();
  dotLottie = effect
    ? new DotLottie({ canvas: lottieCanvas, src: effect.src, autoplay: true, loop: true,
        renderConfig: { autoResize: false, freezeOnOffscreen: false } })
    : null;
};
function render() {
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const hand = result?.landmarks[0];
  if (effect && hand) {
    const { x, y, size } = effect.getRect(hand, canvas.width, canvas.height);
    ctx.drawImage(lottieCanvas, x, y, size, size);         // 疊在影片上
  }
  requestAnimationFrame(render);
}
```
````

</div>
</div>


<!--NOTES 22-->

---

<div class="kicker">四、訓練自己的手勢</div>

# 規則寫不完的手勢

<div class="grid grid-cols-[1fr_1fr] gap-8">
<div>

- 自訂一個**單手指尖愛心**手勢
- 用程式寫判斷每個節點的距離、角度
- <span v-click>手指稍偏移：<span class="warn">✗ 辨識失敗</span></span>
- <span v-click>結論：**角度變化無法用規則窮舉**</span>

</div>
<div>
<img src="/img/heart-angles.jpg" class="w-full rounded" style="max-height:11rem;object-fit:contain" />
</div>
</div>

```js
// 規則版愛心：正面可用，旋轉後失效
const isHeart = (lm) =>
  dist(lm[4], lm[8]) < 0.05 &&        // 拇指尖靠近食指尖
  !isExtended(lm, MIDDLE) &&
  !isExtended(lm, RING) &&
  !isExtended(lm, PINKY);
```

<!--NOTES 23-->

---

<div class="kicker">四、訓練自己的手勢</div>

# 只換最後一段：三種訓練分類器的方式

<div class="route text-sm" style="margin-top:0.2rem">
  <div class="stop end"><b>手部偵測</b>沿用</div><div class="arrow">→</div>
  <div class="stop end"><b>21 個關鍵點</b>沿用</div><div class="arrow">→ 63 個數字 →</div>
  <div class="stop"><b>分類器（替換）</b></div>
</div>

<div v-click>

| | MediaPipe Model Maker | ANN（神經網路） | KNN（K 個最近鄰居） |
| --- | --- | --- | --- |
| 原理 | Google 官方工具重新訓練分類層 | 多層網路從資料學習 | 找最像的 K 筆樣本投票 |
| 優點 | 幾行 Python 完成；輸出 .task 可跨平台 | 泛化能力最好；可在瀏覽器訓練 | 原理一句話；十行 JS；收集完立即生效 |
| 缺點 | 黑盒子；官方已停止維護 | 設計決策需要深度學習基礎 | 只認得見過的樣本；類別多時準確度下降 |

</div>

<div v-click class="card hl text-sm" style="display:inline-block">結論：本次示範選 <strong>KNN</strong></div>

<!--NOTES 24-->

---

<div class="kicker">四、訓練自己的手勢</div>

# KNN：問最像的 K 個鄰居

<div class="grid grid-cols-[1fr_1.1fr] gap-6">
<div class="text-[0.93rem]">

- 找出跟目前手勢**最像的 K 筆樣本**，多數是什麼就判定為什麼
- 「最像」＝ 距離最短
- 每筆樣本：63 個數值 ＋ 手勢名稱
- <span v-click="2">為什麼是 63：21 個關鍵點 × (x, y, z) ＝ 長度 63 的一維陣列；每個手勢是 **63 維空間裡的一個點**，距離算法跟平面一樣</span>

<div v-click="2" class="small muted mt-3"><code>distance = √((x₁−x₂)² + (y₁−y₂)² + …)</code>　2 項 → 63 項</div>

</div>
<div>
<svg viewBox="0 0 400 290" class="w-full">
  <rect x="0" y="0" width="400" height="290" fill="#0a0a0a" rx="8"/>
  <!-- heart samples -->
  <g fill="#76b900">
    <circle cx="90" cy="60" r="7"/><circle cx="120" cy="45" r="7"/><circle cx="140" cy="75" r="7"/>
    <circle cx="105" cy="95" r="7"/><circle cx="160" cy="105" r="7"/><circle cx="75" cy="90" r="7"/>
  </g>
  <!-- ok samples -->
  <g fill="none" stroke="#ddd" stroke-width="2">
    <circle cx="300" cy="200" r="7"/><circle cx="330" cy="230" r="7"/><circle cx="280" cy="240" r="7"/>
    <circle cx="250" cy="180" r="7"/><circle cx="320" cy="170" r="7"/>
  </g>
  <!-- none samples -->
  <g fill="none" stroke="#888" stroke-width="2">
    <polygon points="70,220 78,234 62,234"/><polygon points="100,245 108,259 92,259"/>
    <polygon points="55,255 63,269 47,269"/><polygon points="130,215 138,229 122,229"/>
  </g>
  <!-- neighbours -->
  <g v-click="1">
    <circle cx="180" cy="135" r="68" fill="none" stroke="#76b900" stroke-dasharray="5 5"/>
    <g stroke="#76b900" stroke-width="1.5" opacity="0.8">
      <line x1="180" y1="135" x2="160" y2="105"/><line x1="180" y1="135" x2="140" y2="75"/>
      <line x1="180" y1="135" x2="105" y2="95"/><line x1="180" y1="135" x2="250" y2="180"/>
      <line x1="180" y1="135" x2="130" y2="215"/>
    </g>
    <rect x="262" y="20" width="125" height="72" rx="6" fill="#111" stroke="#76b900"/>
    <text x="274" y="42" fill="#fff" style="font-size:13px">K = 5</text>
    <text x="274" y="62" fill="#76b900" style="font-size:13px">愛心 3 票</text>
    <text x="274" y="80" fill="#aaa" style="font-size:12px">OK 1・其他 1 → 0.6</text>
  </g>
  <text x="170" y="143" fill="#fff" style="font-size:24px">★</text>
  <g style="font-size:11px" fill="#8a8a8a">
    <circle cx="20" cy="276" r="4" fill="#76b900"/><text x="28" y="280">愛心</text>
    <circle cx="70" cy="276" r="4" fill="none" stroke="#ddd"/><text x="78" y="280">OK</text>
    <text x="108" y="280">△ 其他　★ 目前的手</text>
  </g>
</svg>
</div>
</div>

<!--NOTES 25-->

---

<div class="kicker">四、訓練自己的手勢</div>

# 準確度取決於資料

<div class="grid grid-cols-[1.1fr_1fr] gap-6">
<div>

- 手勢圖片 → HandLandmarker → 正規化 → 存成一筆
- 每個手勢約 20 筆；**多樣性比數量重要**
- 類別：`heart`、`ok`、`none`（其他手勢）
- 樣本三原則：轉動手腕涵蓋各角度、每類數量接近、多人錄製

</div>
<div>

```js
// samples.json：每筆是 63 個數字 + 標籤
[
  { x: [0, 0, 0, 0.12, -0.31, 0.02, ...], y: 'heart' },
  { x: [0, 0, 0, 0.45, -0.08, 0.01, ...], y: 'none'  },
]
```

</div>
</div>

<div class="grid grid-cols-3 gap-3 mt-4">
  <Placeholder label="heart 樣本" file="sample-heart.png" h="6.5rem" />
  <Placeholder label="ok 樣本" file="sample-ok.png" h="6.5rem" />
  <Placeholder label="none 樣本" file="sample-none.png" h="6.5rem" />
</div>

<!--NOTES 26-->

---

<div class="kicker">四、訓練自己的手勢</div>

# 兩個函式完成分類器

- 正規化：讓位置、遠近、左右手不影響結果　·　KNN：算距離 → 排序 → 取前 K 筆 → 統計

<div class="code-sm">
<div>

```js {all|2|3|4-5}
function normalizeLandmarks(landmarks) {
  const { x: wx, y: wy, z: wz } = landmarks[0]; // 以手腕（點 0）為原點
  const flat = landmarks.flatMap(({ x, y, z }) => [x - wx, y - wy, z - wz]);
  const max = Math.max(...flat.map(Math.abs)) || 1; // 避免除以 0
  return flat.map((v) => v / max);
}
```

</div>
<div>

```js {all|1,4|5|6|7-9}{at:4}
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
function knn(samples, input, k = 5) {
  const nearest = samples
    .map(s => ({ y: s.y, d: distance(s.x, input) }))   // 算距離
    .sort((a, b) => a.d - b.d)                         // 排序
    .slice(0, k);                                      // 取最相近的 K 筆
  const votes = {};                                    // 投票：{ heart: 4, ok: 1 }
  for (const n of nearest) votes[n.y] = (votes[n.y] ?? 0) + 1;
  const [label, count] = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
  return { label, score: count / k };                  // 得票最多的手勢與信心分數
}
```

</div>
</div>

<!--NOTES 27-->

---

<div class="kicker">四、訓練自己的手勢</div>

# 接回原本的管線

<div class="route text-sm" style="margin-top:0">
  <div class="stop"><b>GestureRecognizer</b>讚、YA…</div><div class="arrow">→ None →</div>
  <div class="stop"><b>KNN 分類器</b></div><div class="arrow">→</div>
  <div class="stop"><b><code>heart</code></b>輸出格式和 GestureRecognizer 一樣</div>
</div>

```js {all|3|4-8|9}
const result = recognizer.recognizeForVideo(video, now);
if (result.landmarks.length) {
  let gesture = result.gestures[0][0].categoryName;          // 第一層：讚、YA
  if (gesture === 'None') {                                   // 第三層：內建認不出來才交給 KNN
    const custom = knn(samples, normalize(
      result.landmarks[0], result.handedness[0][0].categoryName));
    if (custom.label !== 'none' && custom.score >= 0.8) gesture = custom.label;
  }
  stabilizer.push(gesture);                                   // 第四段：連續幀判定
}
```

<div v-click class="grid grid-cols-2 gap-4">
  <Placeholder label="鏡頭畫面：規則版（即時分數）" h="6rem" />
  <Placeholder label="鏡頭畫面：KNN 版（即時分數）" h="6rem" />
</div>

<!--NOTES 28-->

---

<div class="kicker">四、訓練自己的手勢</div>

# 需要更多時

<div class="grid grid-cols-[1.25fr_1fr] gap-6">
<div>

```mermaid {scale: 0.5}
flowchart LR
  A[現成手勢不夠用] --> B{規則寫得出來？}
  B -- 是 --> R[前端規則]
  B -- 否 --> C{手勢少、樣本少？}
  C -- 是 --> K[KNN]
  C -- 否 --> N["ANN（TensorFlow.js）"]
  A -. 需要 App 共用模型檔 .-> M["Model Maker（.task，已停止維護）"]
```

</div>
<div>

- 手勢類別、樣本變多 → **ANN**（TensorFlow.js）
- Web 與 App 共用同一個模型檔 → **Model Maker**（.task，已停止維護）
- 延伸資源：影片、Colab（中文註解版）

<div v-click class="grid grid-cols-2 gap-3 mt-4">
  <Placeholder label="QR：Model Maker 影片" h="6.5rem" />
  <Placeholder label="QR：中文註解版 Colab" h="6.5rem" />
</div>
</div>
</div>

<!--NOTES 29-->

---
layout: center
class: section
---

<div class="kicker">附錄：問答備用</div>

# 影像怎麼傳到觀眾端？

<div class="text-left mt-4">

- **WebRTC**：瀏覽器內建的即時傳輸 API
- 建立連線要解決三件事：找到對方（信令、SDP）、連得到對方（ICE、STUN、TURN）、傳得順暢（瀏覽器自動編碼）
- 觀眾很多時：透過 SFU 或 CDN 發送

</div>

<!--NOTES 備用-->
