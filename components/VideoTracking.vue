<script setup lang="ts">
// step 0~5：同一個畫面，隨點擊移動手、切換偵測框、換說明
const props = defineProps<{ step: number }>()

const steps = [
  { tag: '前一幀', title: '框住手掌', desc: '上一幀的偵測結果' },
  { tag: '情況一：手掌移動', title: '手掌移動到新位置', desc: '舊的框落空了' },
  { tag: '情況一：手掌移動', title: '重新框出手掌', desc: 'palm detection' },
  { tag: '情況二：手掌不動，只動手指', title: '前一幀', desc: '框住手掌' },
  { tag: '情況二：手掌不動，只動手指', title: '手指彎曲，手掌沒動', desc: '舊的框還框得住，直接沿用' },
  { tag: '情況二：手掌不動，只動手指', title: '更新關節位置', desc: 'Hand Landmarks Model' },
]
const s = () => Math.min(Math.max(props.step, 0), 5)
// 手的位置：A = 左邊（原位置），B = 右邊（新位置）
const atB = () => s() === 1 || s() === 2
</script>

<template>
  <div class="vt">
    <div class="vt-scene">
      <!-- 手：位置用 left 做 transition，三種圖用 opacity 切換 -->
      <div class="vt-hand" :style="{ left: atB() ? '62%' : '14%' }">
        <img src="/img/hand-open.svg" :style="{ opacity: s() <= 3 ? 1 : 0 }" />
        <img src="/img/hand-fist.svg" :style="{ opacity: s() === 4 ? 1 : 0 }" />
        <img src="/img/hand-fist-landmarks.svg" :style="{ opacity: s() === 5 ? 1 : 0 }" />
      </div>
      <!-- 偵測框 A：原位置 -->
      <div class="vt-box" style="left:14%" :style="{ opacity: [0, 3, 4, 5].includes(s()) ? 1 : 0 }" />
      <!-- 偵測框 B：新位置 -->
      <div class="vt-box" style="left:62%" :style="{ opacity: s() === 2 ? 1 : 0 }" />
    </div>
    <div class="vt-cap">
      <div class="vt-tag">{{ steps[s()].tag }}</div>
      <b>{{ steps[s()].title }}</b>
      <span>{{ steps[s()].desc }}</span>
      <div class="vt-dots">
        <i v-for="n in 6" :key="n" :class="{ on: n - 1 === s() }" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.vt { display: flex; gap: 1.2rem; align-items: center; }
.vt-scene {
  position: relative;
  width: 19rem;
  height: 9.5rem;
  flex: none;
  background: var(--c-surface);
  border: 1.5px solid var(--c-border);
  border-radius: 10px;
  overflow: hidden;
}
.vt-hand, .vt-box { position: absolute; top: 14%; width: 5.4rem; height: 5.6rem; }
.vt-hand { transition: left 0.7s ease; }
.vt-hand img { position: absolute; inset: 0; width: 100%; height: 100%; transition: opacity 0.3s; }
.vt-box {
  box-sizing: content-box;
  margin: -0.2rem 0 0 -0.2rem;
  padding: 0.2rem;
  border: 2.5px solid var(--c-green);
  border-radius: 6px;
  transition: opacity 0.3s;
}
.vt-cap { display: flex; flex-direction: column; gap: 0.15rem; }
.vt-tag { font-size: 0.75rem; color: var(--c-green); font-weight: 600; }
.vt-cap b { font-size: 1.05rem; }
.vt-cap span { font-size: 0.8rem; color: var(--c-muted); }
.vt-dots { display: flex; gap: 0.3rem; margin-top: 0.5rem; }
.vt-dots i { width: 0.45rem; height: 0.45rem; border-radius: 50%; background: var(--c-border); }
.vt-dots i.on { background: var(--c-green); }
</style>
