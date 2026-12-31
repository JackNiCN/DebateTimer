/**
 * @file useTimerHotkeys.ts
 * @brief 在计时页面监听全局键盘事件，触发用户录制的快捷键操作
 */
import { onBeforeUnmount, onMounted } from 'vue'
import type { HotkeyAction } from '@/types/settings'
import { useSettings } from '@/composables/useSettings'
import { comboFromEvent, isEditableTarget } from '@/utils/settings'

/**
 * @brief 注册计时页面的全局快捷键监听
 * @param dispatch 命中快捷键时的操作回调
 * @details 挂载时监听 window 的 keydown，卸载时自动移除；长按、输入法组合、
 * 输入框聚焦以及已阻止默认事件的情况都会被忽略。
 */
export function useTimerHotkeys(dispatch: (action: HotkeyAction) => void) {
  const { settings } = useSettings()

  /**
   * @brief 键盘按下处理：匹配录制好的组合键并分发动作
   * @param event 键盘事件
   */
  function onKeydown(event: KeyboardEvent) {
    // 长按重复触发、输入法组合中、已被其他逻辑处理的按键均忽略
    if (event.repeat || event.isComposing || event.defaultPrevented) return
    if (isEditableTarget(event.target)) return

    const combo = comboFromEvent(event)
    if (!combo) return

    const entries = Object.entries(settings.hotkeys) as Array<[HotkeyAction, string]>
    const matched = entries.find(([, value]) => value !== '' && value === combo)
    if (!matched) return

    event.preventDefault()
    dispatch(matched[0])
  }

  onMounted(() => window.addEventListener('keydown', onKeydown))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
}
