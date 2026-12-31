/**
 * @file settings.ts
 * @brief 偏好设置的默认值、本地持久化与快捷键组合格式化工具
 */
import type {
  AlertSoundId,
  AppSettings,
  HotkeyAction,
  HotkeyConfig,
  TimerAlertSettings,
} from '@/types/settings'

/** localStorage 存储键名 */
const STORAGE_KEY = 'debate_timer_settings'

/** 阈值允许的最小/最大秒数 */
export const THRESHOLD_MIN = 1
export const THRESHOLD_MAX = 5999

/** 快捷键动作元信息（同时决定界面展示顺序） */
export const HOTKEY_ACTIONS: ReadonlyArray<{
  action: HotkeyAction
  label: string
  description: string
}> = [
  {
    action: 'toggle',
    label: '开始 / 暂停',
    description: '计时中按下则暂停，否则开始或继续当前计时',
  },
  { action: 'stop', label: '停止', description: '结束当前计时并清零' },
  { action: 'reset', label: '重置', description: '恢复当前环节的初始时长' },
  { action: 'switchParty', label: '切换发言方', description: '双计时器中切换正反方发言' },
  { action: 'prevTimer', label: '上一环节', description: '切换到流程中的上一个环节' },
  { action: 'nextTimer', label: '下一环节', description: '切换到流程中的下一个环节' },
]

/** 提示音选项元信息 */
export const SOUND_OPTIONS: ReadonlyArray<{
  id: AlertSoundId
  label: string
  description: string
}> = [
  { id: 'beep', label: '单声提示', description: '短促的单音' },
  { id: 'double-beep', label: '双声提示', description: '两声连续短音' },
  { id: 'chime', label: '叮咚', description: '两音上行，柔和清晰' },
  { id: 'bell', label: '铃音', description: '较长的钟铃声' },
  { id: 'tick', label: '滴答', description: '很轻的短音' },
  { id: 'none', label: '静音', description: '不播放声音' },
]

/** 默认快捷键 */
export const DEFAULT_HOTKEYS: HotkeyConfig = {
  toggle: 'Space',
  stop: 'S',
  reset: 'R',
  switchParty: 'X',
  prevTimer: '←',
  nextTimer: '→',
}

/** 默认时间提醒 */
export const DEFAULT_ALERTS: TimerAlertSettings = {
  firstThreshold: 60,
  firstSound: 'chime',
  secondThreshold: 30,
  secondSound: 'double-beep',
  thirdThreshold: 10,
  borderFlash: true,
  tickSound: true,
}

/** 修饰键标记：组合键以固定顺序拼接，最后一段必须是主键 */
const MODIFIER_TOKENS = new Set(['Ctrl', 'Alt', 'Shift', 'Meta'])
const MODIFIER_CODES = new Set([
  'ControlLeft',
  'ControlRight',
  'ShiftLeft',
  'ShiftRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
  'CapsLock',
])

/** 指定组合键的修饰键与主键分隔符 */
const COMBO_SEPARATOR = '+'

/** @brief 创建一份默认快捷键配置的副本 */
export function createDefaultHotkeys(): HotkeyConfig {
  return { ...DEFAULT_HOTKEYS }
}

/** @brief 创建一份默认时间提醒配置的副本 */
export function createDefaultAlerts(): TimerAlertSettings {
  return { ...DEFAULT_ALERTS }
}

/** @brief 创建一份完整的默认设置 */
export function createDefaultSettings(): AppSettings {
  return {
    hotkeys: createDefaultHotkeys(),
    alerts: createDefaultAlerts(),
  }
}

/**
 * @brief 将 KeyboardEvent.code 转成便于展示的主键名称
 * @param code 事件物理键码
 * @returns 不含分隔符的主键标记
 */
function keyToken(code: string): string {
  if (code.startsWith('Key') && code.length === 4) return code.slice(3)
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5)
  if (code.startsWith('Numpad')) return `Num${code.slice(6)}`
  if (/^F\d{1,2}$/.test(code)) return code

  const map: Record<string, string> = {
    Space: 'Space',
    Enter: 'Enter',
    NumpadEnter: 'NumEnter',
    Escape: 'Esc',
    Backspace: 'Backspace',
    Tab: 'Tab',
    Delete: 'Delete',
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    Home: 'Home',
    End: 'End',
    PageUp: 'PgUp',
    PageDown: 'PgDn',
    Insert: 'Ins',
    Comma: ',',
    Period: '.',
    Slash: '/',
    Semicolon: ';',
    Quote: "'",
    BracketLeft: '[',
    BracketRight: ']',
    Backslash: '\\',
    Minus: '-',
    Equal: '=',
    Backquote: '`',
    NumpadAdd: 'NumAdd',
    NumpadSubtract: 'NumSub',
    NumpadMultiply: 'NumMul',
    NumpadDivide: 'NumDiv',
    NumpadDecimal: 'NumDot',
  }
  return map[code] ?? code
}

/**
 * @brief 将键盘事件转换为规范化的快捷键组合字符串
 * @param event 键盘事件
 * @returns 组合键字符串；仅按修饰键或无法识别时返回 null
 */
export function comboFromEvent(event: KeyboardEvent): string | null {
  const modifiers: string[] = []
  if (event.ctrlKey) modifiers.push('Ctrl')
  if (event.altKey) modifiers.push('Alt')
  if (event.shiftKey) modifiers.push('Shift')
  if (event.metaKey) modifiers.push('Meta')

  const code = event.code || ''
  if (!code || MODIFIER_CODES.has(code)) return null
  const token = keyToken(code)
  if (!token) return null
  return [...modifiers, token].join(COMBO_SEPARATOR)
}

/**
 * @brief 校验组合键字符串是否合法
 * @param combo 待校验的组合键字符串
 * @returns 是否为由合法主键组成的组合键
 */
export function isValidCombo(combo: string): boolean {
  if (typeof combo !== 'string' || combo.length === 0) return false
  if (/\s/.test(combo)) return false
  const parts = combo.split(COMBO_SEPARATOR)
  if (parts.some((part) => part.length === 0)) return false
  const last = parts[parts.length - 1]!
  return !MODIFIER_TOKENS.has(last)
}

/**
 * @brief 将组合键拆成展示片段
 * @param combo 组合键字符串，如 "Ctrl+Shift+S"
 * @returns 拆分后的键名片段，如 ["Ctrl", "Shift", "S"]
 */
export function hotkeyParts(combo: string): string[] {
  if (!combo) return []
  return combo.split(COMBO_SEPARATOR)
}

/**
 * @brief 组合键的可读文本形式
 * @param combo 组合键字符串
 * @returns 以 " + " 连接的展示文本
 */
export function formatCombo(combo: string): string {
  return hotkeyParts(combo).join(' + ')
}

/**
 * @brief 判断事件目标是否处于文本输入状态
 * @param target 键盘事件的目标元素
 * @returns 目标为输入框、文本域、下拉框或可编辑区域时返回 true
 * @details 在输入框中输入时不应拦截快捷键
 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

/**
 * @brief 将阈值限制在合法范围内的整数
 * @param value 原始输入值
 * @param fallback 非法输入时使用的默认值
 * @returns 合法的阈值秒数
 */
function sanitizeThreshold(value: unknown, fallback: number): number {
  const num = Number(value)
  if (!Number.isFinite(num)) return fallback
  return Math.min(THRESHOLD_MAX, Math.max(THRESHOLD_MIN, Math.round(num)))
}

/**
 * @brief 校验提示音标识是否合法
 * @param value 原始输入值
 * @param fallback 非法输入时使用的默认值
 * @returns 合法的提示音标识
 */
function sanitizeSound(value: unknown, fallback: AlertSoundId): AlertSoundId {
  return SOUND_OPTIONS.some((option) => option.id === value) ? (value as AlertSoundId) : fallback
}

/**
 * @brief 判断未知值是否为普通对象
 * @param value 待判定值
 * @returns 是否为非空对象
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/**
 * @brief 对任意读入数据做校验与补全，确保得到合法的 AppSettings
 * @param raw 从存储或外部读入的未知数据
 * @returns 校验补全后的设置对象
 * @details 快捷键会去除重复组合；阈值会限制在允许范围内；提示音非法时回退默认值。
 */
export function sanitizeSettings(raw: unknown): AppSettings {
  const defaults = createDefaultSettings()
  if (!isRecord(raw)) return defaults

  const hotkeys = createDefaultHotkeys()
  const rawHotkeys = isRecord(raw.hotkeys) ? raw.hotkeys : {}
  const used = new Set<string>()
  for (const { action } of HOTKEY_ACTIONS) {
    const value = rawHotkeys[action]
    if (value === undefined) {
      if (used.has(hotkeys[action])) hotkeys[action] = ''
      else if (hotkeys[action]) used.add(hotkeys[action])
      continue
    }
    if (typeof value !== 'string' || value === '') {
      hotkeys[action] = ''
      continue
    }
    const combo = value.trim()
    if (!isValidCombo(combo) || used.has(combo)) {
      hotkeys[action] = ''
      continue
    }
    hotkeys[action] = combo
    used.add(combo)
  }

  const rawAlerts = isRecord(raw.alerts) ? raw.alerts : {}
  const alerts: TimerAlertSettings = {
    firstThreshold: sanitizeThreshold(rawAlerts.firstThreshold, defaults.alerts.firstThreshold),
    firstSound: sanitizeSound(rawAlerts.firstSound, defaults.alerts.firstSound),
    secondThreshold: sanitizeThreshold(rawAlerts.secondThreshold, defaults.alerts.secondThreshold),
    secondSound: sanitizeSound(rawAlerts.secondSound, defaults.alerts.secondSound),
    thirdThreshold: sanitizeThreshold(rawAlerts.thirdThreshold, defaults.alerts.thirdThreshold),
    borderFlash:
      typeof rawAlerts.borderFlash === 'boolean'
        ? rawAlerts.borderFlash
        : defaults.alerts.borderFlash,
    tickSound:
      typeof rawAlerts.tickSound === 'boolean' ? rawAlerts.tickSound : defaults.alerts.tickSound,
  }

  return { hotkeys, alerts }
}

/**
 * @brief 从 localStorage 读取设置
 * @returns 合法设置；不存在、解析失败或损坏时返回默认值
 */
export function loadSettings(): AppSettings {
  if (typeof window === 'undefined') return createDefaultSettings()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultSettings()
    return sanitizeSettings(JSON.parse(raw))
  } catch {
    return createDefaultSettings()
  }
}

/**
 * @brief 将设置写回 localStorage
 * @param settings 待保存的设置对象
 * @details 存储不可用（无痕模式/配额已满）时静默忽略，仅保留内存状态。
 */
export function saveSettings(settings: AppSettings): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // 存储不可用（无痕模式/配额已满）时忽略，仅保留内存状态
  }
}
