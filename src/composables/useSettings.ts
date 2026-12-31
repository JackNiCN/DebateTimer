/**
 * @file useSettings.ts
 * @brief 应用偏好设置的响应式单例，修改后自动写入 localStorage
 */
import { reactive, watch } from 'vue'
import type { AppSettings, HotkeyAction, TimerAlertSettings } from '@/types/settings'
import {
  createDefaultAlerts,
  createDefaultHotkeys,
  loadSettings,
  saveSettings,
} from '@/utils/settings'

/** 全局唯一的响应式设置对象，初始值读取自 localStorage */
const state = reactive<AppSettings>(loadSettings())

if (typeof window !== 'undefined') {
  watch(state, () => saveSettings(state), { deep: true })
}

/**
 * @brief 偏好设置的响应式单例访问入口
 * @returns 响应式 settings 及操作函数
 */
export function useSettings() {
  /**
   * @brief 设置指定操作的快捷键组合
   * @param action 操作
   * @param combo 规范化后的组合键字符串
   */
  function setHotkey(action: HotkeyAction, combo: string) {
    state.hotkeys[action] = combo
  }

  /**
   * @brief 清除指定操作的快捷键
   * @param action 操作
   */
  function clearHotkey(action: HotkeyAction) {
    state.hotkeys[action] = ''
  }

  /**
   * @brief 恢复全部默认快捷键
   */
  function resetHotkeys() {
    Object.assign(state.hotkeys, createDefaultHotkeys())
  }

  /**
   * @brief 局部更新时间提醒设置
   * @param patch 待更新的字段
   */
  function updateAlerts(patch: Partial<TimerAlertSettings>) {
    Object.assign(state.alerts, patch)
  }

  /**
   * @brief 恢复默认时间提醒设置
   */
  function resetAlerts() {
    Object.assign(state.alerts, createDefaultAlerts())
  }

  return {
    settings: state,
    setHotkey,
    clearHotkey,
    resetHotkeys,
    updateAlerts,
    resetAlerts,
  }
}
