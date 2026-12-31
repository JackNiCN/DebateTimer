<!--
  @file SegmentDisplay.vue
  @brief 七段数码管显示组件
  @details 用 SVG polygon 绘制 MM:SS，供单方/双方计时器复用；
  尺寸由 --digit-height 变量控制，颜色由 --timer-digit 变量控制。
-->
<template>
  <div class="segment-display" role="timer" :aria-label="ariaLabel">
    <div class="digit-group">
      <svg
        v-for="(digit, index) in minuteDigits"
        :key="`m-${index}`"
        class="digit"
        viewBox="0 0 100 180"
        aria-hidden="true"
      >
        <polygon
          v-for="seg in SEG_ORDER"
          :key="seg"
          :points="SEG_POINTS[seg]"
          :class="['segment', { 'segment--on': isOn(digit, seg) }]"
        />
      </svg>
    </div>

    <div class="colon" aria-hidden="true">
      <span class="colon-dot"></span>
      <span class="colon-dot"></span>
    </div>

    <div class="digit-group">
      <svg
        v-for="(digit, index) in secondDigits"
        :key="`s-${index}`"
        class="digit"
        viewBox="0 0 100 180"
        aria-hidden="true"
      >
        <polygon
          v-for="seg in SEG_ORDER"
          :key="seg"
          :points="SEG_POINTS[seg]"
          :class="['segment', { 'segment--on': isOn(digit, seg) }]"
        />
      </svg>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  /** 待显示的秒数（非负整数，超过 99 分钟按 99:59 显示） */
  seconds: number
}>()

/** 七段段码顺序（a~g） */
const SEG_ORDER = ['a', 'b', 'c', 'd', 'e', 'f', 'g'] as const

/** 单个段码标识 */
type SegmentKey = (typeof SEG_ORDER)[number]

/**
 * @brief 生成横向段码的顶点坐标
 * @param y 段码中心 y 坐标
 * @returns SVG polygon 的 points 字符串
 */
function horizontalPoints(y: number): string {
  return `8,${y} 17,${y - 7} 83,${y - 7} 92,${y} 83,${y + 7} 17,${y + 7}`
}

/**
 * @brief 生成纵向段码的顶点坐标
 * @param x 段码中心 x 坐标
 * @param y0 上端点 y 坐标
 * @param y1 下端点 y 坐标
 * @returns SVG polygon 的 points 字符串
 */
function verticalPoints(x: number, y0: number, y1: number): string {
  return `${x},${y0} ${x + 7},${y0 + 9} ${x + 7},${y1 - 9} ${x},${y1} ${x - 7},${y1 - 9} ${x - 7},${y0 + 9}`
}

/** 七段数码管各段码的几何坐标 */
const SEG_POINTS: Record<SegmentKey, string> = {
  a: horizontalPoints(9),
  b: verticalPoints(91, 16, 84),
  c: verticalPoints(91, 96, 164),
  d: horizontalPoints(171),
  e: verticalPoints(9, 96, 164),
  f: verticalPoints(9, 16, 84),
  g: horizontalPoints(90),
}

/** 数字 -> 点亮段码 */
const DIGIT_SEGMENTS: Record<number, SegmentKey[]> = {
  0: ['a', 'b', 'c', 'd', 'e', 'f'],
  1: ['b', 'c'],
  2: ['a', 'b', 'g', 'e', 'd'],
  3: ['a', 'b', 'g', 'c', 'd'],
  4: ['f', 'g', 'b', 'c'],
  5: ['a', 'f', 'g', 'c', 'd'],
  6: ['a', 'f', 'g', 'e', 'c', 'd'],
  7: ['a', 'b', 'c'],
  8: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  9: ['a', 'b', 'c', 'd', 'f', 'g'],
}

/** 规整后的非负整数秒数 */
const normalizedSeconds = computed(() => {
  const value = Math.floor(Number(props.seconds))
  if (!Number.isFinite(value) || value < 0) return 0
  return value
})

/** 展示用分钟数（上限 99） */
const minuteValue = computed(() => Math.min(99, Math.floor(normalizedSeconds.value / 60)))

/** 展示用秒数（0~59） */
const secondValue = computed(() => Math.min(59, normalizedSeconds.value % 60))

/**
 * @brief 将两位数拆分为十位与个位数字
 * @param value 0~99 的整数
 * @returns 两位数字数组
 */
function toDigits(value: number): number[] {
  return String(value).padStart(2, '0').split('').map(Number)
}

/** 分钟两位数字 */
const minuteDigits = computed(() => toDigits(minuteValue.value))

/** 秒钟两位数字 */
const secondDigits = computed(() => toDigits(secondValue.value))

/**
 * @brief 判断某个段码在指定数字下是否点亮
 * @param digit 数字 0~9
 * @param seg 段码标识
 * @returns 是否点亮
 */
function isOn(digit: number, seg: SegmentKey): boolean {
  return DIGIT_SEGMENTS[digit]?.includes(seg) ?? false
}

/** 屏幕阅读器播报文本 */
const ariaLabel = computed(() => `${minuteValue.value} 分 ${secondValue.value} 秒`)
</script>

<style scoped>
.segment-display {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(6px, 1.2vw, 16px);
}

.digit-group {
  display: flex;
  gap: clamp(6px, 1vw, 14px);
}

.digit {
  display: block;
  height: var(--digit-height, clamp(140px, 30vh, 300px));
  width: auto;
  aspect-ratio: 100 / 180;
  overflow: visible;
}

.segment {
  fill: var(--border-strong);
  opacity: 0.22;
  transition:
    fill 200ms ease,
    opacity 200ms ease;
}

.segment--on {
  fill: var(--timer-digit);
  opacity: 1;
}

.colon {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: calc(var(--digit-height, clamp(140px, 30vh, 300px)) * 0.22);
  height: var(--digit-height, clamp(140px, 30vh, 300px));
}

.colon-dot {
  width: calc(var(--digit-height, clamp(140px, 30vh, 300px)) * 0.1);
  height: calc(var(--digit-height, clamp(140px, 30vh, 300px)) * 0.1);
  border-radius: 50%;
  background: var(--timer-digit);
}
</style>
