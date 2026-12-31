<script setup lang="ts">
/**
 * @file TimerView.vue
 * @brief 计时页
 * @details 按 timeline 渲染当前环节，接入 useTimerControl 提供开始/暂停/停止/重置/切换发言方，
 * 通过 useTimerAlerts 触发阈值提醒与边框闪烁，通过 useTimerHotkeys 响应录制快捷键。
 */
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { HotkeyAction } from '@/types/settings'
import type { MatchRecord, TimerRecord } from '@/types/match'
import type { NoTimerData } from '@/types/timer'
import { useSettings } from '@/composables/useSettings'
import { useTimerAlerts } from '@/composables/useTimerAlerts'
import { useTimerControl, resolveSlotDurations } from '@/composables/useTimerControl'
import { useTimerHotkeys } from '@/composables/useTimerHotkeys'
import { ensureAudioUnlocked, playStartCue } from '@/utils/alertSound'
import { getMatchById } from '@/utils/matchStorage'
import { fromTimerRecord } from '@/utils/timerTransform'

/**
 * @brief 判断字符串是否为合法 32 位十六进制 ID
 * @param value 待校验字符串
 * @returns 是否符合 32 位十六进制格式
 */
function isHexMatchId(value: string): boolean {
  return /^[0-9a-fA-F]{32}$/.test(value)
}

/**
 * @brief 从路由 path 参数中解析赛事 ID
 * @param raw 路由参数值（可能是字符串、数组或缺失）
 * @returns 校验通过的赛事 ID；参数缺失或格式非法时返回 undefined
 * @details 路由形如 /match/:id，参数可能为数组（通配匹配），仅接受单个合法字符串。
 */
function resolveMatchId(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !isHexMatchId(raw)) return undefined
  return raw
}

/**
 * @brief 无有效赛事时使用的空记录占位，避免后续读取空值
 * @returns 空的 MatchRecord
 */
function createEmptyMatch(): MatchRecord {
  return { id: '', name: '', desc: '', proView: '', conView: '', timeline: [] }
}

const router = useRouter()
const route = useRoute()
const matchId = resolveMatchId(route.params.id)
const loadedMatch = matchId ? getMatchById(matchId) : null

if (!loadedMatch) {
  router.replace('/')
}

const match: MatchRecord = loadedMatch ?? createEmptyMatch()

const proview = ref(match.proView)
const conview = ref(match.conView)
const matchName = ref(match.name)
const timeline = match.timeline

/** 流程为空时展示的占位环节 */
const NO_TIMER_RECORD: TimerRecord<NoTimerData> = {
  componentKey: 'noTimer',
  data: { title: '无数据', subtitle: '快去添加数据吧' },
}

const currentTimerIndex = ref(0)

/** 当前环节记录（越界时回退为占位记录） */
const currentRecord = computed<TimerRecord>(() => {
  const record = timeline[currentTimerIndex.value]
  return record ?? NO_TIMER_RECORD
})

/** 当前环节的运行时组件描述 */
const timer = computed(() => fromTimerRecord(currentRecord.value))

/** 切换到上一环节 */
function prevTimer() {
  if (currentTimerIndex.value > 0) currentTimerIndex.value -= 1
}

/** 切换到下一环节 */
function nextTimer() {
  if (currentTimerIndex.value < timeline.length - 1) currentTimerIndex.value += 1
}

const { runtime, activate, start, pause, stop, reset, switchParty } = useTimerControl()

watch(
  currentTimerIndex,
  (index) => {
    activate(index, resolveSlotDurations(currentRecord.value))
  },
  { immediate: true },
)

/** 仅计时类组件向展示组件传入运行时状态 */
const showRuntime = computed(() => {
  const key = currentRecord.value.componentKey
  return key === 'singleTimer' || key === 'doubleTimer' ? runtime.value : undefined
})

const launcherPinned = ref(false)
const exitDialogOpen = ref(false)

/** 当前是否存在进行中或暂停中的计时，用于退出确认提示 */
const isAnyTimerActive = computed(() =>
  (runtime.value?.slots ?? []).some(
    (slot) => slot.status === 'running' || slot.status === 'paused',
  ),
)

/** 打开退出确认框 */
function requestExit() {
  exitDialogOpen.value = true
}

/** 确认退出并返回首页 */
function confirmExit() {
  exitDialogOpen.value = false
  router.push('/')
}

/** 当前发言方的计时槽位 */
const activeSlot = computed(() => {
  const state = runtime.value
  if (!state) return undefined
  return state.slots[state.activeIndex]
})

/** 是否允许切换发言方（仅双计时器） */
const canSwitchParty = computed(() => (runtime.value?.slots.length ?? 0) > 1)

/** 是否允许开始/继续计时 */
const canStart = computed(() => {
  const slot = activeSlot.value
  return !!slot && slot.durationMs > 0 && slot.status !== 'running'
})

/** 开始按钮文案：依状态显示「开始 / 继续 / 重新开始」 */
const startLabel = computed(() => {
  const status = activeSlot.value?.status
  if (status === 'paused') return '继续'
  if (status === 'finished' || status === 'stopped') return '重新开始'
  return '开始'
})

/** 是否允许暂停 */
const canPause = computed(() => activeSlot.value?.status === 'running')

/** 是否允许停止 */
const canStop = computed(() => {
  const status = activeSlot.value?.status
  return status === 'running' || status === 'paused'
})

/** 是否允许重置（存在已改动或非未开始状态的槽位） */
const canReset = computed(() => {
  const state = runtime.value
  if (!state) return false
  return state.slots.some((slot) => slot.status !== 'idle' || slot.remainingMs !== slot.durationMs)
})

const { settings } = useSettings()
const { isWarningFlash } = useTimerAlerts({
  runtime,
  stageKey: currentTimerIndex,
  settings,
})

/** 开始/继续计时：解锁音频并播放开始反馈音 */
function handleStart() {
  if (!canStart.value) return
  ensureAudioUnlocked()
  playStartCue()
  start()
}

/** 切换开始/暂停（供快捷键调用） */
function handleToggle() {
  if (canPause.value) {
    pause()
    return
  }
  handleStart()
}

/**
 * @brief 将快捷键动作分发到对应操作
 * @param action 录制好的快捷键动作
 */
function handleHotkey(action: HotkeyAction) {
  switch (action) {
    case 'toggle':
      handleToggle()
      break
    case 'stop':
      if (canStop.value) stop()
      break
    case 'reset':
      if (canReset.value) reset()
      break
    case 'switchParty':
      if (canSwitchParty.value) switchParty()
      break
    case 'prevTimer':
      prevTimer()
      break
    case 'nextTimer':
      nextTimer()
      break
  }
}

useTimerHotkeys(handleHotkey)
</script>

<template>
  <div class="page" :class="{ 'is-time-warning': isWarningFlash }">
    <div class="header">
      <div class="views-box">
        <div class="proview">
          <p>
            正方：<span>{{ proview }}</span>
          </p>
        </div>
        <div class="conview">
          <p>
            反方：<span>{{ conview }}</span>
          </p>
        </div>
      </div>
      <h1 class="match-name">{{ matchName }}</h1>
    </div>
    <component
      :is="timer.showComponent"
      class="timer-area"
      :model="timer.data"
      :runtime="showRuntime"
    />
    <div class="quick-launcher">
      <div
        class="quick-launcher__hotzone"
        title="点击固定/取消固定操作面板"
        @click="launcherPinned = !launcherPinned"
      ></div>
      <div class="quick-launcher__panel" :class="{ 'quick-launcher__panel--open': launcherPinned }">
        <div class="action-basic-box">
          <span>基本操作</span><br />
          <button class="btn btn-action" :disabled="currentTimerIndex <= 0" @click="prevTimer()">
            上一环节
          </button>
          <button
            class="btn btn-action"
            :disabled="currentTimerIndex >= timeline.length - 1"
            @click="nextTimer()"
          >
            下一环节
          </button>
          <button class="btn btn-action" @click="requestExit()">退出</button>
        </div>
        <div class="action-basic-box">
          <span>当前操作</span><br />
          <button class="btn btn-action" :disabled="!canStart" @click="handleStart()">
            {{ startLabel }}
          </button>
          <button class="btn btn-action" :disabled="!canPause" @click="pause()">暂停</button>
          <button class="btn btn-action" :disabled="!canStop" @click="stop()">停止</button>
          <button class="btn btn-action" :disabled="!canReset" @click="reset()">重置</button>
          <button v-if="canSwitchParty" class="btn btn-action btn-switch" @click="switchParty()">
            切换发言方
          </button>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="exitDialogOpen" class="dialog-overlay" @click.self="exitDialogOpen = false">
        <div class="exit-dialog" role="dialog" aria-modal="true" aria-label="退出比赛">
          <header class="dialog-head">
            <h2>退出比赛</h2>
            <button
              type="button"
              class="dialog-close"
              aria-label="关闭"
              @click="exitDialogOpen = false"
            >
              ×
            </button>
          </header>
          <div class="dialog-body">
            <p class="dialog-text">
              确定退出当前比赛「<strong>{{ matchName }}</strong
              >」吗？
            </p>
            <p v-if="isAnyTimerActive" class="dialog-warn">
              当前计时尚未结束，退出后本次计时进度将不会保存。
            </p>
          </div>
          <footer class="dialog-foot">
            <button
              type="button"
              class="dialog-btn dialog-btn--secondary"
              @click="exitDialogOpen = false"
            >
              继续比赛
            </button>
            <button type="button" class="dialog-btn dialog-btn--primary" @click="confirmExit">
              退出
            </button>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.page.is-time-warning::after {
  content: '';
  position: fixed;
  inset: 0;
  z-index: 90;
  border: 8px solid var(--warning);
  box-shadow: inset 0 0 36px color-mix(in srgb, var(--warning) 55%, transparent);
  pointer-events: none;
  animation: timer-warning-flash 0.8s ease-in-out infinite;
}

@keyframes timer-warning-flash {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.2;
  }
}

.header {
  display: flex;
  flex-direction: column;
  /* position: absolute; */
  top: 0;
  left: 0;
  right: 0;
}

.views-box {
  display: inline-flex;
  flex: 1;
}

.proview {
  flex: 1;
  background-color: red;
}

.proview p {
  color: white;
  font-size: large;
  font-weight: bold;
}

.conview {
  flex: 1;
  background-color: blue;
  text-align: right;
}

.conview p {
  color: white;
  font-size: large;
  font-weight: bold;
}

.match-name {
  color: var(--primary);
  text-align: center;
}

.card {
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 6px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);
  transition:
    border-color 160ms ease,
    transform 160ms ease;
}

.timer-card {
  margin: 3rem;
  height: 100%;
}

.timer-area {
  min-height: 300px;
}

.quick-launcher {
  position: fixed;
  left: 0;
  bottom: 0;
  z-index: 100;
  pointer-events: none;
}

.quick-launcher__hotzone {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 48px;
  height: 48px;
  pointer-events: auto;
  cursor: pointer;
}

.quick-launcher__panel {
  position: absolute;
  left: 0;
  bottom: 10px;

  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  width: max-content;
  gap: 8px;

  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--primary-soft);
  box-shadow: 0 2px 14px var(--shadow-sm);

  opacity: 0;
  transform: translateX(-100%);
  pointer-events: none;
  transition:
    opacity 0.22s ease,
    transform 0.22s ease;
}

.quick-launcher__panel--open,
.quick-launcher:hover .quick-launcher__panel {
  opacity: 1;
  transform: translateX(0);
  pointer-events: auto;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 5px 7px;
  margin: 6px 7px;
  border: 1px solid transparent;
  border-radius: 7px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  text-decoration: none;
  cursor: pointer;
  transition:
    background 160ms ease,
    border-color 160ms ease,
    transform 160ms ease;
}

.btn:active {
  transform: translateY(1px);
}

.btn:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.btn:disabled,
.btn[aria-disabled='true'] {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}

.btn-action {
  background: var(--control-bg);
  border: var(--control-border);
}

.btn-action:hover {
  background: var(--control-border-hover);
  border: var(--control-border-hover);
}

/* 退出确认对话框 */
.dialog-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgb(0 0 0 / 40%);
}

.exit-dialog {
  display: flex;
  flex-direction: column;
  width: min(420px, 100%);
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);
  box-shadow: var(--shadow-md);
  overflow: hidden;
}

.dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
}

.dialog-head h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
}

.dialog-close {
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}

.dialog-close:hover {
  background: var(--surface-2);
  color: var(--text);
}

.dialog-body {
  display: grid;
  gap: 8px;
  padding: 16px 18px;
}

.dialog-text {
  margin: 0;
  color: var(--text);
  font-size: 13px;
  line-height: 1.7;
}

.dialog-warn {
  margin: 0;
  color: var(--warning);
  font-size: 12px;
  line-height: 1.6;
}

.dialog-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 18px;
  border-top: 1px solid var(--border);
}

.dialog-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8px 16px;
  border: 1px solid transparent;
  border-radius: 10px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  transition:
    background 160ms ease,
    border-color 160ms ease,
    transform 160ms ease;
}

.dialog-btn:active {
  transform: translateY(1px);
}

.dialog-btn:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.dialog-btn--secondary {
  color: var(--primary);
  border-color: var(--border);
  background: transparent;
}

.dialog-btn--secondary:hover {
  border-color: var(--border-strong);
}

.dialog-btn--primary {
  background: var(--primary);
  color: var(--on-primary);
}

.dialog-btn--primary:hover {
  background: var(--primary-strong);
}
</style>
