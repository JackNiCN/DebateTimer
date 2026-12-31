/**
 * @file componentRegistry.ts
 * @brief 计时器组件全局注册表
 * @details 维护 componentKey -> {展示组件,编辑组件,组件名,说明,默认数据} 的映射；
 * 持久化只存字符串 key，加载时查表恢复组件引用
 */
import type { ShowComp, EditComp, TimerRecord } from '@/types/match'

import NoTimerShow from '@/components/timer/NoTimerShow.vue'
import NoTimerEdit from '@/components/timer/NoTimerEdit.vue'
import SingleTimerShow from '@/components/timer/SingleTimerShow.vue'
import SingleTimerEdit from '@/components/timer/SingleTimerEdit.vue'
import DoubleTimerShow from '@/components/timer/DoubleTimerShow.vue'
import DoubleTimerEdit from '@/components/timer/DoubleTimerEdit.vue'
import type { DoubleTimerData, NoTimerData, SingleTimerData } from '@/types/timer'

/** 注册表条目结构（含展示/编辑组件与界面元信息） */
interface RegistryEntry {
  /** 展示组件 */
  show: ShowComp
  /** 编辑组件 */
  edit: EditComp
  /** 界面展示名称 */
  label: string
  /** 界面展示说明 */
  description: string
  /** 创建组件默认数据 */
  createDefaultData: () => unknown
}

/**
 * @brief 计时器组件注册表
 * @details componentKey -> { 展示组件, 编辑组件, 名称, 说明, 默认数据工厂 }
 */
export const timerRegistry = {
  noTimer: {
    show: NoTimerShow,
    edit: NoTimerEdit,
    label: '文字环节',
    description: '只展示标题与副标题，不参与计时',
    createDefaultData: (): NoTimerData => ({
      title: '文字环节',
      subtitle: '点击展开编辑内容',
    }),
  },
  singleTimer: {
    show: SingleTimerShow,
    edit: SingleTimerEdit,
    label: '单方计时',
    description: '一个大号数码管计时器，适合立论、质询等单人环节',
    createDefaultData: (): SingleTimerData => ({
      title: '单方计时',
      duration: 180,
    }),
  },
  doubleTimer: {
    show: DoubleTimerShow,
    edit: DoubleTimerEdit,
    label: '双方计时',
    description: '正反双方并排计时，支持一键切换发言方',
    createDefaultData: (): DoubleTimerData => ({
      title: '双方计时',
      proLabel: '正方',
      proDuration: 240,
      conLabel: '反方',
      conDuration: 240,
    }),
  },
} as const satisfies Record<string, RegistryEntry>

/** 合法计时器组件 key 的联合类型 */
export type TimerComponentKey = keyof typeof timerRegistry

/**
 * @brief 根据 key 获取注册表条目
 * @param key 组件注册标识
 * @returns 对应的展示、编辑组件对象及组件元信息
 * @throws Error 当 key 不存在时抛出异常
 */
export function getTimerEntry(key: TimerComponentKey): RegistryEntry {
  const entry = timerRegistry[key] as RegistryEntry | undefined
  if (!entry) {
    throw new Error(`Unknown timer component key: ${key}`)
  }
  return entry
}

/**
 * @brief 按注册表元信息创建一个新的计时器记录
 * @param key 组件注册标识
 * @returns 带默认数据的 TimerRecord
 */
export function createTimerRecord(key: TimerComponentKey): TimerRecord {
  const entry = getTimerEntry(key)
  return {
    componentKey: key,
    data: entry.createDefaultData(),
  }
}

/**
 * @brief 获取全部已注册组件列表，供组件选择/拖拽面板使用
 * @returns 组件元信息数组，顺序与注册表定义一致
 */
export function getRegisteredComponents(): Array<{
  key: TimerComponentKey
  label: string
  description: string
  show: ShowComp
  edit: EditComp
  createDefaultData: () => unknown
}> {
  return (Object.keys(timerRegistry) as TimerComponentKey[]).map((key) => {
    const entry = getTimerEntry(key)
    return {
      key,
      label: entry.label,
      description: entry.description,
      show: entry.show,
      edit: entry.edit,
      createDefaultData: entry.createDefaultData,
    }
  })
}
