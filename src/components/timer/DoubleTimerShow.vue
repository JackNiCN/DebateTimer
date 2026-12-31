<!--
  @file DoubleTimerShow.vue
  @brief 双方计时展示组件
  @details 正反双方并排展示，当前发言方（runtime.activeIndex）高亮、另一方变暗；
  正方红、反方蓝；传入 runtime 时展示倒计时，否则回退显示各自默认时长。
-->
<template>
  <div class="double-timer">
    <header v-if="model.title" class="timer-header">
      <h2 class="timer-title">{{ model.title }}</h2>
    </header>

    <div class="timer-panels">
      <section
        v-for="(side, index) in sides"
        :key="side.tone"
        class="timer-panel"
        :class="[`tone-${side.tone}`, `is-${side.status}`, { 'is-active': activeIndex === index }]"
      >
        <div class="panel-head">
          <span class="side-label">{{ side.label }}</span>
          <span class="panel-status">{{ statusLabels[side.status] }}</span>
        </div>

        <SegmentDisplay :seconds="side.seconds" />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type {
  DoubleTimerData,
  TimerRuntimeState,
  TimerSlotRuntime,
  TimerStatus,
} from '@/types/timer'
import SegmentDisplay from './SegmentDisplay.vue'

/** 组件属性：双方计时数据与可选运行时状态 */
const props = defineProps<{
  /** 双方计时配置（标题、正反方名称与时长） */
  model: DoubleTimerData
  /** 运行时状态；缺省时按静态配置展示 */
  runtime?: TimerRuntimeState
}>()

/** 计时状态 -> 中文标签 */
const statusLabels: Record<TimerStatus, string> = {
  idle: '未开始',
  running: '进行中',
  paused: '已暂停',
  stopped: '已停止',
  finished: '时间到',
}

/**
 * @brief 将秒数转换为非负毫秒数
 * @param seconds 秒数（可能非法）
 * @returns 毫秒数；非法输入返回 0
 */
function toMs(seconds: number): number {
  const value = Number(seconds)
  if (!Number.isFinite(value)) return 0
  return Math.max(0, value * 1000)
}

/** 无运行时状态时，由配置生成的静态槽位 */
const fallbackSlots = computed<TimerSlotRuntime[]>(() => {
  const proMs = toMs(props.model.proDuration)
  const conMs = toMs(props.model.conDuration)
  return [
    { status: 'idle', durationMs: proMs, remainingMs: proMs },
    { status: 'idle', durationMs: conMs, remainingMs: conMs },
  ]
})

/** 实际展示的两个槽位：优先使用运行时状态，否则回退为静态槽位 */
const slots = computed<TimerSlotRuntime[]>(() => {
  const runtimeSlots = props.runtime?.slots
  if (runtimeSlots && runtimeSlots.length >= 2) return runtimeSlots
  return fallbackSlots.value
})

/** 当前发言方下标（默认正方） */
const activeIndex = computed(() => props.runtime?.activeIndex ?? 0)

/** 渲染用两侧数据：色调、名称、状态与剩余秒数 */
const sides = computed(() => {
  const labels = [props.model.proLabel, props.model.conLabel]
  const tones = ['pro', 'con'] as const
  return slots.value.slice(0, 2).map((slot, index) => ({
    tone: tones[index] ?? 'pro',
    label: labels[index] ?? '',
    status: slot.status,
    seconds: Math.max(0, Math.ceil(slot.remainingMs / 1000)),
  }))
})
</script>

<style scoped>
.double-timer {
  --digit-height: clamp(72px, min(14vw, 24vh), 220px);
  --timer-gap: clamp(10px, 1.6vh, 20px);
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--timer-gap);
  width: 100%;
  height: 100%;
  padding: 16px;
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

.timer-panels {
  display: flex;
  flex: 1;
  align-items: stretch;
  justify-content: center;
  gap: var(--timer-gap);
  min-height: 0;
}

.timer-panel {
  --side-color: var(--timer-normal);
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: var(--timer-gap);
  min-width: 0;
  padding: var(--timer-gap);
  opacity: 0.35;
  transition: opacity 200ms ease;
}

.tone-pro {
  --side-color: var(--pro-color, #c45050);
  --timer-digit: var(--side-color);
}

.tone-con {
  --side-color: var(--con-color, #3f6fb5);
  --timer-digit: var(--side-color);
}

.timer-panel.is-active {
  opacity: 1;
}

.panel-head {
  display: flex;
  align-items: baseline;
  gap: var(--timer-gap);
}

.side-label {
  color: var(--side-color);
  font-size: clamp(16px, 2vw, 26px);
  font-weight: 700;
  letter-spacing: 0.05em;
}

.panel-status {
  color: var(--text-muted);
  font-size: 13px;
}

.is-paused :deep(.segment--on) {
  fill: var(--timer-paused);
  opacity: 0.75;
  filter: none;
}

.is-finished :deep(.segment--on) {
  fill: var(--timer-danger);
  filter: none;
}

.is-stopped :deep(.segment--on) {
  fill: var(--timer-paused);
  filter: none;
}
</style>
