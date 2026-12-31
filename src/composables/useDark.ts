/**
 * @file useDark.ts
 * @brief 主题（浅色/深色/自动）管理
 * @details 通过 <html data-theme="..."> 驱动 tokens.css 切换配色；
 * 用户选择持久化到 localStorage，auto 模式跟随系统 prefers-color-scheme。
 */
import { computed, effectScope, ref, watch } from 'vue'

export type ThemeMode = 'light' | 'dark' | 'auto'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'debate-timer-theme'
const ATTRIBUTE = 'data-theme'

/**
 * @brief 读取本地保存的主题模式
 * @returns 合法的 ThemeMode，默认 auto
 */
function readStoredMode(): ThemeMode {
  if (typeof window === 'undefined') return 'auto'
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'light' || saved === 'dark' || saved === 'auto') return saved
  return 'auto'
}

/**
 * @brief 读取系统是否为深色偏好
 * @returns 系统当前是否处于深色模式（不支持 matchMedia 时返回 false）
 */
function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/**
 * @brief 将解析后的主题应用到 <html data-theme>
 * @param value 解析后的主题（light / dark）
 */
function applyTheme(value: ResolvedTheme) {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute(ATTRIBUTE, value)
}

const mode = ref<ThemeMode>(readStoredMode())
const systemDark = ref<boolean>(getSystemDark())

const theme = computed<ResolvedTheme>(() => {
  if (mode.value === 'auto') return systemDark.value ? 'dark' : 'light'
  return mode.value
})

const isDark = computed<boolean>(() => theme.value === 'dark')

/**
 * @brief 设置主题模式
 * @param next 目标主题模式
 */
function setMode(next: ThemeMode) {
  mode.value = next
}

/** @brief 在浅色与深色之间切换 */
function toggle() {
  mode.value = theme.value === 'dark' ? 'light' : 'dark'
}

const scope = effectScope(true)
scope.run(() => {
  watch(theme, (val) => applyTheme(val), { immediate: true })

  watch(
    mode,
    (val) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, val)
      }
    },
    { immediate: true },
  )

  if (typeof window !== 'undefined' && window.matchMedia) {
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    mql.addEventListener('change', (e) => {
      systemDark.value = e.matches
    })
  }
})

/**
 * @brief 主题管理入口
 * @returns 响应式主题状态与操作函数
 */
export function useDark() {
  return {
    /** 用户选择的主题模式：light / dark / auto */
    mode,
    /** 解析后的实际主题：light / dark */
    theme,
    /** 当前是否为深色主题 */
    isDark,
    /** 系统是否偏好深色 */
    systemDark,
    setMode,
    toggle,
  }
}
