<!--
  @file SingleTimerShow.vue
  @brief 单方计时展示组件
  @details 顶部展示标题，下方用七段数码管按 MM:SS 显示剩余时间；
  传入 runtime 时展示倒计时，否则回退显示 model.duration。
-->
<template>
  <div class="single-timer" :class="[`is-${status}`]">
    <header v-if="model.title" class="timer-header">
      <h2 class="timer-title">{{ model.title }}</h2>
    </header>

    <div class="timer-display">
      <SegmentDisplay :seconds="displaySeconds" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { SingleTimerData, TimerRuntimeState } from '@/types/timer'
import SegmentDisplay from './SegmentDisplay.vue'

/** 组件属性：单方计时数据与可选运行时状态 */
const props = defineProps<{
  /** 单方计时配置（标题、时长） */
  model: SingleTimerData
  /** 运行时状态；缺省时按静态时长展示 */
  runtime?: TimerRuntimeState
}>()

/** 当前计时状态（用于状态样式类名） */
const status = computed(() => props.runtime?.slots[0]?.status ?? 'idle')

/** 展示用剩余秒数：向上取整，未提供运行时状态时使用配置时长 */
const displaySeconds = computed(() => {
  const slot = props.runtime?.slots[0]
  if (!slot) return Math.max(0, Math.floor(props.model.duration ?? 0))
  return Math.max(0, Math.ceil(slot.remainingMs / 1000))
})
</script>

<style scoped>
.single-timer {
  --digit-height: clamp(140px, 30vh, 300px);
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: clamp(16px, 4vh, 40px);
  width: 100%;
  height: 100%;
  padding: clamp(12px, 2vh, 24px) 16px;
}

.timer-header {
  width: 100%;
  text-align: center;
}

.timer-title {
  margin: 0;
  color: var(--text);
  font-size: clamp(22px, 3vw, 40px);
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.3;
}

.timer-display {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.is-paused :deep(.segment--on) {
  fill: var(--timer-paused);
  opacity: 0.75;
  filter: none;
}

.is-finished :deep(.segment--on) {
  fill: var(--timer-danger);
}

.is-stopped :deep(.segment--on) {
  fill: var(--timer-paused);
  filter: none;
}
</style>
