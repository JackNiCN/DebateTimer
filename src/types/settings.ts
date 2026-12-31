/**
 * @file settings.ts
 * @brief 应用偏好设置类型定义（快捷键与时间提醒）
 */

/** 可由快捷键触发的计时器操作 */
export type HotkeyAction = 'toggle' | 'stop' | 'reset' | 'switchParty' | 'prevTimer' | 'nextTimer'

/** 每个操作对应的快捷键组合，空字符串表示未设置 */
export type HotkeyConfig = Record<HotkeyAction, string>

/** 可选的 WebAudio 提示音 */
export type AlertSoundId = 'beep' | 'double-beep' | 'chime' | 'bell' | 'tick' | 'none'

/** 时间提醒配置 */
export interface TimerAlertSettings {
  /** 第一次提醒阈值（剩余秒数） */
  firstThreshold: number
  /** 第一次提醒使用的声音 */
  firstSound: AlertSoundId
  /** 第二次提醒阈值（剩余秒数） */
  secondThreshold: number
  /** 第二次提醒使用的声音 */
  secondSound: AlertSoundId
  /** 第三次警戒阈值（剩余秒数），到达后页面边框闪烁 */
  thirdThreshold: number
  /** 是否开启第三次警戒的边框闪烁 */
  borderFlash: boolean
  /** 第三次警戒期间是否每秒播放秒针滴答声 */
  tickSound: boolean
}

/** 应用全部偏好设置 */
export interface AppSettings {
  /** 快捷键配置 */
  hotkeys: HotkeyConfig
  /** 时间提醒配置 */
  alerts: TimerAlertSettings
}
