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
  <div class="stop"><span class="kicker">02</span><b>前端實作</b><b>手勢特效渲染</b></div>
  <div class="arrow">→</div>
  <div class="stop"><span class="kicker">03</span><b>訓練自己的手勢</b></div>
</div>

<!--
今天要分享的主題是：在瀏覽器裡做即時手勢辨識。情境很簡單，主播在鏡頭前比個讚，直播畫面上就跳出特效。

🖱️聽起來像是機器學習團隊的工作，但今天想說明兩件事。第一，這件事可以完全在瀏覽器裡完成，影像不用送到伺服器。第二，模型是現成的，真正花功夫的是讓它即時、穩定、好看，這些剛好都是前端擅長的事。

🖱️今天分三段。先理解模型怎麼看懂一隻手；接著是前端實作，把模型接上鏡頭、處理效能；然後把特效畫上畫面；最後，現成模型認不出的手勢，要怎麼自己擴充。

我們先從電腦怎麼看一隻手開始。
-->

---

<div class="kicker">視覺辨識入門</div>

# 電腦眼中的手：2,764,800 個數字

- 一張 1280 × 720 的畫面 = 921,600 個像素，每個像素 3 個顏色值(RGB)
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

<!--
電腦看到的影像只是一大堆像素，它不知道哪裡是手。我們要解決的問題是：給它一張影像，它告訴我們手在哪裡、每個指節的位置。這件事不用自己訓練模型，Google 的 MediaPipe 已經提供現成的模型，並包成 npm 套件，`npm install` 就能在瀏覽器使用。MediaPipe 把不同的辨識任務稱為 Task，手部有好幾個 Task，這一段使用的是 `HandLandmarker`，它負責找出手部關鍵點。
-->

---

<div class="kicker">視覺辨識入門</div>

# 模型在做什麼？影像進去，座標出來

<div class="grid grid-cols- gap-8">
<div>

- 影像對電腦來說是一長串數字：每個像素的顏色值
- 神經網路一層一層地把數字乘上權重、加總，傳給下一層
- 輸出什麼，取決於模型被訓練來做什麼
  - 圖片分類：每個類別的機率，例如 `貓 0.92、狗 0.08`
  - `HandLandmarker`：手上 **21 個關鍵點**，每點 x、y、z，共 **63 個數字**

</div>
</div>
<div>
<img v-click src="/img/model-overview.svg" class="rounded w-180 mx-auto mt-4" style="max-height:19rem;object-fit:contain;filter:invert(0.92) hue-rotate(180deg)" />
</div>

<!--
模型到底在做什麼？電腦看到的影像，其實是一長串數字，每個像素的顏色都用 0 到 255 表示。這串數字送進神經網路，可以想模型是一個函式，輸入一張影像，這個函式裡有數百萬個神經網路節點，每個節點都有一個訓練好的常數，也就是權重。每一層的節點把上一層的數字乘上權重、加總後，再傳給下一層。

最後一層輸出什麼，要看這個模型被訓練來做什麼。像圖片分類模型，輸出的是每個類別的機率，例如「貓 0.92、狗 0.08」。我們要用的 `HandLandmarker` 被訓練來找手部的關鍵點。對前端來說，可以把模型當成一個固定簽章的函式：輸入格式和輸出格式都是事先定好的。整個過程沒有「看懂」這個步驟，只有大量的乘法與加法。
-->

---

<div class="kicker">視覺辨識入門</div>

# `HandLandmarker` 的兩階段辨識

<div class="grid grid-cols-2 gap-8">
<div>

1. **找手掌**：整張畫面掃一遍，框出手在哪裡
2. **看細節**：只看框裡的區域，標出 21 個關節
3. **省力的設計**：下一幀直接沿用這一幀的位置，找不到手時才重新從第 1 步開始

</div>
<div class="mt-2">

> 為什麼找手掌，不找整隻手？手指會彎曲、會交疊；手掌的形狀幾乎不變。

[Hand Landmarker 官方文件](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker)

</div>
</div>
<div>
<img v-click  src="/img/hand_landmarker_pipline.png" class="w-full rounded mt-4" style="max-height:17rem;object-fit:contain" />
</div>

<!--
`HandLandmarker` 內部分成兩個模型。第一個負責找手掌，為什麼是手掌而不是整隻手？因為手掌形狀穩定，手指卻會彎曲、交疊，形狀變化太多。第一個模型只回答「手在哪裡」，輸出一個框。第二個模型只看框裡的區域，找出 21 個關節的位置。

還有一個省力的設計：影片的前後幀差異很小，所以下一幀不用重新找手掌，直接用這一幀的 21 個點推算出框，交給第二個模型。只有手移出畫面或追丟時，才回到第一步。
-->

---

<div class="kicker">視覺辨識入門</div>

# 偵測結果長什麼樣子

<div class="grid grid-cols-[2fr_1fr] gap-6">
<div class="text-sm">

- `landmarks`：第一層是手，第二層是 21 個關節點；x、y 是畫面中的正規化座標，z 是以手腕為原點的相對深度
- `worldLandmarks`：結構同上，單位是真實世界的公尺，數值是節點和手掌中心的距離
- `handedness`：第一層是左／右手判斷，第二層是該隻手的其他可能

```js
const result = handLandmarker.detect(image);
```

<div v-click>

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
<div>

<div v-click>
<img src="/img/landmarks.png" class="rounded mx-auto mt-6" style="height:17rem;object-fit:contain" />
</div>

</div>
</div>

<!--
先看結果。我們用 handLandmarker 這個實例 呼叫 `detect`，至於這個 handLandmarker 是怎麼建立的，等下再說明。🖱️傳入一張影像，回傳的物件有三個欄位，每個欄位都是陣列，一個元素代表一隻手，畫面上有兩隻手就有兩組。`landmarks` 是最常用的，裡面是 21 個點🖱️ ，順序有固定編號：0 是手腕，每根手指 4 個點，從指根往指尖編號，所以指尖剛好都是 4 的倍數。例如 `landmarks[0][8]` 就是第一隻手的食指指尖。`worldLandmarks` 結構相同，但是以手的中心為原點、單位公尺的真實距離，數值也是小數，但它不是比例，只是因為手本身只有十幾公分。。`handedness` 告訴你這是左手還是右手，以及模型有多大把握。沒有偵測到手時，三個欄位都是空陣列。

(demo 圖片偵測)
-->

---

<div class="kicker">視覺辨識入門</div>

# `landmarks` 的正規化座標

<div class="grid grid-cols-[1.5fr_1fr] gap-8">
<div class="text-sm">

```js
{
  landmarks: [            // 每隻手一組
    [ { x: 0.5, y: 0.25, z: 0 },       // 0 手腕 
      ...                               
    ]
  ],
}
```

- `landmarks` 的 x、y 是相對影像寬高的**比例**，原點在左上角
- 手部分超出畫面時，數值可能小於 0 或大於 1
- z：以手腕為原點的相對深度，所以手腕的 z 是 0；越小越靠近鏡頭
- 同一個點在 `worldLandmarks[0][0]` 則是以手的中心為原點，單位公尺

</div>
<div>
<svg viewBox="0 0 400 250" class="w-full">
  <rect x="20" y="20" width="360" height="202" fill="#0d0d0d" stroke="#76b900" stroke-width="2"/>
  <text x="24" y="14" fill="#8a8a8a" style="font-size:12px">(0, 0)</text>
  <text x="330" y="240" fill="#8a8a8a" style="font-size:12px">(1, 1)</text>
  <line x1="200" y1="20" x2="200" y2="70" stroke="#76b900" stroke-dasharray="4 4"/>
  <line x1="20" y1="70" x2="200" y2="70" stroke="#76b900" stroke-dasharray="4 4"/>
  <circle cx="200" cy="70" r="7" fill="#76b900"/>
  <text x="212" y="66" fill="#fff" style="font-size:14px">[0] 手腕 (0.5, 0.25)</text>
  <text x="212" y="86" fill="#76b900" style="font-size:14px">→ (640px, 180px)</text>
  <text x="150" y="150" fill="#555" style="font-size:13px">1280 × 720</text>
</svg>
</div>
</div>

<!--
`landmarks` 這個欄位的數值我說明一下，這裡的數值是正規化座標。拿手腕 `landmarks[0][0]` 當例子，模型給的 x、y 不是像素，而是比例。把它想成 CSS 的百分比：x 是 0.5，就是影像寬度的 50%，也就是水平正中間；y 是 0.25，就是從上往下四分之一的位置。要畫到畫面上，乘以影像的寬高就能換成像素。為什麼要用比例？因為模型不管你的影像是 720p 還是 1080p，輸出都一樣，換算交給前端處理。

z 是相對手腕的深度，數值越小越靠近鏡頭，精度比 x、y 低，報告中不會用到。
-->

---

<div class="kicker">視覺辨識入門</div>

# 建立 handLandmarker 實例

<div class="grid grid-cols-[1.25fr_1fr] gap-6">
<div>

````md magic-move {lines: false}
```js
import { FilesetResolver } from "@mediapipe/tasks-vision";

const vision = await FilesetResolver.forVisionTasks(".../wasm");
```
```js
import { FilesetResolver } from "@mediapipe/tasks-vision";

const vision = await FilesetResolver.forVisionTasks(".../wasm"); // CDN or node_modules/@mediapipe/tasks/vision/wasm
```
```js
import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";

const vision = await FilesetResolver.forVisionTasks(".../wasm");

const handLandmarker = await HandLandmarker.createFromOptions(vision, {
  baseOptions: { modelAssetPath: ".../hand_landmarker.task" },
  runningMode: "VIDEO",
  numHands: 2,
});
```

````

<div v-click="2" class="mt-3">
<img src="/img/vision-object.png" class="w-full rounded" style="max-height:7rem;object-fit:contain" />

</div>

</div>
<div v-click="3">

| 參數 | 意義 |
| --- | --- |
| `vision` | .js、.wasm 執行引擎的路徑清單 |
| `modelAssetPath` | 模型檔路徑 |
| `.task` | 模型壓縮檔，包含模型 meta、兩階段的模型權重 |

</div>
</div>

<!--
剛剛我們提到用handLandmarker實例的detect方法便是圖片中的手，那`handLandmarker` 怎麼來的，總共兩步。

第一步 使用 mediapipe 的  `FilesetResolver.forVisionTasks` 傳入一個資料夾網址，回傳的 `vision` 只是一份物件清單，記錄執行引擎的兩個檔案在哪裡，一個 JS 載入檔、一個 wasm 檔。這一步還沒有下載任何東西。🖱️這邊的wasm資料夾路徑，可以用CDN，或是安裝mediapipe套件的時候，node_modules會有mediapipe/wasm 的路徑，那因為瀏覽器拿不到 node_modules 裡的檔案，所以要放進 public/
(展示code)🖱️

第二步 使用 mediapipe 的 `HandLandmarker.createFromOptions` 🖱️：依 `vision` 載入引擎，依 `modelAssetPath` 載入模型，再依 `runningMode`、`numHands` 這些選項建立處理流程，最後回傳可以呼叫偵測方法（`detect` 或 detectForVideo）的 HandLandmarker 實例。所以兩個參數的分工是：一個告訴它引擎在哪，一個告訴它模型在哪。

`hand_landmarker.task`檔案也是從Google Mediapipe 官方文件下載的，.task 只是其中一種模型檔的格式，是google開發的模型檔類型，可以想像是一種壓縮檔，裡面包含模型 metadata、兩階段的模型權重。


-->

---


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
<img src="/img/wasm.jpg" class="w-full rounded" style="max-height:17rem;object-fit:contain" />
</div>
</div>

<!--
前面一直提到 wasm，這一頁說明它是什麼，以及 MediaPipe 為什麼要用它。WebAssembly 是一種二進位指令格式，C++、Rust 這類語言寫的程式編譯成 wasm 後，就能在瀏覽器裡執行，速度接近原生程式。

MediaPipe 的核心是 C++，Android、iOS、Python 都共用這套程式。編譯成 wasm，瀏覽器也能執行同一套程式，不用另外用 JS 重寫。而且每一幀都要處理幾百萬個像素、執行兩個模型，這種大量數值運算正是 wasm 擅長的工作。

在這個專案裡，wasm 負責所有重的工作：讀取 `.task` 模型檔、把影像轉成數字、執行兩個模型與追蹤，最後整理成 21 個座標。`.js` 檔則負責接線：wasm 不能自己啟動，也不能直接用 DOM 或 WebGL，所以由 `.js` 下載並初始化它。我們呼叫 `detect()` 時，JS 把影像交給 wasm，再把結果組成我們看到的 `result` 物件。

**講者備註（問答用）**

- 為什麼比 JS 快：JS 是文字，瀏覽器要解析，執行時還要推測型別；wasm 是編譯好的低階指令，型別在編譯時就確定。
- `FilesetResolver` 會依瀏覽器是否支援 SIMD（一個指令同時計算多個數值），選擇對應版本的 wasm 檔。
-->

---


<div class="kicker">前端實作</div>

# 從一張圖片，到即時影像上的特效

- 起點：一張圖片 → 一次推論 → 21 個座標
- 目標：鏡頭每秒 30 張畫面 → 即時判斷手勢 → 畫出特效

<div class="route">
  <div class="stop end"><b>一張圖片</b>21 個座標</div>
  <div class="arrow">→</div>
  <div v-click class="stop"><span class="kicker">1</span><b>推論迴圈</b>影片模式、只在新影格推論</div>
  <div v-click class="stop"><span class="kicker">2</span><b>手勢分類</b>Gesture Recognizer 補上最後一段</div>
  <div v-click class="stop"><span class="kicker">3</span><b>效能</b>時間預算、Web Worker、CPU 與 GPU</div>
  <div v-click class="stop"><span class="kicker">4</span><b>畫上畫面</b>座標轉換與特效渲染</div>
  <div class="arrow">→</div>
  <div class="stop"><b>即時特效</b></div>
</div>

<!--
上一段，我們給模型一張圖片，拿到了 21 個座標。但直播不是一張圖片，而是鏡頭每秒 30 張的畫面，而且主播一比手勢，特效就要馬上出現。

從一張圖片走到這裡，中間有四項工程，剛好都是前端的工作。🖱️第一，把推論迴圈寫對，不要重複推論同一張影格。🖱️第二，換成 Gesture Recognizer，除了座標還能拿到手勢名稱，前端才有觸發特效的依據。🖱️第三，處理效能：推論太慢時移到 Web Worker，再看 CPU 和 GPU 差多少。🖱️第四，把座標換算到畫面上，畫出特效。

這一段一次只加入一個新概念，每一步都先讓大家看到問題，再介紹解法。
-->

---

<div class="kicker">前端實作</div>

# 圖片模式與影片模式


| | IMAGE | VIDEO |
| --- | --- | --- |
| 呼叫方式 | `detect(image)` | `detectForVideo(video, 時間戳)` |
| 每次呼叫 | 都從手掌偵測開始 | 沿用上一幀，手掌追丟才重新偵測 |
| 狀態 | 沒有，每張圖互不相關 | 保留上一幀的結果 |

<div class="mt-4 text-sm muted">模式在建立實例時決定： <code>runningMode: "VIDEO"</code></div>

<div class="mt-4">
<div v-click="1" /><div v-click="2" /><div v-click="3" /><div v-click="4" /><div v-click="5" />
<VideoTracking :step="$clicks" class="ml-10" />
</div>


<!--
剛才的demo用的是圖片模式，方便說明。實際處理鏡頭畫面時要用影片模式，差別在於有沒有記住上一幀。圖片模式每次都從頭找手掌；影片模式會沿用上一幀的結果，所以比較省算力。影片模式要多傳一個時間戳，而且必須一直遞增，模型靠它判斷幀的先後順序。模式在建立實例時就決定， runningMode: "VIDEO" 就是在設定這個。

那影片模式到底怎麼「沿用上一幀」？我們用下面這個小動畫看兩種情況。現在畫面上是前一幀：模型已經找到手掌，綠色框就是上一幀偵測到的位置。

🖱️情況一，手掌移動了。下一幀手跑到右邊，但上一幀的框還留在左邊，框裡已經沒有手，等於追丟了。🖱️這時候模型才會重新跑一次第一階段的手掌偵測（palm detection），在新位置把手掌框出來，接著再跑關節模型。

🖱️情況二，換一個情況，一樣先從前一幀開始，框住手掌。🖱️這次手掌沒有移動，只是手指彎起來握拳。手掌還在原本的框裡，所以框可以直接沿用，不必重新找手掌。🖱️模型只要在這個框裡跑第二階段的關節模型（Hand Landmarks Model），更新 21 個關節的位置就好。

所以影片模式省下來的，就是第一階段的手掌偵測：只要手沒有離開上一幀的框，每一幀就只需要跑關節模型；手移出框、追丟了，才重新偵測。
-->

---

<div class="kicker">前端實作</div>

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

<!--
我們先看Vedio模式先看最基本的寫法：每次 `requestAnimationFrame` 觸發，就呼叫一次 `detectForVideo`。時間戳先用 `performance.now()`，它回傳頁面載入後經過的毫秒數，只會一直增加。

但這個迴圈有個問題。`requestAnimationFrame` 跟著螢幕更新，每秒大約 60 次，鏡頭每秒只有 30 張新畫面。多出來的 30 次都在推論同一張畫面，結果完全一樣，是浪費的。🖱️所以我們加一個 `if` 判斷：影片時間沒有變，就不推論。

（步驟 c，`if` 淡出）這個判斷其實是在補 `requestAnimationFrame` 的不足。瀏覽器有一個 API 專門處理這件事，叫做 `requestVideoFrameCallback`。它只在有新影格時才執行，🖱️所以剛才那段 `if` 可以整段移除。它還會傳入這張影格的時間 `now`，可以直接當時間戳使用。
-->

---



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

<!--
到這裡，我們已經能取得 21 個座標，但結果裡沒有任何一個欄位告訴你「這是比讚」。判斷手勢是三段式管線的第三階段，目前有三種做法。

第一種是前端自己寫規則，用關鍵點之間的相對距離與角度判斷，例如拇指和食指指尖的距離很近，就判定為 OK。但是這種方法很麻煩，每一種手勢都要寫每個指節的角度、距離判斷式，而且每個人比同一個手勢的方式可能有些微差異，你寫的判斷式要不斷測試確保涵蓋每個人比出的範圍。

第二種是使用 MediaPipe 的另一個 Task：`GestureRecognizer`，它內建幾種常見手勢，載入後就能使用。

第三種是自訂訓練：收集自己的手勢資料，用 MediaPipe Model Maker 或自己建立的小型分類器訓練，前兩階段沿用現成模型，只訓練最後的分類。

三種方案各有適用的情況。待會我們會先介紹 MediaPipe GestureRecognizer ，最後也會介紹我是如何自訂訓練。
-->

---

<div class="kicker">前端實作</div>

# Gesture Recognizer 補上管線的最後一段

<div class="grid grid-cols-[1.45fr_1fr] gap-6">
<div class="code-sm">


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

```js
{
  gestures: [
    [{ index: 1, score: 0.7689, categoryName: "Thumb_Up" }]
  ],
  landmarks: [...],
  worldLandmarks: [...],
  handedness: [...],
}
```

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

<!--
我們先用Gesture Recognizer 作為分類的這一段。

程式只要改一行，handLandmarker 實例換成 gestureRecognizer 實例，把 `detectForVideo` 換成 `recognizeForVideo`，迴圈的其他部分都不用改。回傳的結果多了 `gestures`，每隻手一組，裡面有手勢名稱 `categoryName` 和分數 `score`。原本的 `landmarks` 也還在。

🖱️這是內建的手勢清單。比讚和比 YA，就是這裡的 `Thumb_Up` 和 `Victory`。比任何其他非內建的手勢時，結果是 `None`。

（Demo）

大家看，我比讚，分數很高。但如果我比 OK，或是像平常說話時那樣動手，模型還是會給一個None結果，代表這個手勢模型分辨不出來。比愛心也是None，所以如果要做直播間常見的愛心手勢，gestureRecognizer就不太適合，最後我們會用另一個方式實作出來。
-->

---

<div class="kicker">前端實作</div>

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

<!--
到這裡，手勢辨識已經可以動了。接下來是開頭提到的第三項工程：效能。

剛才的 `recognizeForVideo` 是同步呼叫，要等推論做完才會回傳；而它和我們畫特效的程式，跑在同一個迴圈裡。所以要問的是：推論最多能花多少時間，畫面才不會卡？要回答這個問題，得先知道每張畫面有多少時間可以用。

在瀏覽器裡，執行 JavaScript 和更新畫面用的是同一條執行緒。JavaScript 在執行的時候，畫面不會更新。螢幕每秒更新 60 次，每 16.7 毫秒就要交出一張新畫面。

這 16.7 毫秒不是全部給我們的。我們的 JavaScript 跑完之後，瀏覽器還要自己把這一幀畫到螢幕上：計算樣式、排版、畫出像素、再合成，大約要 6 毫秒。所以 Google 的效能指南建議，JavaScript 每一幀控制在 10 毫秒以內。

那我們的 JavaScript 每一幀做什麼？就是兩件事：推論，和畫特效，也就是在 Canvas 上呼叫 `drawImage`，把影片和動畫畫上去。注意，這裡的「畫特效」是我們寫的程式；剛才那 6 毫秒，是我們的程式跑完之後，瀏覽器把整個頁面畫到螢幕上的工作。兩個不是同一件事。

所以判斷只有一個算式：🖱️推論加上畫特效，有沒有在 10 毫秒以內。假設畫特效要 4 毫秒。推論 5 毫秒，加起來 9 毫秒，在預算內，程式留在主執行緒就好。推論 12 毫秒，加起來 16 毫秒，雖然比 16.7 少，但已經超過 10 毫秒，瀏覽器來不及把畫面畫出來，就會掉幀。如果推論要 30 毫秒，就遠遠超出預算。

這個數字會隨裝置改變，所以要先在你要支援的最低階裝置上量測。量測時要看比較慢的那幾次，不看平均值，因為卡頓是由變慢的那幾張畫面造成的。先預告一下，待會的實測裡，我的筆電推論一次要 16 到 25 毫秒，已經超過 10 毫秒，所以超出預算不是假設的情況。那超出預算時，該怎麼辦？
-->

---

<div class="kicker">前端實作</div>

# 超出預算時，把推論移到 Web Worker

<img src="/img/worker_timeline.svg" class="w-full mt-1 rounded" style="max-height:21rem;object-fit:contain;filter:invert(0.92) hue-rotate(180deg)" />

<div class="grid grid-cols-3 gap-3 text-sm mt-2">
  <div v-click class="card">不使用 Worker：5 張畫面只更新 <span class="warn">1</span> 張</div>
  <div v-click class="card hl">使用 Worker：5 張畫面<strong>全部更新</strong></div>
  <div v-click class="card">推論沒有變快，但不再佔用畫面更新的時間</div>
</div>

<!--
我們拿剛才表格的最後一列來看：推論要 30 毫秒，而且留在主執行緒上。推論期間畫面沒辦法更新，推論完還要畫特效、再讓瀏覽器繪製，一輪下來大約 40 毫秒。而且做完之後，要等下一張影格才能開始下一次推論。🖱️所以這 5 個時間點，只有 1 次畫出了新畫面，剩下 4 次，使用者看到的都是舊的。因為影片和特效都是畫在同一張 Canvas 上，所以不只特效，連影片也會跟著一頓一頓的。

Web Worker 讓我們可以開第二條執行緒，我們把推論移到這條執行緒上執行。現在主執行緒主要只剩畫特效，畫特效 4 毫秒加上瀏覽器繪製 6 毫秒，大約 10 毫秒，剛好在預算內，🖱️5 個時間點全部都能更新。推論每完成一次，就把結果送回主執行緒，主執行緒下一次畫特效時使用最新的結果。

這裡有兩件事要特別說明。🖱️第一，推論沒有變快，改變的是推論不再佔用畫面更新的時間。第二，特效用的永遠是最近一次的推論結果，所以手移動很快的時候，特效會稍微慢一點跟上。
-->

---

<div class="kicker">前端實作</div>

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

<!--
這一頁追蹤一張影格走過的路。左邊是主執行緒，右邊是 Worker。

🖱️有新影格時，先檢查 Worker 是不是還在忙。在忙就跳過這張。

🖱️不忙的話，對影片拍一張快照，連同時間戳送給 Worker。第二個參數代表把這張快照直接交給 Worker，不複製一份。送出之後，主執行緒就不能再使用這張快照，但影片本身照常播放。

🖱️ Worker 收到快照和時間戳，🖱️執行推論。用完的快照馬上釋放，避免佔用記憶體。🖱️推論結果連同時間戳送回主執行緒。

🖱️主執行緒收到後，把忙碌狀態取消，存下最新結果，下一張影格就可以送出了。

🖱️另外一個迴圈負責畫特效，它每次都讀取最新的結果。這兩個迴圈各自運作：一個跟著影片的影格，一個跟著螢幕的更新，也就是剛才用Web Worker的時間序圖。

Worker 解決的是推論佔用畫面時間的問題。但推論本身能多快，取決於在 CPU 還是 GPU 上執行。下一頁來看實際的數據。
-->

---

<div class="kicker">前端實作</div>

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

<!--
(Demo)
這是同一段影片，在我的 MacBook Pro M1 上分別用 CPU 和 GPU 推論的實測。影片裡可以注意兩個時間點，推論時間會突然變高。你會注意到我的手在移動的時候，推論會花比較久，原因是我們前面提到的，模型需要重新找到手的位置，再去辨識手部節點。如果我的手位置不動，只換手勢，那一段的推論時間都比較短。第一幀會花噷多時間是因為，模型第一次進行推論需要「暖機」，所以會需要準備時間，這期間的幀都是被跳過的。

CPU 的中位數是 24.5 毫秒，GPU 是 15.9 毫秒，GPU 比較快；比較慢的那一端，也就是 PR95，分別是 25.6 和 20.3 毫秒。

所以判斷會不會卡頓，要看慢的那一端。

這是在一台筆電上的結果。同一個模型換到其他裝置，推論時間會不同，所以要在你要支援的裝置上量測。
-->

---

<div class="kicker">手勢特效渲染</div>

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

<!--
前面我們已經在每一幀拿到手部座標和手勢名稱。最後一站是把特效畫出來，而且不只主播自己看得到，觀眾的畫面上也要有。

所以先要決定：特效在哪裡畫？一種是在主播端就畫進畫面，觀眾收到的就是有特效的影片。另一種是影像照常推流，只另外傳手勢事件，由觀眾端各自補上特效。

🖱️觀眾端補的特效不會被影像壓縮，比較清晰，觀眾也能自己關掉或互動。但影像和事件走不同的路，影像通常慢幾秒到，沒有對齊時間，特效就會出現在手還沒到的位置；而且每個觀眾端平台都要實作一次。主播端合成剛好相反：特效會跟著影像一起壓縮，細節可能模糊一點，但特效和畫面天生同步，現有的推流和播放器都不用改。所以這次我們選在主播端處理。

🖱️在主播端處理的做法是：影片和特效每一幀都畫到同一張 Canvas 上。

為什麼一定要同一張？因為直播送出去的是「一張畫布」，來源是 `canvas.captureStream()`，它只擷取那張 Canvas 的像素。如果用 CSS 把特效疊在影片上方，本機看起來沒問題，但疊在上方的 DOM 元素不會進入串流，觀眾看到的就是沒有特效的畫面。畫在同一張 Canvas，主播看到什麼，觀眾就收到什麼。
-->

---

<div class="kicker">手勢特效渲染</div>

# 特效可以是什麼格式？

| 格式 | 原理 | 適合的特效 |
| --- | --- | --- |
| Lottie | 向量動畫 JSON | 圖示類、扁平風格的動畫 |
| SVGA / PAG | 直播禮物專用的動畫格式 | 直播禮物、可替換文字的貼紙 |
| Alpha MP4（VAP） | 彩色與透明度並排的影片 | 畫面複雜的大型禮物 |

<div v-click class="card hl mt-6">

**本報告選用 Lottie**：素材最容易取得

</div>

<!--
很多人以為直播的大型禮物是用向量動畫做的，實際上有不少是影片。做法是把透明度存成灰階畫面，和彩色畫面並排在同一支 MP4 裡，播放時用 WebGL 合成，騰訊開源的 VAP 就是這個方案。

🖱️這次我們選 Lottie，技術上的理由反而是次要的，主要是素材好取得。LottieFiles 上有大量免費動畫，七種手勢都找得到對應的素材；SVGA、PAG、Alpha MP4 的公開素材很少，多半要用 After Effects 自己製作。而且不論選哪一種，接下來要講的合成方式都一樣：播放器把動畫畫在一張畫布上，我們再把它畫到主 Canvas。
-->

---

<div class="kicker">手勢特效渲染</div>

# 影片和 Lottie 合成到 Canvas

<div class="grid grid-cols-[0.8fr_1.6fr] gap-5">
<div>
<ol class="steps">
  <li :class="{ on: $clicks === 0 }">取得鏡頭畫面：<code>&lt;video&gt;</code> 不顯示，只當作影像來源</li>
  <li :class="{ on: $clicks <= 3 && $clicks >= 1}">讓 Lottie 畫在看不見的畫布上：關閉 <code>autoResize</code>、<code>freezeOnOffscreen</code></li>
  <li :class="{ on: $clicks >= 4 }">每一幀合成到主 Canvas：先畫影片，再疊上特效</li>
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
```js
const stream = await navigator.mediaDevices.getUserMedia({ video: true });
const video = document.createElement('video');   // 不放進 DOM
video.srcObject = stream;
video.muted = true;                               // 瀏覽器只允許靜音影片自動播放
await video.play();
```
```js {1,2}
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
```js {3,4,5}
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
```js {8,9,10,11}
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

<!--
把特效和影片合成到同一張 Canvas，只需要三個步驟。

第一步取得鏡頭畫面。`getUserMedia` 取得串流後交給 `<video>` 播放，但這個 `<video>` 不放進畫面，它只負責持續解碼出最新的影像。設定 `muted` 是因為瀏覽器只允許靜音的影片自動播放。

🖱️第二步準備特效。同樣建立一張不放進 DOM 的 canvas，🖱️讓 dotLottie 把動畫畫在這裡。因為這張畫布不在 DOM 裡，有兩個預設值要關掉：🖱️`autoResize` 會依容器調整尺寸，可是它沒有容器；`freezeOnOffscreen` 會在畫布不在畫面上時暫停，而它永遠不在畫面上。沒有關掉的話，畫面上完全看不到動畫，也沒有任何錯誤訊息。

🖱️第三步把兩個來源合在一起。`drawImage` 接受 `<video>` 和另一張 canvas 作為來源，每一幀先畫影片、再畫特效，後畫的會蓋在上層。目前特效的 x、y 還是固定值，下一頁要讓它跟著手移動。
-->

---

<div class="kicker">手勢特效渲染</div>

# 從模型結果到畫出特效位置

<div class="grid grid-cols-[0.55fr_1.9fr] gap-4">
<div>
<ol class="steps">
  <li :class="{ on: $clicks === 0 }">模型判斷出手勢名稱及手部關鍵點位置</li>
  <li :class="{ on: $clicks >= 1 && $clicks <= 3 }">對應的特效</li>
  <li :class="{ on: $clicks >= 4 && $clicks <= 5 }">計算特效的大小和位置</li>
  <li :class="{ on: $clicks >= 6 }">畫在畫布上</li>
</ol>

<div v-if="$clicks >= 4 && $clicks <= 5" class="mt-4">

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
```js {1-4}
const EFFECTS = {   // 手勢名稱 → 特效
  Pointing_Up: { src: '/effects/loading/1.lottie' },
  Thumb_Up:    { src: '/effects/good/1.lottie' },
};
let result = null;
worker.onmessage = (e) => {
  result = e.data.result;
};
function render() {
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  requestAnimationFrame(render);
}
```
```js {8-10}
const EFFECTS = {   // 手勢名稱 → 特效
  Pointing_Up: { src: '/effects/loading/1.lottie' },
  Thumb_Up:    { src: '/effects/good/1.lottie' },
};
let result = null, gesture = null;
worker.onmessage = (e) => {
  result = e.data.result;
  const name = result?.gestures[0]?.[0]?.categoryName;
  if (name === gesture) return;   // 手勢沒變，不重建
  gesture = name;
};
function render() {
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  requestAnimationFrame(render);
}
```
```js {11-13}
const EFFECTS = {   // 手勢名稱 → 特效
  Pointing_Up: { src: '/effects/loading/1.lottie' },
  Thumb_Up:    { src: '/effects/good/1.lottie' },
};
let result = null, gesture = null, effect = null, dotLottie = null;
worker.onmessage = (e) => {
  result = e.data.result;
  const name = result?.gestures[0]?.[0]?.categoryName;
  if (name === gesture) return;   // 手勢沒變，不重建
  gesture = name;
  effect = EFFECTS[gesture];
  dotLottie?.destroy();                            // 換掉舊動畫
  dotLottie = effect && createLottie(effect.src);  // 即上一頁的 new DotLottie(...)
};
function render() {
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  requestAnimationFrame(render);
}
```
```js {2,3}
const EFFECTS = {   // 手勢名稱 → 特效
  Pointing_Up: { src: '/effects/loading/1.lottie', getRect: getFingerPointRect },
  Thumb_Up:    { src: '/effects/good/1.lottie',    getRect: getPalmRect },
};
let result = null, gesture = null, effect = null, dotLottie = null;
worker.onmessage = (e) => {
  result = e.data.result;
  const name = result?.gestures[0]?.[0]?.categoryName;
  if (name === gesture) return;   // 手勢沒變，不重建
  gesture = name;
  effect = EFFECTS[gesture];
  dotLottie?.destroy();                            // 換掉舊動畫
  dotLottie = effect && createLottie(effect.src);  // 即上一頁的 new DotLottie(...)
};
function render() {
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  requestAnimationFrame(render);
}
```
```js {17-20}
const EFFECTS = {   // 手勢名稱 → 特效
  Pointing_Up: { src: '/effects/loading/1.lottie', getRect: getFingerPointRect },
  Thumb_Up:    { src: '/effects/good/1.lottie',    getRect: getPalmRect },
};
let result = null, gesture = null, effect = null, dotLottie = null;
worker.onmessage = (e) => {
  result = e.data.result;
  const name = result?.gestures[0]?.[0]?.categoryName;
  if (name === gesture) return;   // 手勢沒變，不重建
  gesture = name;
  effect = EFFECTS[gesture];
  dotLottie?.destroy();                            // 換掉舊動畫
  dotLottie = effect && createLottie(effect.src);  // 即上一頁的 new DotLottie(...)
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
```js {19,20}
const EFFECTS = {   // 手勢名稱 → 特效
  Pointing_Up: { src: '/effects/loading/1.lottie', getRect: getFingerPointRect },
  Thumb_Up:    { src: '/effects/good/1.lottie',    getRect: getPalmRect },
};
let result = null, gesture = null, effect = null, dotLottie = null;
worker.onmessage = (e) => {
  result = e.data.result;
  const name = result?.gestures[0]?.[0]?.categoryName;
  if (name === gesture) return;   // 手勢沒變，不重建
  gesture = name;
  effect = EFFECTS[gesture];
  dotLottie?.destroy();                            // 換掉舊動畫
  dotLottie = effect && createLottie(effect.src);  // 即上一頁的 new DotLottie(...)
};
function render() {
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const hand = result?.landmarks[0];
  if (effect && hand) {
    const { x, y, size } = effect.getRect(hand, canvas.width, canvas.height);
    ctx.drawImage(lottieCanvas, x, y, size, size);   // 疊在影片上
  }
  requestAnimationFrame(render);
}
```
````

</div>
</div>


<!--
上一頁特效固定在畫面中央，這一頁要讓手勢決定特效，一共四個步驟。

第一步是取得模型的判斷結果。前面講過推論在 Web Worker 裡執行，結果透過 `onmessage` 回傳，我們把最新一筆存在 `result`。繪圖迴圈每一幀讀取這筆結果，取出手勢名稱和 21 個關鍵點。推論和繪圖各自用自己的頻率執行，這就是前面提到的「推論頻率與畫面更新頻率分離」。 

🖱️第二步是對應特效。先準備一張對照表：手勢名稱對到一個動畫檔。新增手勢只要在表裡加一行。

🖱️手勢的判斷放在 `onmessage` 裡。每次新的推論結果進來，取出手勢名稱；如果和上一次一樣就直接結束，不用每一幀重做。

🖱️手勢變了，才查表、銷毀舊的 DotLottie、建立新的。`createLottie` 就是上一頁那段 `new DotLottie`，設定一模一樣，這裡收成一行。沒有對應特效的手勢就不建立，所以畫面上永遠只需要一張 Lottie 畫布。

🖱️第三步是計算大小和位置。不同手勢的差別在於錨點：比讚以掌心為準，比食指以食指尖為準，所以對照表裡每個特效再配一個定位函式。`getRect` 我們只看輸入和輸出：輸入關鍵點和畫布尺寸，輸出一個方框。

🖱️在繪圖迴圈裡，有偵測到手的時候，就呼叫這個函式算出方框。

🖱️第四步就是上一頁那行 `drawImage`，只是位置和大小改用 `getRect` 的回傳值。到這裡，特效就會跟著手移動。
(Demo)
-->

---

<div class="kicker">訓練自己的手勢</div>

# 規則寫不完的手勢

<div class="grid grid-cols-[1fr_1fr] gap-8">
<div>

- 自訂一個**單手指尖愛心**手勢
- 用程式寫判斷每個節點的距離、角度
- <span v-click>手指稍偏移：<span class="warn">✗ 辨識失敗</span></span>
- <span v-click>結論：**角度變化無法用規則窮舉**</span>

</div>
<div>
<img src="/img/heart-angles.jpg" class="w-full rounded" style="max-height:15rem;object-fit:contain" />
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

<!--
剛剛看過內建手勢清單，單手指尖愛心不在上面，所以比愛心時，畫面不會有反應。現在來解決這個問題。

照第三段的做法，我先寫了規則：拇指尖跟食指尖靠近，其他三根手指彎曲。正面比的時候可以辨識。

但只要把手轉一個角度，或改成側拍，🖱️指尖距離和手指彎曲的判斷就失效了。🖱️每多一個角度就要多寫一組規則，這條路寫不完。所以換個做法：不寫規則，讓程式從資料學。
-->

---

<div class="kicker">訓練自己的手勢</div>

# 只換最後一段：三種訓練分類器的方式

<div class="route text-sm" style="margin-top:0.2rem">
  <div class="stop end"><b>手部偵測</b>沿用</div><div class="arrow">→</div>
  <div class="stop end"><b>21 個關鍵點</b>沿用</div><div class="arrow">→ 63 個數字 →</div>
  <div class="stop"><b>分類器（替換）</b></div>
</div>

<div v-click class="mt-6">

| | MediaPipe Model Maker | ANN（神經網路） | KNN（K 個最近鄰居） |
| --- | --- | --- | --- |
| 原理 | Google 官方工具重新訓練分類層 | 多層網路從資料學習 | 找最像的 K 筆樣本投票 |
| 優點 | 幾行 Python 完成；輸出 .task 可跨平台 | 泛化能力最好；可在瀏覽器訓練 | 十行 JS；收集完立即生效 |
| 缺點 | 黑盒子；官方已停止維護 | 設計決策需要深度學習基礎 | 只認得見過的樣本；類別多時準確度下降 |

</div>

<div v-click class="card hl text-sm" style="display:inline-block">結論：本次示範選 <strong>KNN</strong></div>

<!--
每一種手勢都寫死規則這條路走不通，還有什麼方式可以做自己的手勢分類器？

有三種做法。🖱️

第一種是 Google 官方的 Model Maker，幾行 Python 就能訓練，輸出的 .task 檔 Web、Android、iOS 都能用。但官方已經標示停止維護。

第二種是自己訓練神經網路，可以用 TensorFlow.js 在瀏覽器完成，效果最好。但 optimizer、loss、層數這些決策，需要深度學習基礎才能理解和調整。

第三種是 KNN，原理是找最像的 K 筆樣本。這個原理十行 JS 就能實作，缺點是只認得見過的樣本。

今天示範 KNN：整段都在前端完成，每一行大家都看得 
-->

---

<div class="kicker">訓練自己的手勢</div>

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
    <circle cx="180" cy="135" r="95" fill="none" stroke="#76b900" stroke-dasharray="5 5"/>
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

<!--
KNN 的意思是 K 個最近的鄰居。判斷一個新手勢時，找出跟它最像的 5 筆樣本，多數是什麼，就判定為什麼。比如說有一個手勢要判斷，KNN的做法是把現有樣本都拿出來，跟這個目標的數值比對，取前面K個數值最接近的樣本的多數類別。

「最像」怎麼算？先假設每個手勢只用 2 個數字描述，就能畫在平面上。實心圓是愛心樣本，空心圓是 OK 手勢，三角形是其他 手勢。星號是鏡頭前這隻手。🖱️那找到最相近的5個樣本就是這樣，其中愛心有3票，那我們就判斷這個手勢很易可能是愛心。

當然實際上每個手勢不是 2 個數字組成，而是 63 個。🖱️為什麼是 63？每個關鍵點有 x、y、z 三個座標，21 個點就是 63 個數字。程式裡原本是 21 × 3 的二維陣列，我們把它攤平成長度 63 的一維陣列。攤平不會遺失任何資訊，只是方便逐個數字相減。

那為什麼又說是 63 維？這裡的「維」不是陣列有幾層，而是「描述一個點需要幾個數字」。2 個數字是平面上的一個點，3 個數字是立體空間裡的一個點，63 個數字就是 63 維空間裡的一個點。每一筆樣本、鏡頭前的這隻手，都是這個空間裡的一個點。

63 維空間畫不出來，但算距離的方式完全一樣，只是畢氏定理從 2 項變成 63 項。

這也代表一件事：如果沒有收集側拍的愛心，側拍時星號旁邊就不會有愛心樣本。所以下一步的資料收集是關鍵。
-->

---

<div class="kicker">訓練自己的手勢</div>

# 準確度取決於資料

<div class="grid grid-cols-[1.1fr_1fr] gap-6">
<div>

- 手勢圖片 → HandLandmarker → 正規化 → 存成一筆
- 每個手勢約 20 筆；**多樣性比數量重要**
- 類別：`heart`、`ok`、`none`（其他手勢）
- 樣本原則：轉動手腕涵蓋各角度、每類數量接近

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
  <img src="/img/sample-heart.png" class="rounded" style="height:12.5rem;object-fit:contain" />
  <img src="/img/sample-ok.png" class="rounded" style="height:12.5rem;object-fit:contain" />
  <img src="/img/sample-none.png" class="rounded" style="height:12.5rem;object-fit:contain" />
</div>

<!--
KNN 只認得見過的樣子，所以資料收集是關鍵，而這正好是前端可以做的部分。

收集方式很直接：對著鏡頭比同一個手勢。

拍攝時有兩個原則。第一，拍攝的過程中慢慢轉動手腕、改變距離，正面、旋轉、側拍都要有。第二，每個類別的樣本數量要接近，否則投票會偏向數量多的一方。

樣本不需要多，重點是多樣性。KNN 只看最近的 5 筆，每個角度只要有幾筆同類樣本就判斷得出來。同一個角度拍 30 筆幾乎一樣的樣本，幫助很小；完全沒錄過的角度，筆數再多也認不得。

「其他手勢」也要錄，內容是放鬆的手、揮手、接近愛心但不是愛心的動作，這樣 KNN 才分得出差別。
-->

---

<div class="kicker">訓練自己的手勢</div>

# 兩個函式完成分類器

- 正規化：讓大小手、左右手不影響結果
- KNN：算距離 → 排序 → 取前 K 筆 → 統計

<div class="code-sm">
<div>

```js 
export function normalizeLandmarks(landmarks, handedness) {
  const sx = handedness === "Left" ? -1 : 1; // 左手鏡像成右手（x 乘 -1），左右手的同一手勢才會一致
  const flat = landmarks.flatMap(({ x, y, z }) => [x * sx, y, z]);
  const max = Math.max(...flat.map(Math.abs)) || 1; // 避免除以 0
  return flat.map((v) => v / max); // 除以最大絕對值縮放到 [-1, 1]，消除手的大小差異
}
```

</div>
<div>

```js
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

<!--
分類器只有兩個函式。

第一個是正規化。這邊傳進來的landmarks是使用worldLandmarks，因為worldLandmarks 是以手掌中心為原點、以公尺為單位的 3D 座標。手在畫面的哪個位置、離鏡頭多遠，本來就不應該當作判斷手勢的依據。所以只需要再處理兩件事：第一，把左手鏡像成右手（x 乘以 -1），這樣左右手比同一個手勢，數值才會一樣；第二，每個人的手大小不一樣，同一個愛心，大手和小手的座標會差一個比例。所以把 21 個點、共 63 個數值除以其中的最大絕對值，縮放到 [-1, 1]。這樣只留下手勢的形狀，不管手的大小。

第二個是 KNN 本身：算出目前的手跟每筆樣本的距離，排序，取最近的 5 筆，看哪個手勢得票最多。回傳的是手勢名稱，加上 0 到 1 的信心分數，例如 5 票裡有 4 票是愛心，就是 heart、0.8。

所以每次做KNN判斷，都會把所有樣本資料串進來做迴圈。效能上，有 m 類、每類約 n 筆，總共 m×n 筆樣本。每幀計算一次，每筆樣本算一次 63 維距離，再排序取前 K 筆。實際花的時間大約是 m×n 微秒，例如 3 類 × 60 筆 = 180 筆，約 0.2 毫秒。總樣本在 1000 筆以內都不到 1 毫秒。
-->

---

<div class="kicker">訓練自己的手勢</div>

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
  if (gesture === 'None') {                                   // 第二層：內建認不出來才交給 KNN
    const custom = knn(samples, normalize(                   // 21 個點數值進 KNN 前也要正規化
      result.landmarks[0], result.handedness[0][0].categoryName));
    if (custom.label !== 'none' && custom.score >= 0.8) gesture = custom.label;
  }
}
```


<!--
最後把分類器接回原本的管線。GestureRecognizer 除了輸出內建手勢，本來就會輸出 21 個關鍵點。所以讚、YA 共用同一個模型，不需要載入第二個。

先看 GestureRecognizer 的結果：讚、YA 這些認得的手勢直接使用；只有它回傳 None，也就是認不出來時，才把 21 個關鍵點交給 KNN。KNN 的結果不是 none、分數也過門檻，就採用自訂手勢。之後要加新手勢，只需要錄新的樣本，程式不用改。

（現場示範）用第 23 頁同樣的旋轉和側拍角度再試一次。KNN 版觸發了特效。

**講者備註**：收集與判斷必須使用同一個 `normalize`。左右手的判定受鏡頭是否鏡像影響，但只要收集與判斷的設定一致，就不影響結果。現場備案：事先錄好同角度的對比影片。
-->

---

<div class="kicker">訓練自己的手勢</div>

# 需要更多時

<div class="grid grid-cols-[1.4fr_1fr] gap-6">
<div>

- **KNN 的限制**
  - 只認得見過的樣本，容易「寧可錯認、不會說不是」
  - `none` 類別要刻意收集：和 `ok` 很像、但不是 `ok` 的手勢
  - 沒有這些樣本，一個跑掉的 ok 手勢也會被判成 ok
- **Model Maker**：幾行 Python 就能訓練，輸出 .task 可跨 Web、Android、iOS 共用
  - 官方已停止維護，需要較舊的 Python 版本才能跑
  - 附上教學影片（QR code）與我整理的 Colab 筆記本
- **ANN**（TensorFlow.js）：類別與樣本變多時的選擇
  - 需要一些機器學習、深度學習的基礎知識

</div>
<div>

<div v-click class="mt-4 text-center">
  <img src="/img/yt_qrcode.jpg" class="rounded mx-auto" style="height:9rem;object-fit:contain" />
  <div class="text-sm mt-1"><a href="https://youtu.be/vODSFXEP-XY?si=_K06tELYi7YFifIP" target="_blank">Model Maker 教學影片</a></div>
  <div class="text-sm mt-4"><a href="https://colab.research.google.com/drive/1m-N5M4VM5BGJ6AF6yRLCp9cyJIpgjU8b" target="_blank">Colab 筆記本 ↗</a></div>
</div>
</div>
</div>
 
<!--
KNN 還是有缺點和限制。最重要的是 none 類別：樣本要收集一些和有名稱的手勢很像、但不是的動作，不然一個跑掉的 ok 手勢會被判成 ok。

幫大家複習剛剛介紹過的另外兩種做法。第一種是 MediaPipe Model Maker，優勢是幾行 Python 就能訓練，輸出的 .task 檔 Web、Android、iOS 都能用。但官方已經停止維護，需要較舊的 Python 版本才能跑。這是我找到的教學影片（QR code），還有我自己整理的 Colab 筆記本（打開筆記本連結）。

另一種是 ANN，但這就需要一些機器學習和深度學習相關的知識。
-->

---

<div class="kicker">總結</div>

# 回顧：模型是現成的，功夫在前端

<div class="route">
  <div class="stop"><span class="kicker">01</span><b>視覺辨識入門</b>影像進去，21 個座標出來</div>
  <div class="arrow">→</div>
  <div class="stop"><span class="kicker">02</span><b>前端實作</b><b>手勢特效渲染</b>推論迴圈、Web Worker、特效和影片畫同一張 Canvas</div>
  <div class="arrow">→</div>
  <div class="stop"><span class="kicker">03</span><b>訓練自己的手勢</b>KNN，資料多樣性決定準確度</div>
</div>

<div v-click class="card hl mt-6">

**整段流程都在瀏覽器完成，影像不用送到伺服器**

</div>

<!--
最後快速回顧。第一段，MediaPipe 的 HandLandmarker 已經把「看懂一隻手」做完，我們拿到的就是 21 個座標。

第二段是今天的重點：模型是現成的，但要讓它即時、穩定、好看，靠的是前端的功夫。推論迴圈只在新影格推論，超出時間預算就移到 Web Worker，特效和影片畫在同一張 Canvas，才會進到直播串流。

第三段，內建手勢不夠用時，不用寫規則，收集有多樣性的樣本，用十行 JS 的 KNN 就能擴充。

整件事不需要後端，也不需要機器學習團隊，一個前端工程師就能把它做出來。
-->

---
layout: center
class: text-center
---

# 謝謝大家 🙌

<div class="mt-2 text-lg muted">Thanks for listening</div>

<div class="mt-8 text-sm muted">
歡迎提問
</div>


<!--
以上就是今天的分享，謝謝大家。

簡報、範例程式、Model Maker 教學影片和 Colab 筆記本都放在這頁的 QR code，有興趣可以掃回去試試看。

接下來開放提問。
--> 

---
