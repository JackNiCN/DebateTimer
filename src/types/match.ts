/**
 * @file match.ts
 * @brief 赛事与计时器记录类型定义
 * @details MatchRecord 是唯一的可序列化持久化结构；
 * Timer/TimerRecord 区分「运行时（含组件引用）」与「持久化（仅字符串 key + 数据）」。
 */
import type { Component } from 'vue'

/**
 * @brief 展示组件契约：接收 prop model，计时类组件额外接收可选 runtime
 */
export type ShowComp = Component

/**
 * @brief 编辑组件契约：接收 prop model，emit update
 */
export type EditComp = Component

/**
 * @brief 持久化用的计时器记录
 * @tparam T 计时器携带的数据类型
 */
export interface TimerRecord<T = unknown> {
  /** 组件注册标识（对应 componentRegistry 的 key） */
  componentKey: string
  /** 组件专属的持久化数据 */
  data: T
}

/**
 * @brief 运行时计时器对象
 * @tparam T 计时器携带的数据类型
 * @details 查表还原后得到，持有真实组件引用，用于 <component :is> 动态渲染
 */
export interface Timer<T = unknown> {
  /** 组件注册标识 */
  componentKey: string
  /** 组件专属数据 */
  data: T
  /** 展示组件 */
  showComponent: ShowComp
  /** 编辑组件 */
  editComponent: EditComp
}

/**
 * @brief 可序列化的完整赛事记录
 */
export interface MatchRecord {
  /** 比赛唯一标识（32 位十六进制字符串） */
  id: string
  /** 比赛名称 */
  name: string
  /** 比赛描述 */
  desc: string
  /** 正方辩题 */
  proView: string
  /** 反方辩题 */
  conView: string
  /** 比赛流程环节列表 */
  timeline: TimerRecord[]
}
