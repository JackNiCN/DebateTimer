/**
 * @file matchCodec.ts
 * @brief 赛事记录序列化编解码工具（JSON 与自定义二进制 .dtm 格式）
 * @details
 * - JSON 格式：带 format / version / exportedAt / matches 的封装对象，方便人读与跨版本演进；
 * - 二进制格式（扩展名 .dtm）：固定 4 字节魔数 "DBTM" + 版本 + 记录数 + 字段，
 *   末尾附带 FNV-1a 32 位校验和，用于检测文件损坏；字符串统一采用 UTF-16 长度的 UTF-8 编码。
 * 导入时支持三种输入形态：完整封装对象、MatchRecord 数组、单条 MatchRecord。
 * @author 辩论计时器项目
 */

import type { MatchRecord, TimerRecord } from '@/types/match'
import { createMatchId, normalizeMatchName } from '@/utils/matchStorage'

/** JSON 导出封装的格式标识 */
export const EXPORT_FORMAT = 'debate-timer-export'
/** 当前导出格式版本 */
export const EXPORT_VERSION = 1

/** 二进制格式魔数：'DBTM' */
const BINARY_MAGIC = [0x44, 0x42, 0x54, 0x4d] as const
/** 当前二进制格式版本 */
const BINARY_VERSION = 1
/** 头部长度：魔数(4) + 版本(1) + 保留(1) + 记录数(2) */
const HEADER_SIZE = 8
/** 尾部校验和长度（u32） */
const CHECKSUM_SIZE = 4
/** 单个字符串字段允许的最大 UTF-8 字节数 */
const MAX_STRING_BYTES = 0xffff
/** 单条计时器数据 JSON 允许的最大字节数（16MB） */
const MAX_DATA_BYTES = 0x00ff_ffff

/** 导入导出支持的文件格式 */
export type TransferFormat = 'json' | 'binary'

/** JSON 导出封装结构 */
export interface MatchExportPayload {
  /** 格式标识，固定为 debate-timer-export */
  format: typeof EXPORT_FORMAT
  /** 导出格式版本号 */
  version: number
  /** 导出时间（ISO 8601 字符串） */
  exportedAt: string
  /** 导出的赛事记录列表 */
  matches: MatchRecord[]
}

/**
 * @brief 深拷贝可 JSON 序列化的值，失败时回退为浅拷贝
 * @param value 待拷贝值
 * @returns 拷贝结果
 */
function cloneJsonValue<T>(value: T): T {
  try {
    return JSON.parse(JSON.stringify(value)) as T
  } catch {
    return value
  }
}

/**
 * @brief 将任意输入规整为合法 MatchRecord
 * @param raw 待规整的未知值
 * @returns 规整后的 MatchRecord；关键结构缺失时返回 null
 * @details 缺失的 id 会自动生成；名称去除首尾空白，空名称回退为「未命名比赛」；
 * timeline 中残留的非对象或 componentKey 非字符串项会被丢弃。
 */
export function sanitizeMatchRecord(raw: unknown): MatchRecord | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const source = raw as Record<string, unknown>
  if (!('name' in source) && !('timeline' in source)) return null

  const id = typeof source.id === 'string' && source.id.trim() ? source.id.trim() : createMatchId()
  const timeline: TimerRecord[] = []
  if (Array.isArray(source.timeline)) {
    for (const item of source.timeline) {
      if (typeof item !== 'object' || item === null) continue
      const record = item as Record<string, unknown>
      if (typeof record.componentKey !== 'string' || !record.componentKey.trim()) continue
      const data =
        typeof record.data === 'object' && record.data !== null ? cloneJsonValue(record.data) : {}
      timeline.push({
        componentKey: record.componentKey.trim(),
        data,
      })
    }
  }

  return {
    id,
    name: normalizeMatchName(typeof source.name === 'string' ? source.name : '') || '未命名比赛',
    desc: typeof source.desc === 'string' ? source.desc : '',
    proView: typeof source.proView === 'string' ? source.proView : '',
    conView: typeof source.conView === 'string' ? source.conView : '',
    timeline,
  }
}

/**
 * @brief 将赛事列表序列化为 JSON 文本
 * @param matches 待导出的赛事列表
 * @param pretty 是否缩进美化（默认 true，便于人工查看）
 * @returns JSON 字符串
 */
export function serializeMatchesToJson(matches: MatchRecord[], pretty = true): string {
  const payload: MatchExportPayload = {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    matches: matches.map((match) => cloneJsonValue(match)),
  }
  return JSON.stringify(payload, null, pretty ? 2 : 0)
}

/**
 * @brief 解析 JSON 文本中的赛事记录
 * @param text JSON 文本（自动去除 UTF-8 BOM）
 * @returns 规整后的赛事数组；无法识别时抛出带中文说明的 Error
 */
export function parseMatchesFromJson(text: string): MatchRecord[] {
  const cleaned = text.replace(/^\uFEFF/, '').trim()
  if (!cleaned) throw new Error('文件内容为空')
  let parsed: unknown
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    throw new Error('JSON 格式解析失败，请确认文件来源')
  }

  let candidates: unknown[]
  if (Array.isArray(parsed)) {
    candidates = parsed
  } else if (
    typeof parsed === 'object' &&
    parsed !== null &&
    Array.isArray((parsed as { matches?: unknown }).matches)
  ) {
    candidates = (parsed as { matches: unknown[] }).matches
  } else if (typeof parsed === 'object' && parsed !== null) {
    candidates = [parsed]
  } else {
    throw new Error('JSON 内容不是有效的赛事记录')
  }

  const matches = candidates
    .map(sanitizeMatchRecord)
    .filter((item): item is MatchRecord => item !== null)
  if (!matches.length) throw new Error('文件中没有可导入的赛事记录')
  return matches
}

/**
 * @brief 计算 FNV-1a 32 位校验和
 * @param bytes 输入字节序列
 * @returns 无符号 32 位校验值
 */
function fnv1a32(bytes: Uint8Array): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < bytes.length; i += 1) {
    hash ^= bytes[i]!
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/**
 * @brief 拼接多个字节块
 * @param chunks 字节块列表
 * @returns 拼接后的新字节数组
 */
function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.length
  }
  return out
}

/**
 * @brief 将赛事列表编码为自定义二进制格式（.dtm）
 * @param matches 待导出的赛事列表
 * @returns 二进制字节数组
 * @throws Error 当字段超出格式长度上限时抛出
 * @details 字节序统一为小端：头部(8B) + N 条记录 + 校验和(4B)。
 * 单条记录 = 5 个长度前缀字符串（id/name/desc/proView/conView）+ 环节数(u16) + 每环节[key 字符串 + data JSON(u32 + UTF-8)]。
 */
export function encodeMatchesBinary(matches: MatchRecord[]): Uint8Array {
  const encoder = new TextEncoder()
  const chunks: Uint8Array[] = []

  if (matches.length > 0xffff) {
    throw new Error('赛事数量超出二进制格式上限（65535）')
  }

  chunks.push(
    new Uint8Array([
      ...BINARY_MAGIC,
      BINARY_VERSION,
      0,
      matches.length & 0xff,
      (matches.length >> 8) & 0xff,
    ]),
  )

  const writeString = (value: string) => {
    const bytes = encoder.encode(value ?? '')
    if (bytes.length > MAX_STRING_BYTES) {
      throw new Error('存在过长文本字段，无法编码为二进制格式')
    }
    chunks.push(new Uint8Array([bytes.length & 0xff, (bytes.length >> 8) & 0xff]))
    chunks.push(bytes)
  }

  for (const match of matches) {
    writeString(match.id)
    writeString(match.name ?? '')
    writeString(match.desc ?? '')
    writeString(match.proView ?? '')
    writeString(match.conView ?? '')
    const timeline = Array.isArray(match.timeline) ? match.timeline : []
    if (timeline.length > 0xffff) {
      throw new Error('单个赛事的环节数量超出二进制格式上限（65535）')
    }
    chunks.push(new Uint8Array([timeline.length & 0xff, (timeline.length >> 8) & 0xff]))
    for (const item of timeline) {
      writeString(item.componentKey ?? '')
      const dataBytes = encoder.encode(JSON.stringify(item.data ?? {}))
      if (dataBytes.length > MAX_DATA_BYTES) {
        throw new Error('存在过大的环节数据，无法编码为二进制格式')
      }
      const len = dataBytes.length
      chunks.push(
        new Uint8Array([len & 0xff, (len >> 8) & 0xff, (len >> 16) & 0xff, (len >>> 24) & 0xff]),
      )
      chunks.push(dataBytes)
    }
  }

  const body = concatBytes(chunks)
  const checksum = fnv1a32(body)
  const trailer = new Uint8Array(CHECKSUM_SIZE)
  trailer[0] = checksum & 0xff
  trailer[1] = (checksum >> 8) & 0xff
  trailer[2] = (checksum >> 16) & 0xff
  trailer[3] = (checksum >>> 24) & 0xff
  return concatBytes([body, trailer])
}

/**
 * @brief 判断字节数组是否带有二进制魔数
 * @param bytes 待检查字节数组
 * @returns 是否以 'DBTM' 开头
 */
export function hasBinaryMagic(bytes: Uint8Array): boolean {
  if (bytes.length < BINARY_MAGIC.length) return false
  return BINARY_MAGIC.every((value, index) => bytes[index] === value)
}

/**
 * @brief 将自定义二进制格式（.dtm）解码为赛事列表
 * @param input 原始字节数组
 * @returns 规整后的赛事数组
 * @throws Error 当魔数、版本、长度或校验和不合法时抛出带中文说明的 Error
 */
export function decodeMatchesBinary(input: Uint8Array): MatchRecord[] {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
  if (bytes.length < HEADER_SIZE + CHECKSUM_SIZE) {
    throw new Error('二进制文件过短或已损坏')
  }
  if (!hasBinaryMagic(bytes)) {
    throw new Error('文件不是有效的辩论计时器二进制格式')
  }
  const version = bytes[4]!
  if (version !== BINARY_VERSION) {
    throw new Error(`不支持的二进制格式版本：${version}`)
  }

  const body = bytes.subarray(0, bytes.length - CHECKSUM_SIZE)
  const trailer = bytes.subarray(bytes.length - CHECKSUM_SIZE)
  const expected =
    (trailer[0]! | (trailer[1]! << 8) | (trailer[2]! << 16) | (trailer[3]! << 24)) >>> 0
  if (fnv1a32(body) !== expected) {
    throw new Error('二进制文件校验失败，文件可能已损坏')
  }

  const decoder = new TextDecoder()
  let offset = HEADER_SIZE
  const count = bytes[6]! | (bytes[7]! << 8)

  const ensure = (size: number) => {
    if (offset + size > body.length) {
      throw new Error('二进制文件数据不完整')
    }
  }
  const readString = (): string => {
    ensure(2)
    const length = bytes[offset]! | (bytes[offset + 1]! << 8)
    offset += 2
    ensure(length)
    const text = decoder.decode(bytes.subarray(offset, offset + length))
    offset += length
    return text
  }
  const readU32 = (): number => {
    ensure(4)
    const value =
      (bytes[offset]! |
        (bytes[offset + 1]! << 8) |
        (bytes[offset + 2]! << 16) |
        (bytes[offset + 3]! << 24)) >>>
      0
    offset += 4
    return value
  }

  const matches: MatchRecord[] = []
  for (let i = 0; i < count; i += 1) {
    const id = readString()
    const name = readString()
    const desc = readString()
    const proView = readString()
    const conView = readString()
    ensure(2)
    const timelineCount = bytes[offset]! | (bytes[offset + 1]! << 8)
    offset += 2
    const timeline: TimerRecord[] = []
    for (let j = 0; j < timelineCount; j += 1) {
      const componentKey = readString()
      const dataLength = readU32()
      ensure(dataLength)
      const rawData = decoder.decode(bytes.subarray(offset, offset + dataLength))
      offset += dataLength
      let data: unknown
      try {
        data = JSON.parse(rawData)
      } catch {
        data = {}
      }
      timeline.push({ componentKey, data })
    }
    const match = sanitizeMatchRecord({ id, name, desc, proView, conView, timeline })
    if (match) matches.push(match)
  }
  if (!matches.length && count > 0) {
    throw new Error('二进制文件中没有可导入的赛事记录')
  }
  return matches
}

/**
 * @brief 自动识别并解析导入文件
 * @param fileName 文件名（仅用于错误提示）
 * @param buffer 文件原始字节
 * @returns 解析出的赛事列表与识别到的格式
 * @throws Error 当内容不是合法的 JSON 或二进制赛事文件时抛出
 */
export function parseTransferFile(
  fileName: string,
  buffer: ArrayBuffer,
): { matches: MatchRecord[]; format: TransferFormat } {
  const bytes = new Uint8Array(buffer)
  if (!bytes.length) throw new Error('文件内容为空')

  if (hasBinaryMagic(bytes)) {
    return { matches: decodeMatchesBinary(bytes), format: 'binary' }
  }

  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: false }).decode(bytes)
  } catch {
    throw new Error(`无法读取文件 ${fileName} 的内容`)
  }
  if (text.includes('\u0000')) {
    throw new Error(`无法识别文件 ${fileName} 的格式`)
  }
  return { matches: parseMatchesFromJson(text), format: 'json' }
}

/**
 * @brief 生成导出文件名
 * @param matches 本次导出的赛事列表；仅一条时文件名带赛事名
 * @param format 导出格式
 * @returns 去除非法字符后的文件名（含时间戳与扩展名）
 */
export function buildExportFileName(matches: MatchRecord[], format: TransferFormat): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`
  const ext = format === 'binary' ? 'dtm' : 'json'
  if (matches.length === 1) {
    const safeName = normalizeMatchName(matches[0]!.name)
      .replace(/[\\/:*?"<>|]/g, '_')
      .slice(0, 40)
    if (safeName) return `${safeName}-${stamp}.${ext}`
  }
  return `debate-timer-export-${stamp}.${ext}`
}
