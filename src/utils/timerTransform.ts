/**
 * @file timerTransform.ts
 * @brief Timer 对象序列化 / 反序列化转换工具
 */
import type { Timer, TimerRecord, MatchRecord } from '@/types/match'
import type { TimerComponentKey } from '@/utils/componentRegistry'
import { getTimerEntry } from './componentRegistry'

/**
 * @brief 运行时 Timer 转为可持久化的 TimerRecord
 * @tparam T 数据类型
 * @param timer 运行时计时器
 * @returns 不含组件引用、可 JSON 序列化的记录
 */
export function toTimerRecord<T>(timer: Timer<T>): TimerRecord<T> {
  return {
    componentKey: timer.componentKey,
    data: timer.data,
  }
}

/**
 * @brief 持久化记录还原为运行时 Timer
 * @tparam T 数据类型
 * @param record 读取到的 TimerRecord
 * @returns 带有真实组件引用的运行时 Timer
 * @throws Error 注册表找不到对应 key
 */
export function fromTimerRecord<T>(record: TimerRecord<T>): Timer<T> {
  const entry = getTimerEntry(record.componentKey as TimerComponentKey)
  return {
    componentKey: record.componentKey,
    data: record.data,
    showComponent: entry.show,
    editComponent: entry.edit,
  }
}

/**
 * @brief 运行时 Match 转为持久化 MatchRecord
 * @param m 运行时赛事对象
 * @returns 可以保存、传输的纯数据结构
 */
export function matchToRecord(m: {
  id: string
  name: string
  desc: string
  proView: string
  conView: string
  timeline: Timer[]
}): MatchRecord {
  return {
    ...m,
    timeline: m.timeline.map(toTimerRecord),
  }
}

/**
 * @brief MatchRecord 还原为运行时赛事对象
 * @param r 持久化赛事记录
 * @returns  timeline 内已经查表注入组件引用的运行时对象
 */
export function matchFromRecord(r: MatchRecord): {
  id: string
  name: string
  desc: string
  proView: string
  conView: string
  timeline: Timer[]
} {
  return {
    ...r,
    timeline: r.timeline.map(fromTimerRecord),
  }
}
