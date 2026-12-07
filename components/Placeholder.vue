<script setup lang="ts">
defineProps<{ label: string; file?: string; h?: string }>()
</script>

<template>
  <div class="ph" :style="{ height: h ?? '12rem' }">
    <div class="ph-tag">圖片待放</div>
    <div class="ph-label">{{ label }}</div>
    <div v-if="file" class="ph-file">public/img/{{ file }}</div>
  </div>
</template>

<style scoped>
.ph {
  border: 1.5px dashed #76b900;
  border-radius: 8px;
  background: repeating-linear-gradient(135deg, #0b0b0b 0 12px, #101010 12px 24px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  text-align: center;
  padding: 1rem;
}
.ph-tag { color: #76b900; font-size: 0.7rem; letter-spacing: 0.2em; font-weight: 700; }
.ph-label { color: #ddd; font-size: 0.9rem; }
.ph-file { color: #777; font-size: 0.72rem; font-family: monospace; }
</style>
