/**
 * @file alertSound.ts
 * @brief 基于 WebAudio 的提示音合成器
 * @details 不依赖任何音频文件，全部通过 OscillatorNode 现场合成；
 * AudioContext 在首次用户手势（点击/按键）后才创建或恢复，以满足浏览器自动播放策略。
 */
import type { AlertSoundId } from '@/types/settings'

interface ToneSpec {
  /** 基频（Hz） */
  freq: number
  /** 相对开始播放的延迟（秒） */
  at: number
  /** 持续时长（秒） */
  duration: number
  /** 振荡器波形，默认正弦波 */
  type?: OscillatorType
  /** 相对主音量的增益系数 */
  gain?: number
}

type SoundPreset = Exclude<AlertSoundId, 'none'>

const PRESETS: Record<SoundPreset, ToneSpec[]> = {
  beep: [{ freq: 880, at: 0, duration: 0.18, type: 'sine' }],
  'double-beep': [
    { freq: 880, at: 0, duration: 0.14, type: 'sine' },
    { freq: 880, at: 0.22, duration: 0.14, type: 'sine' },
  ],
  chime: [
    { freq: 784, at: 0, duration: 0.45, type: 'triangle' },
    { freq: 1046.5, at: 0.16, duration: 0.55, type: 'triangle', gain: 0.8 },
  ],
  bell: [
    { freq: 1568, at: 0, duration: 0.9, type: 'sine', gain: 0.7 },
    { freq: 784, at: 0, duration: 1.1, type: 'sine', gain: 0.5 },
  ],
  tick: [{ freq: 1200, at: 0, duration: 0.06, type: 'square', gain: 0.35 }],
}

/** 计时结束时长音：持续约 2.5 秒并缓慢衰减 */
const TIME_UP_TONES: ToneSpec[] = [
  { freq: 880, at: 0, duration: 2.2, type: 'sine' },
  { freq: 440, at: 0, duration: 2.5, type: 'sine', gain: 0.35 },
]

/** 开始计时的短促反馈音 */
const START_CUE_TONES: ToneSpec[] = [
  { freq: 880, at: 0, duration: 0.07, type: 'triangle' },
  { freq: 1320, at: 0.05, duration: 0.09, type: 'triangle', gain: 0.7 },
]

/** 默认主音量（0~1） */
const DEFAULT_VOLUME = 0.45

let audioContext: AudioContext | null = null

/**
 * @brief 获取（懒创建）共享的 AudioContext
 * @returns AudioContext 实例；环境不支持或创建失败时返回 null
 */
function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (audioContext) return audioContext
  const w = window as Window & { webkitAudioContext?: typeof AudioContext }
  const Ctor = window.AudioContext ?? w.webkitAudioContext
  if (!Ctor) return null
  try {
    audioContext = new Ctor()
    return audioContext
  } catch {
    return null
  }
}

/**
 * @brief 在用户手势中调用，解锁/恢复 AudioContext
 */
export function ensureAudioUnlocked(): void {
  const ctx = getAudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {})
  }
}

/**
 * @brief 按音调规格合成并播放
 * @param preset 音调序列
 * @param volume 主音量（0~1）
 */
function playTones(preset: ToneSpec[], volume: number): void {
  const ctx = getAudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {})
  }

  try {
    const now = ctx.currentTime
    for (const tone of preset) {
      const start = now + tone.at
      const end = start + tone.duration
      const peak = Math.max(0.0001, volume * (tone.gain ?? 1))

      const oscillator = ctx.createOscillator()
      oscillator.type = tone.type ?? 'sine'
      oscillator.frequency.setValueAtTime(tone.freq, start)

      const envelope = ctx.createGain()
      envelope.gain.setValueAtTime(0.0001, start)
      envelope.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.02, tone.duration / 4))
      envelope.gain.exponentialRampToValueAtTime(0.0001, end)

      oscillator.connect(envelope)
      envelope.connect(ctx.destination)
      oscillator.start(start)
      oscillator.stop(end + 0.05)
    }
  } catch {
    // 音频合成失败不影响计时器本身
  }
}

/**
 * @brief 播放指定提示音
 * @param id 提示音标识；none 时不发声
 * @param volume 主音量（0~1）
 */
export function playAlertSound(id: AlertSoundId, volume: number = DEFAULT_VOLUME): void {
  if (id === 'none') return
  const preset = PRESETS[id]
  if (!preset) return
  playTones(preset, volume)
}

/**
 * @brief 计时结束时长音
 * @param volume 主音量（0~1）
 */
export function playTimeUpSound(volume: number = DEFAULT_VOLUME): void {
  playTones(TIME_UP_TONES, volume)
}

/**
 * @brief 开始计时时的短促反馈音（比提醒音更轻更快）
 * @param volume 主音量（0~1），默认 0.32
 */
export function playStartCue(volume: number = 0.32): void {
  playTones(START_CUE_TONES, volume)
}
