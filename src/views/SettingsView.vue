<script setup lang="ts">
/**
 * @file SettingsView.vue
 * @brief 设置页面
 * @details 快捷键录制（6 个操作，冲突转移/清除/恢复默认）与时间提醒配置
 * （三次阈值、两种提示音选择与试听、秒针滴答与边框闪烁开关），修改即时持久化。
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { AlertSoundId, HotkeyAction } from '@/types/settings'
import {
  HOTKEY_ACTIONS,
  SOUND_OPTIONS,
  THRESHOLD_MAX,
  THRESHOLD_MIN,
  comboFromEvent,
  formatCombo,
  hotkeyParts,
} from '@/utils/settings'
import { useSettings } from '@/composables/useSettings'
import { ensureAudioUnlocked, playAlertSound } from '@/utils/alertSound'

type ThresholdKey = 'firstThreshold' | 'secondThreshold' | 'thirdThreshold'

const { settings, setHotkey, clearHotkey, resetHotkeys, resetAlerts } = useSettings()

/** 正在录制快捷键的操作 */
const recordingAction = ref<HotkeyAction | null>(null)
/** 轻提示文本 */
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

/**
 * @brief 显示临时提示，2.8 秒后自动消失
 * @param message 提示文本
 */
function pushNotice(message: string) {
  toast.value = message
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = ''
  }, 2800)
}

/**
 * @brief 获取快捷键动作的中文名称
 * @param action 快捷键动作
 * @returns 中文名称；未知动作回退为原始标识
 */
function actionLabel(action: HotkeyAction): string {
  return HOTKEY_ACTIONS.find((item) => item.action === action)?.label ?? action
}

/**
 * @brief 开始或取消录制某操作的快捷键
 * @param action 目标操作；再次点击同一操作则取消录制
 */
function startRecording(action: HotkeyAction) {
  recordingAction.value = recordingAction.value === action ? null : action
}

/**
 * @brief 录制状态下的键盘事件处理：Esc 取消、Backspace/Delete 清除、其余录为新组合键
 * @param event 键盘事件
 * @details 若新组合键与其他操作冲突，会自动清除另一操作上的同一快捷键。
 */
function onRecorderKeydown(event: KeyboardEvent) {
  const action = recordingAction.value
  if (!action) return

  event.preventDefault()
  event.stopPropagation()

  const noModifiers = !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey

  if (event.code === 'Escape' && noModifiers) {
    recordingAction.value = null
    pushNotice('已取消录制')
    return
  }

  if ((event.code === 'Backspace' || event.code === 'Delete') && noModifiers) {
    clearHotkey(action)
    recordingAction.value = null
    pushNotice(`已清除「${actionLabel(action)}」的快捷键`)
    return
  }

  const combo = comboFromEvent(event)
  if (!combo) {
    pushNotice('请继续按下主键，快捷键不能只有修饰键')
    return
  }

  const conflict = HOTKEY_ACTIONS.find(
    (item) => item.action !== action && settings.hotkeys[item.action] === combo,
  )
  setHotkey(action, combo)
  recordingAction.value = null

  if (conflict) {
    clearHotkey(conflict.action)
    pushNotice(
      `「${actionLabel(action)}」设为 ${formatCombo(combo)}，已移除「${actionLabel(conflict.action)}」上的同一快捷键`,
    )
  } else {
    pushNotice(`「${actionLabel(action)}」已设为 ${formatCombo(combo)}`)
  }
}

watch(recordingAction, (value) => {
  if (value) window.addEventListener('keydown', onRecorderKeydown, true)
  else window.removeEventListener('keydown', onRecorderKeydown, true)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onRecorderKeydown, true)
  if (toastTimer) clearTimeout(toastTimer)
})

/** @brief 恢复默认快捷键并给出提示 */
function handleResetHotkeys() {
  recordingAction.value = null
  resetHotkeys()
  pushNotice('已恢复默认快捷键')
}

/**
 * @brief 校验并写回阈值输入
 * @param key 阈值字段名
 * @param event 输入事件
 * @details 非法输入回退为原值，数值会限制在允许范围内并四舍五入。
 */
function onThresholdChange(key: ThresholdKey, event: Event) {
  const input = event.target as HTMLInputElement
  const parsed = Number(input.value)
  if (!Number.isFinite(parsed)) {
    input.value = String(settings.alerts[key])
    return
  }
  const next = Math.min(THRESHOLD_MAX, Math.max(THRESHOLD_MIN, Math.round(parsed)))
  settings.alerts[key] = next
  input.value = String(next)
}

/**
 * @brief 试听所选提示音
 * @param id 提示音标识；none 时忽略
 */
function previewSound(id: AlertSoundId) {
  if (id === 'none') return
  ensureAudioUnlocked()
  playAlertSound(id)
}

/** 阈值顺序校验提示：三次阈值必须严格递减 */
const thresholdOrderWarning = computed(() => {
  const { firstThreshold, secondThreshold, thirdThreshold } = settings.alerts
  if (firstThreshold > secondThreshold && secondThreshold > thirdThreshold) return ''
  return `提醒时间需依次递减（第一次 > 第二次 > 第三次），当前为 ${firstThreshold} / ${secondThreshold} / ${thirdThreshold} 秒。`
})

/** @brief 恢复默认时间提醒设置并给出提示 */
function handleResetAlerts() {
  resetAlerts()
  pushNotice('已恢复默认时间提醒')
}
</script>

<template>
  <div class="page settings-page">
    <header class="page-heading">
      <span class="eyebrow"><span></span> PREFERENCES</span>
      <h1>设置</h1>
      <p>录制快捷键、设置时间提醒。修改会自动保存在本机浏览器中。</p>
    </header>

    <section class="settings-card">
      <div class="card-heading">
        <div class="card-icon" aria-hidden="true">⌨</div>
        <div>
          <h2>快捷键</h2>
          <p>在计时页面按下即可控制计时器</p>
        </div>
        <button type="button" class="text-btn card-action" @click="handleResetHotkeys">
          恢复默认
        </button>
      </div>

      <div v-for="item in HOTKEY_ACTIONS" :key="item.action" class="setting-row">
        <div class="setting-copy">
          <strong>{{ item.label }}</strong>
          <span>{{ item.description }}</span>
        </div>
        <div class="hotkey-control">
          <button
            type="button"
            class="recorder"
            :class="{
              'is-recording': recordingAction === item.action,
              'is-empty': !settings.hotkeys[item.action],
            }"
            :aria-label="`录制「${item.label}」的快捷键`"
            :aria-pressed="recordingAction === item.action"
            @click="startRecording(item.action)"
          >
            <template v-if="recordingAction === item.action">请按下快捷键…</template>
            <template v-else-if="settings.hotkeys[item.action]">
              <kbd v-for="part in hotkeyParts(settings.hotkeys[item.action])" :key="part">{{
                part
              }}</kbd>
            </template>
            <template v-else>未设置</template>
          </button>
          <button
            type="button"
            class="text-btn"
            :disabled="!settings.hotkeys[item.action]"
            @click="clearHotkey(item.action)"
          >
            清除
          </button>
        </div>
      </div>

      <div class="card-footnote">
        点击右侧按钮后按下想要的组合键即可录制；按 <kbd>Esc</kbd> 取消，按
        <kbd>Backspace</kbd> 清除。
        单个按键（如空格、字母）也可以使用，但页面处于输入框时不会触发快捷键。请避免使用浏览器或系统占用的组合键（如
        Ctrl+W、Win 键）。
      </div>
    </section>

    <section class="settings-card">
      <div class="card-heading">
        <div class="card-icon secondary" aria-hidden="true">◷</div>
        <div>
          <h2>时间提醒</h2>
          <p>剩余时间不足时播放提示音，到达警戒时间时边框闪烁</p>
        </div>
        <button type="button" class="text-btn card-action" @click="handleResetAlerts">
          恢复默认
        </button>
      </div>

      <div class="alert-grid">
        <div class="alert-column">
          <div class="alert-head">
            <strong>第一次提醒</strong>
            <span>剩余时间不足该秒数时提示</span>
          </div>
          <label class="field">
            <span class="field-label">剩余秒数</span>
            <input
              type="number"
              inputmode="numeric"
              :min="THRESHOLD_MIN"
              :max="THRESHOLD_MAX"
              step="1"
              :value="settings.alerts.firstThreshold"
              aria-label="第一次提醒的剩余秒数"
              @change="onThresholdChange('firstThreshold', $event)"
            />
          </label>
          <label class="field">
            <span class="field-label">提示音</span>
            <div class="sound-field">
              <select v-model="settings.alerts.firstSound" aria-label="第一次提醒的提示音">
                <option v-for="sound in SOUND_OPTIONS" :key="sound.id" :value="sound.id">
                  {{ sound.label }}
                </option>
              </select>
              <button
                type="button"
                class="text-btn"
                :disabled="settings.alerts.firstSound === 'none'"
                @click="previewSound(settings.alerts.firstSound)"
              >
                试听
              </button>
            </div>
          </label>
        </div>

        <div class="alert-column">
          <div class="alert-head">
            <strong>第二次提醒</strong>
            <span>剩余时间不足该秒数时提示</span>
          </div>
          <label class="field">
            <span class="field-label">剩余秒数</span>
            <input
              type="number"
              inputmode="numeric"
              :min="THRESHOLD_MIN"
              :max="THRESHOLD_MAX"
              step="1"
              :value="settings.alerts.secondThreshold"
              aria-label="第二次提醒的剩余秒数"
              @change="onThresholdChange('secondThreshold', $event)"
            />
          </label>
          <label class="field">
            <span class="field-label">提示音</span>
            <div class="sound-field">
              <select v-model="settings.alerts.secondSound" aria-label="第二次提醒的提示音">
                <option v-for="sound in SOUND_OPTIONS" :key="sound.id" :value="sound.id">
                  {{ sound.label }}
                </option>
              </select>
              <button
                type="button"
                class="text-btn"
                :disabled="settings.alerts.secondSound === 'none'"
                @click="previewSound(settings.alerts.secondSound)"
              >
                试听
              </button>
            </div>
          </label>
        </div>

        <div class="alert-column">
          <div class="alert-head">
            <strong>第三次警戒</strong>
            <span>到达后页面边框闪烁</span>
          </div>
          <label class="field">
            <span class="field-label">剩余秒数</span>
            <input
              type="number"
              inputmode="numeric"
              :min="THRESHOLD_MIN"
              :max="THRESHOLD_MAX"
              step="1"
              :value="settings.alerts.thirdThreshold"
              aria-label="第三次警戒的剩余秒数"
              @change="onThresholdChange('thirdThreshold', $event)"
            />
          </label>
          <label class="field toggle-field">
            <span class="field-label">边框闪烁</span>
            <span class="toggle">
              <input v-model="settings.alerts.borderFlash" type="checkbox" />
              <span>到达警戒时间时，页面四周泛出警告色并闪烁</span>
            </span>
          </label>
          <label class="field toggle-field">
            <span class="field-label">秒针滴答</span>
            <span class="toggle">
              <input v-model="settings.alerts.tickSound" type="checkbox" />
              <span>最后该秒数内每秒响一次“滴答”，像秒针走动</span>
            </span>
          </label>
        </div>
      </div>

      <div v-if="thresholdOrderWarning" class="inline-warning" role="status">
        {{ thresholdOrderWarning }}
      </div>
      <div class="card-footnote">
        提示音由 WebAudio 在本地实时合成，不会请求外部音频文件。计时器开始后才会触发提醒；
        计时结束后会播放一段长音，并让边框继续闪烁 5 秒；重置或停止计时后提醒标记会一并清除。
      </div>
    </section>

    <Transition name="toast">
      <div v-if="toast" class="toast" role="status" aria-live="polite">{{ toast }}</div>
    </Transition>
  </div>
</template>

<style scoped>
.page {
  display: grid;
  gap: 24px;
}

.page-heading {
  display: grid;
  justify-items: start;
  gap: 10px;
  margin-bottom: 4px;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--primary-strong);
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0.14em;
}

.eyebrow > span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}

h1,
h2,
p {
  margin: 0;
}

.page-heading h1 {
  font-family: Georgia, 'Songti SC', 'SimSun', serif;
  font-size: clamp(32px, 4vw, 42px);
  font-weight: 500;
  letter-spacing: -0.04em;
}

.page-heading p {
  color: var(--text-muted);
  font-size: 13px;
}

.settings-card {
  padding: 22px 24px 13px;
  border: 1px solid var(--border);
  border-radius: 15px;
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.card-heading {
  display: flex;
  align-items: center;
  gap: 13px;
  padding-bottom: 17px;
}

.card-icon {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 12px;
  background: var(--primary-soft);
  color: var(--primary-strong);
  font-size: 19px;
}

.card-icon.secondary {
  background: var(--surface-2);
  color: var(--accent);
}

.card-heading h2 {
  font-size: 14px;
  font-weight: 650;
}

.card-heading p {
  margin-top: 4px;
  color: var(--text-subtle);
  font-size: 10px;
}

.card-action {
  margin-left: auto;
  flex: 0 0 auto;
}

.setting-row {
  display: flex;
  min-height: 62px;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border-top: 1px solid var(--border);
}

.setting-copy {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.setting-copy strong {
  font-size: 12px;
  font-weight: 600;
}

.setting-copy span {
  color: var(--text-subtle);
  font-size: 10px;
}

.hotkey-control {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
}

.recorder {
  display: inline-flex;
  min-width: 128px;
  min-height: 34px;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 5px 10px;
  border: 1px solid var(--control-border);
  border-radius: 8px;
  background: var(--control-bg);
  color: var(--text);
  font-size: 11px;
  cursor: pointer;
  transition:
    border-color 150ms ease,
    background-color 150ms ease,
    color 150ms ease;
}

.recorder:hover {
  border-color: var(--control-border-hover);
  background: var(--surface-2);
}

.recorder.is-empty {
  color: var(--text-subtle);
}

.recorder.is-recording {
  border-color: var(--primary);
  background: var(--primary-soft);
  color: var(--primary-strong);
  animation: recorder-pulse 1.1s ease-in-out infinite;
}

@keyframes recorder-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--primary) 35%, transparent);
  }

  50% {
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--primary) 0%, transparent);
  }
}

.recorder kbd,
.card-footnote kbd {
  display: inline-block;
  min-width: 20px;
  padding: 2px 5px;
  border: 1px solid var(--control-border);
  border-bottom-width: 2px;
  border-radius: 5px;
  background: var(--control-bg);
  color: var(--text);
  font-family: inherit;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
}

.text-btn {
  padding: 4px 6px;
  border: none;
  background: none;
  color: var(--primary-strong);
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  border-radius: 6px;
}

.text-btn:hover {
  background: var(--primary-soft);
}

.text-btn:disabled {
  background: none;
  color: var(--text-subtle);
  opacity: 0.6;
  cursor: not-allowed;
}

.alert-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  padding-top: 4px;
  border-top: 1px solid var(--border);
}

.alert-column {
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 16px 0 18px;
}

.alert-column + .alert-column {
  padding-left: 14px;
  border-left: 1px solid var(--border);
}

.alert-head {
  display: grid;
  gap: 4px;
}

.alert-head strong {
  font-size: 12px;
  font-weight: 650;
}

.alert-head span {
  color: var(--text-subtle);
  font-size: 10px;
}

.field {
  display: grid;
  gap: 6px;
}

.field-label {
  color: var(--text-muted);
  font-size: 10px;
  font-weight: 600;
}

.field input[type='number'],
.field select {
  width: 100%;
  min-height: 34px;
  padding: 6px 9px;
  border: 1px solid var(--control-border);
  border-radius: 8px;
  background: var(--control-bg);
  color: var(--text);
  font-size: 12px;
}

.field input[type='number']:focus,
.field select:focus {
  outline: none;
  border-color: var(--control-focus);
  box-shadow: 0 0 0 3px var(--control-ring);
}

.sound-field {
  display: flex;
  align-items: center;
  gap: 6px;
}

.sound-field select {
  flex: 1;
  min-width: 0;
}

.toggle-field {
  min-height: 62px;
  align-content: start;
}

.toggle {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  color: var(--text-subtle);
  font-size: 10px;
  line-height: 1.5;
}

.toggle input[type='checkbox'] {
  width: 15px;
  height: 15px;
  flex: 0 0 auto;
  margin: 1px 0 0;
  accent-color: var(--primary);
}

.inline-warning {
  margin-bottom: 10px;
  padding: 9px 12px;
  border: 1px solid color-mix(in srgb, var(--warning) 45%, var(--border));
  border-radius: 9px;
  background: color-mix(in srgb, var(--warning) 12%, transparent);
  color: var(--warning);
  font-size: 10px;
  line-height: 1.6;
}

.card-footnote {
  padding: 12px 0 3px;
  border-top: 1px solid var(--border);
  color: var(--text-subtle);
  font-size: 10px;
  line-height: 1.7;
}

.toast {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 200;
  max-width: min(360px, calc(100vw - 48px));
  padding: 10px 14px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  box-shadow: var(--shadow-md);
  color: var(--text);
  font-size: 11px;
  line-height: 1.5;
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (max-width: 720px) {
  .alert-grid {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .alert-column + .alert-column {
    padding-left: 0;
    border-top: 1px solid var(--border);
    border-left: none;
  }
}

@media (max-width: 480px) {
  .settings-card {
    padding-right: 17px;
    padding-left: 17px;
  }

  .setting-row {
    flex-wrap: wrap;
    padding: 10px 0;
  }
}
</style>
