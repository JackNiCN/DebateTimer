/**
 * @file useTimerControl.ts
 * @brief 计时器状态机与时钟调度
 * @details 以时间戳为基准计算剩余时间，避免定时器累积误差；
 * 运行时状态只保存在内存中，不写入持久化结构。
 */
import { onBeforeUnmount, reactive, shallowRef, type ShallowRef } from 'vue'
import type { TimerRecord } from '@/types/match'
import type {
  DoubleTimerData,
  SingleTimerData,
  TimerRuntimeState,
  TimerSlotRuntime,
} from '@/types/timer'

/** 每个槽位的内部时钟数据（非响应式） */
interface Clock {
  /** 开始计时的时间戳，暂停/停止时为 null */
  startedAt: number | null
  /** 最近一次开始计时时的剩余时长 */
  baseRemainingMs: number
}

interface ManagedGroup {
  state: TimerRuntimeState
  clocks: Clock[]
}

const TICK_INTERVAL = 100

/**
 * @brief 根据计时器记录解析出各槽位初始时长（毫秒）
 * @param record 持久化计时器记录
 * @returns 时长数组；非计时类组件返回空数组
 */
export function resolveSlotDurations(record: TimerRecord): number[] {
  switch (record.componentKey) {
    case 'singleTimer': {
      const data = record.data as SingleTimerData
      return [toDurationMs(data?.duration)]
    }
    case 'doubleTimer': {
      const data = record.data as DoubleTimerData
      return [toDurationMs(data?.proDuration), toDurationMs(data?.conDuration)]
    }
    default:
      return []
  }
}

/**
 * @brief 将秒数转换为毫秒时长
 * @param seconds 秒数（可能缺失或非法）
 * @returns 非负毫秒数；非法输入返回 0
 */
function toDurationMs(seconds: number | undefined): number {
  if (!Number.isFinite(seconds)) return 0
  return Math.max(0, Number(seconds) * 1000)
}

/**
 * @brief 为某环节创建运行时分组（槽位状态与内部时钟）
 * @param durationsMs 各槽位初始时长（毫秒）
 * @returns 响应式状态与时钟数据组成的分组
 */
function createGroup(durationsMs: number[]): ManagedGroup {
  const slots: TimerSlotRuntime[] = durationsMs.map((durationMs) => ({
    status: 'idle',
    durationMs,
    remainingMs: durationMs,
  }))
  const state = reactive<TimerRuntimeState>({
    slots,
    activeIndex: 0,
  })
  const clocks: Clock[] = durationsMs.map(() => ({
    startedAt: null,
    baseRemainingMs: 0,
  }))
  return { state, clocks }
}

/**
 * @brief 计时器状态机与时钟调度入口
 * @returns 运行时状态引用与控制方法
 */
export function useTimerControl() {
  /** 当前激活的计时器分组，供模板绑定 */
  const runtime: ShallowRef<TimerRuntimeState | undefined> = shallowRef(undefined)
  const groups = new Map<number, ManagedGroup>()
  let activeKey: number | undefined
  let timerId: ReturnType<typeof setInterval> | null = null

  /**
   * @brief 确保调度器在运行（幂等）
   * @details 已存在心跳定时器时不会重复创建。
   */
  function ensureTicker() {
    if (timerId !== null) return
    timerId = setInterval(tick, TICK_INTERVAL)
  }

  /** @brief 停止心跳调度器并清理句柄 */
  function stopTicker() {
    if (timerId === null) return
    clearInterval(timerId)
    timerId = null
  }

  /**
   * @brief 时钟心跳：按时间戳推进所有运行中槽位的剩余时间
   * @details 剩余时间归零时自动标记为 finished；全部槽位停止运行后自动停表。
   */
  function tick() {
    const now = Date.now()
    let anyRunning = false
    for (const group of groups.values()) {
      group.state.slots.forEach((slot, index) => {
        if (slot.status !== 'running') return
        const clock = group.clocks[index]
        if (!clock || clock.startedAt === null) return
        const remaining = Math.max(0, clock.baseRemainingMs - (now - clock.startedAt))
        slot.remainingMs = remaining
        if (remaining <= 0) {
          slot.status = 'finished'
          clock.startedAt = null
          clock.baseRemainingMs = 0
        } else {
          anyRunning = true
        }
      })
    }
    if (!anyRunning) stopTicker()
  }

  /**
   * @brief 将指定槽位的剩余时间同步到当前时刻（供暂停/切换前校准）
   * @param group 所属分组
   * @param index 槽位下标
   */
  function materialize(group: ManagedGroup, index: number) {
    const slot = group.state.slots[index]
    const clock = group.clocks[index]
    if (!slot || !clock) return
    if (slot.status === 'running' && clock.startedAt !== null) {
      slot.remainingMs = Math.max(0, clock.baseRemainingMs - (Date.now() - clock.startedAt))
    }
  }

  /**
   * @brief 暂停指定槽位（校准剩余时间后冻结）
   * @param group 所属分组
   * @param index 槽位下标
   */
  function pauseSlot(group: ManagedGroup, index: number) {
    const slot = group.state.slots[index]
    const clock = group.clocks[index]
    if (!slot || !clock || slot.status !== 'running') return
    materialize(group, index)
    clock.startedAt = null
    clock.baseRemainingMs = slot.remainingMs
    slot.status = slot.remainingMs <= 0 ? 'finished' : 'paused'
  }

  /**
   * @brief 启动指定槽位计时
   * @param group 所属分组
   * @param index 槽位下标
   * @details 剩余时间已用尽时自动恢复为初始时长；时长为 0 时忽略。
   */
  function startSlot(group: ManagedGroup, index: number) {
    const slot = group.state.slots[index]
    const clock = group.clocks[index]
    if (!slot || !clock) return
    if (slot.status === 'running' || slot.durationMs <= 0) return
    if (slot.remainingMs <= 0) {
      slot.remainingMs = slot.durationMs
    }
    clock.baseRemainingMs = slot.remainingMs
    clock.startedAt = Date.now()
    slot.status = 'running'
    ensureTicker()
  }

  /**
   * @brief 重置指定槽位到初始时长并回到未开始状态
   * @param group 所属分组
   * @param index 槽位下标
   */
  function resetSlot(group: ManagedGroup, index: number) {
    const slot = group.state.slots[index]
    const clock = group.clocks[index]
    if (!slot || !clock) return
    clock.startedAt = null
    clock.baseRemainingMs = slot.durationMs
    slot.remainingMs = slot.durationMs
    slot.status = 'idle'
  }

  /**
   * @brief 获取当前激活的分组
   * @returns 当前分组；未激活任何环节时返回 undefined
   */
  function activeGroup(): ManagedGroup | undefined {
    return activeKey === undefined ? undefined : groups.get(activeKey)
  }

  /**
   * @brief 切换/载入当前环节的计时器分组
   * @param key 环节唯一标识（timeline 下标）
   * @param durationsMs 各槽位时长（毫秒）
   * @details 首次进入创建新分组；切走时自动暂停上一分组中仍在运行的槽位
   */
  function activate(key: number, durationsMs: number[]) {
    if (activeKey !== undefined && activeKey !== key) {
      const previous = groups.get(activeKey)
      if (previous) {
        previous.state.slots.forEach((slot, index) => {
          if (slot.status === 'running') pauseSlot(previous, index)
        })
      }
    }
    let group = groups.get(key)
    if (!group) {
      group = createGroup(durationsMs)
      groups.set(key, group)
    }
    activeKey = key
    runtime.value = group.state
  }

  /** @brief 开始或继续当前发言方计时 */
  function start() {
    const group = activeGroup()
    if (!group) return
    startSlot(group, group.state.activeIndex)
  }

  /** @brief 暂停当前发言方计时 */
  function pause() {
    const group = activeGroup()
    if (!group) return
    pauseSlot(group, group.state.activeIndex)
  }

  /** @brief 停止当前发言方计时：剩余时间清零并标记为已停止 */
  function stop() {
    const group = activeGroup()
    if (!group) return
    const index = group.state.activeIndex
    pauseSlot(group, index)
    const slot = group.state.slots[index]
    const clock = group.clocks[index]
    if (!slot || !clock) return
    slot.remainingMs = 0
    slot.status = 'stopped'
    clock.startedAt = null
    clock.baseRemainingMs = 0
  }

  /**
   * @brief 重置整个环节
   * @details 所有槽位恢复初始时长、回到未开始状态，并停止心跳调度器。
   */
  function reset() {
    const group = activeGroup()
    if (!group) return
    group.state.slots.forEach((_, index) => resetSlot(group, index))
    stopTicker()
  }

  /**
   * @brief 切换当前发言方
   * @details 若切换前处于运行状态，则自动暂停当前方并继续运行新发言方；
   * 新发言方时间已用尽时不自动恢复
   */
  function switchParty() {
    const group = activeGroup()
    if (!group) return
    const { slots, activeIndex } = group.state
    if (slots.length < 2) return

    const wasRunning = slots[activeIndex]?.status === 'running'
    if (wasRunning) pauseSlot(group, activeIndex)

    const nextIndex = (activeIndex + 1) % slots.length
    group.state.activeIndex = nextIndex

    const nextSlot = slots[nextIndex]
    if (wasRunning && nextSlot && nextSlot.remainingMs > 0 && nextSlot.status !== 'running') {
      startSlot(group, nextIndex)
    }
  }

  /**
   * @brief 清理全部计时器资源
   * @details 停止心跳调度器、清空分组缓存并解除当前运行时引用；组件卸载时自动调用。
   */
  function dispose() {
    stopTicker()
    groups.clear()
    runtime.value = undefined
  }

  onBeforeUnmount(dispose)

  return {
    runtime,
    activate,
    start,
    pause,
    stop,
    reset,
    switchParty,
    dispose,
  }
}
