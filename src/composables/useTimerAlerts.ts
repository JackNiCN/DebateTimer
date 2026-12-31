/**
 * @file useTimerAlerts.ts
 * @brief 监听计时器剩余时间，在跨越提醒阈值时播放提示音并计算边框闪烁状态
 * @details 第一次/第二次阈值触发提示音；进入第三次警戒后每秒播放秒针滴答；
 * 计时结束后播放长音，并让边框继续闪烁 5 秒。
 */
import { onScopeDispose, ref, watch, type Ref } from 'vue'
import type { AppSettings } from '@/types/settings'
import type { TimerRuntimeState, TimerStatus } from '@/types/timer'
import { playAlertSound, playTimeUpSound } from '@/utils/alertSound'

/** 计时结束后边框继续闪烁的时长（毫秒） */
const TIME_UP_FLASH_MS = 5000

/** 单个槽位已经触发过的提醒标记与计时状态快照 */
interface SlotAlertFlags {
  /** 是否已跨越第一次提醒阈值 */
  first: boolean
  /** 是否已跨越第二次提醒阈值 */
  second: boolean
  /** 是否已进入第三次警戒阈值 */
  third: boolean
  /** 上一次检测时是否处于运行状态 */
  running: boolean
  /** 上一次处理时槽位的状态，用于区分暂停后恢复与重新开始 */
  lastStatus: TimerStatus | null
  /** 第三次警戒期间上一次滴答所在的秒数（向上取整） */
  lastTickSecond: number | null
  /** 计时结束后边框闪烁的截止时间戳（毫秒），0 表示无 */
  flashUntil: number
}

/** 计时提醒组合式函数的入参 */
export interface UseTimerAlertsOptions {
  /** 当前环节的计时器运行时状态 */
  runtime: Ref<TimerRuntimeState | undefined>
  /** 当前环节标识（timeline 下标），用于区分不同环节的提醒状态 */
  stageKey: Ref<number>
  /** 应用设置（响应式对象） */
  settings: AppSettings
}

/**
 * @brief 计时提醒逻辑
 * @returns isWarningFlash 当前活跃计时器是否处于边框闪烁提醒状态
 */
export function useTimerAlerts(options: UseTimerAlertsOptions) {
  const { runtime, stageKey, settings } = options
  const isWarningFlash = ref(false)
  const states = new Map<string, SlotAlertFlags>()
  let flashTimer: ReturnType<typeof setTimeout> | null = null

  /** @brief 清除计时结束后的延时熄灭定时器 */
  function clearFlashTimer() {
    if (flashTimer !== null) {
      clearTimeout(flashTimer)
      flashTimer = null
    }
  }

  /** @brief 获取（或初始化）指定槽位的提醒标记 */
  function getFlags(key: string): SlotAlertFlags {
    let flags = states.get(key)
    if (!flags) {
      flags = {
        first: false,
        second: false,
        third: false,
        running: false,
        lastStatus: null,
        lastTickSecond: null,
        flashUntil: 0,
      }
      states.set(key, flags)
    }
    return flags
  }

  /**
   * @brief 评估当前提醒状态
   * @details 遍历各槽位，处理阈值提示、秒针滴答、结束长音与边框闪烁的延时熄灭。
   */
  function evaluate() {
    const state = runtime.value
    if (!state) {
      isWarningFlash.value = false
      clearFlashTimer()
      return
    }

    const alerts = settings.alerts
    const firstMs = alerts.firstThreshold * 1000
    const secondMs = alerts.secondThreshold * 1000
    const thirdMs = alerts.thirdThreshold * 1000

    state.slots.forEach((slot, index) => {
      const flags = getFlags(`${stageKey.value}:${index}`)

      // 重置或停止：清空提醒标记，不闪烁也不补播
      if (slot.status === 'idle' || slot.status === 'stopped') {
        flags.first = false
        flags.second = false
        flags.third = false
        flags.running = false
        flags.lastStatus = slot.status
        flags.lastTickSecond = null
        flags.flashUntil = 0
        return
      }

      if (slot.status === 'running') {
        const remaining = slot.remainingMs

        if (!flags.running) {
          // 刚进入运行状态：已在阈值内的仅记录标记，不补播提示音（恢复计时时同样不重复）
          const resumedFromPause = flags.lastStatus === 'paused'
          flags.first = remaining <= firstMs
          flags.second = remaining <= secondMs
          flags.third = remaining <= thirdMs
          flags.running = true
          if (!resumedFromPause) {
            flags.lastTickSecond = null
            flags.flashUntil = 0
          }
        }

        if (remaining > 0) {
          if (!flags.first && remaining <= firstMs) {
            flags.first = true
            playAlertSound(alerts.firstSound)
          }
          if (!flags.second && remaining <= secondMs) {
            flags.second = true
            playAlertSound(alerts.secondSound)
          }
          if (!flags.third && remaining <= thirdMs) {
            flags.third = true
          }

          // 第三次警戒区间内：每秒播放一次秒针滴答
          if (alerts.tickSound && thirdMs > 0 && remaining <= thirdMs) {
            const second = Math.ceil(remaining / 1000)
            if (flags.lastTickSecond !== second) {
              flags.lastTickSecond = second
              playAlertSound('tick')
            }
          }
        }

        flags.lastStatus = 'running'
        return
      }

      if (slot.status === 'finished') {
        const justFinished = flags.running
        flags.running = false
        flags.lastStatus = 'finished'
        if (justFinished) {
          flags.flashUntil = Date.now() + TIME_UP_FLASH_MS
          playTimeUpSound()
        }
        return
      }

      // paused：保留已有标记，避免恢复计时时重复提示
      flags.running = false
      flags.lastStatus = 'paused'
    })

    const activeIndex = state.activeIndex
    const activeSlot = state.slots[activeIndex]
    const activeFlags = getFlags(`${stageKey.value}:${activeIndex}`)
    const activeStatus = activeSlot?.status

    let flash = false
    let holdRemaining = 0
    if (alerts.borderFlash && alerts.thirdThreshold > 0 && activeFlags.third) {
      if (activeStatus === 'running' || activeStatus === 'paused') {
        flash = true
      } else if (activeStatus === 'finished') {
        holdRemaining = activeFlags.flashUntil - Date.now()
        flash = holdRemaining > 0
      }
    }

    isWarningFlash.value = flash
    clearFlashTimer()
    if (holdRemaining > 0) {
      // 计时结束后边框只闪烁 TIME_UP_FLASH_MS，到点后重新计算熄灭
      flashTimer = setTimeout(() => {
        flashTimer = null
        evaluate()
      }, holdRemaining + 25)
    }
  }

  watch(
    () => {
      const state = runtime.value
      const alerts = settings.alerts
      const slotSnapshot = state
        ? `${state.activeIndex}:${state.slots.map((slot) => `${slot.status}=${slot.remainingMs}`).join(',')}`
        : 'none'
      return `${stageKey.value}|${slotSnapshot}|${alerts.firstThreshold},${alerts.secondThreshold},${alerts.thirdThreshold},${alerts.borderFlash},${alerts.tickSound}`
    },
    evaluate,
    { flush: 'sync' },
  )

  onScopeDispose(clearFlashTimer)

  return { isWarningFlash }
}
