/**
 * @file timer.ts
 * @brief 计时器数据类型与运行时状态定义
 * @details 数据类（*Data）随 MatchRecord 持久化；运行时状态（TimerRuntimeState 等）
 * 仅存在于内存，由 useTimerControl 维护，不写入存储。
 */

/** 文字环节数据：仅展示标题与副标题，不参与计时 */
export interface NoTimerData {
  /** 主标题 */
  title: string
  /** 副标题（可选展示） */
  subtitle: string
}

/** 单方计时数据：一个标题 + 一个计时时长 */
export interface SingleTimerData {
  /** 顶部展示的文字标题 */
  title: string
  /** 计时时长，单位：秒 */
  duration: number
}

/** 双方计时数据：正反双方各一个名称与时长 */
export interface DoubleTimerData {
  /** 顶部展示的文字标题 */
  title: string
  /** 正方显示名称 */
  proLabel: string
  /** 正方计时时长，单位：秒 */
  proDuration: number
  /** 反方显示名称 */
  conLabel: string
  /** 反方计时时长，单位：秒 */
  conDuration: number
}

/** 计时器运行状态 */
export type TimerStatus = 'idle' | 'running' | 'paused' | 'stopped' | 'finished'

/** 单个计时槽位的运行时状态（不持久化） */
export interface TimerSlotRuntime {
  /** 当前状态 */
  status: TimerStatus
  /** 初始总时长（毫秒） */
  durationMs: number
  /** 剩余时长（毫秒） */
  remainingMs: number
}

/**
 * @brief 展示组件接收的运行时状态
 * @details 单计时器只用 slots[0]；双计时器使用两个槽位，由 activeIndex 标记当前发言方
 */
export interface TimerRuntimeState {
  /** 全部计时槽位（单计时器 1 个、双计时器 2 个） */
  slots: TimerSlotRuntime[]
  /** 当前发言方槽位下标 */
  activeIndex: number
}
