<!--
  @file NoTimerShow.vue
  @brief 文字环节展示组件
  @details 居中展示标题与可选副标题，不参与计时。
-->
<template>
  <div class="no-timer">
    <header class="timer-header">
      <h2 class="title">{{ model.title }}</h2>
      <p v-if="model.subtitle" class="subtitle">{{ model.subtitle }}</p>
    </header>
  </div>
</template>

<script setup lang="ts">
/**
 * @brief 文字环节展示组件逻辑
 * @details 仅接收并展示标题与副标题，不涉及计时逻辑。
 */
import type { NoTimerData } from '@/types/timer'

/** 组件属性：文字环节数据 */
defineProps<{
  /** 文字环节的标题与副标题 */
  model: NoTimerData
}>()
</script>

<style scoped>
.no-timer {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: clamp(12px, 2vh, 24px) 16px;
  text-align: center;
}

.timer-header {
  width: 100%;
  text-align: center;
}

.title {
  width: 100%;
  margin: 0;
  color: var(--text);
  font-size: clamp(36px, 6vw, 88px);
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.3;
  text-align: center;
}

.subtitle {
  margin: clamp(8px, 1.5vh, 16px) 0 0;
  color: var(--text-muted);
  font-size: clamp(18px, 2.2vw, 32px);
  font-weight: 500;
  letter-spacing: 0.04em;
  line-height: 1.5;
}
</style>
