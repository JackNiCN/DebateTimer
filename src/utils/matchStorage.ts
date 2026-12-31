/**
 * @file matchStorage.ts
 * @brief 赛事记录本地持久化存储工具，基于 localStorage
 * @details
 * 所有辩论赛事以字典形式保存在 localStorage，key 为赛事 id。
 * 支持：按 ID 查询、新增/更新、删除、列出全部赛事，以及赛事名称冲突检测与自动重命名。
 * 仅保存可 JSON 序列化的 MatchRecord；不存放内存运行时状态（计时器正在计时等临时状态）。
 */

import type { MatchRecord, TimerRecord } from '@/types/match'

/** 存储在 localStorage 中的键名 */
const STORAGE_KEY = 'debate_matches'

/**
 * @brief 校验未知值是否为合法的计时器记录
 * @param value 待校验值
 * @returns 是否包含字符串 componentKey 与 data 字段
 */
function isTimerRecord(value: unknown): value is TimerRecord {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return typeof record.componentKey === 'string' && 'data' in record
}

/**
 * @brief MatchRecord 类型守卫
 * @param value 待校验未知值
 * @returns 是否为字段完整的 MatchRecord
 */
export function isMatchRecord(value: unknown): value is MatchRecord {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    typeof record.name === 'string' &&
    typeof record.desc === 'string' &&
    typeof record.proView === 'string' &&
    typeof record.conView === 'string' &&
    Array.isArray(record.timeline) &&
    record.timeline.every(isTimerRecord)
  )
}

/**
 * @brief 从 localStorage 读取全部赛事字典
 * @returns 全部赛事，key 为 match.id；解析失败或无数据时返回空对象
 * @details 存储内容损坏（非对象/非 JSON）时会顺手清空该键。
 */
function getAllMatches(): Record<string, MatchRecord> {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return {}

  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      localStorage.removeItem(STORAGE_KEY)
      return {}
    }
    return parsed as Record<string, MatchRecord>
  } catch {
    localStorage.removeItem(STORAGE_KEY)
    return {}
  }
}

/**
 * @brief 将赛事字典整体写回 localStorage
 * @param map 赛事字典，key 为 match.id
 */
function saveAll(map: Record<string, MatchRecord>): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
}

/**
 * @brief 生成 32 位十六进制比赛 ID（与测试数据 MD5 格式一致）
 * @returns 全局唯一性极高的 32 位十六进制字符串
 */
export function createMatchId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '')
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16)
    crypto.getRandomValues(bytes)
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  }
  // 极端降级：随机数拼接，仍满足 32 位十六进制格式
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

/**
 * @brief 规整比赛名称：去除首尾空白并将连续空白折叠为单个空格
 * @param name 原始名称
 * @returns 规整后的名称
 */
export function normalizeMatchName(name: string): string {
  return String(name ?? '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * @brief 计算用于冲突比较的名称键（忽略首尾空白、连续空白与英文大小写）
 * @param name 原始名称
 * @returns 比较用键值
 */
export function matchNameKey(name: string): string {
  return normalizeMatchName(name).toLocaleLowerCase()
}

/**
 * @brief 根据赛事 ID 获取单条赛事记录
 * @param id 目标赛事唯一 id
 * @returns 存在且格式合法时返回记录对象；否则返回 null
 */
export function getMatchById(id: string): MatchRecord | null {
  const all = getAllMatches()
  const item = all[id]
  if (!item || !isMatchRecord(item)) return null
  return item
}

/**
 * @brief 保存或更新一条赛事记录
 * @param match 完整赛事对象，match.id 作为主键
 * @details 已有 id 则覆盖；新 id 自动新增。
 */
export function saveMatch(match: MatchRecord): void {
  const all = getAllMatches()
  all[match.id] = match
  saveAll(all)
}

/**
 * @brief 批量保存赛事记录（一次读写，供导入等批量场景使用）
 * @param matches 待保存的赛事列表，同 id 后者覆盖前者
 */
export function saveMatches(matches: MatchRecord[]): void {
  if (!matches.length) return
  const all = getAllMatches()
  for (const match of matches) {
    all[match.id] = match
  }
  saveAll(all)
}

/**
 * @brief 删除一条赛事记录
 * @param id 要删除的赛事 id
 * @returns 是否确实删除了记录（不存在时返回 false）
 */
export function deleteMatch(id: string): boolean {
  const all = getAllMatches()
  if (!(id in all)) return false
  delete all[id]
  saveAll(all)
  return true
}

/**
 * @brief 批量删除赛事记录
 * @param ids 要删除的赛事 id 列表
 * @returns 实际删除的记录数量
 */
export function deleteMatches(ids: string[]): number {
  if (!ids.length) return 0
  const all = getAllMatches()
  let removed = 0
  for (const id of ids) {
    if (id in all) {
      delete all[id]
      removed += 1
    }
  }
  if (removed > 0) saveAll(all)
  return removed
}

/**
 * @brief 获取全部赛事列表（数组形式）
 * @returns 通过类型守卫过滤后的赛事数组，用于列表渲染
 */
export function getMatchList(): MatchRecord[] {
  const all = getAllMatches()
  return Object.values(all).filter(isMatchRecord)
}

/**
 * @brief 按名称查找赛事记录（忽略空白与英文大小写差异）
 * @param name 待查询名称
 * @param excludeId 排除的赛事 id（编辑自身时使用）
 * @returns 匹配到的赛事；未找到返回 null
 */
export function findMatchByName(name: string, excludeId?: string): MatchRecord | null {
  const key = matchNameKey(name)
  if (!key) return null
  return (
    getMatchList().find((match) => match.id !== excludeId && matchNameKey(match.name) === key) ??
    null
  )
}

/**
 * @brief 判断名称是否已被其他赛事占用
 * @param name 待检查名称
 * @param excludeId 排除的赛事 id（编辑自身时使用）
 * @returns 是否冲突
 */
export function isMatchNameTaken(name: string, excludeId?: string): boolean {
  return findMatchByName(name, excludeId) !== null
}

/**
 * @brief 在给定名称集合中生成不冲突的名称
 * @param baseName 期望名称
 * @param existingNames 已被占用的名称集合
 * @returns 可用的唯一名称；空名称回退为「未命名比赛」
 * @details 若 baseName 已被占用，则在去掉尾部「（数字）」后缀后追加「（2）」「（3）」……直到不冲突。
 */
export function makeUniqueMatchName(baseName: string, existingNames: Iterable<string>): string {
  const normalized = normalizeMatchName(baseName) || '未命名比赛'
  const used = new Set<string>()
  for (const name of existingNames) used.add(matchNameKey(name))
  if (!used.has(matchNameKey(normalized))) return normalized

  const stem = normalized.replace(/\s*[（(]\d+[）)]\s*$/, '').trim() || normalized
  let index = 2
  while (used.has(matchNameKey(`${stem}（${index}）`))) {
    index += 1
  }
  return `${stem}（${index}）`
}

/**
 * @brief 为名称生成不冲突的可用名称（基于当前本地存储）
 * @param baseName 期望名称
 * @param excludeId 排除的赛事 id（编辑自身时使用）
 * @returns 可用的唯一名称；空名称回退为「未命名比赛」
 */
export function suggestUniqueMatchName(baseName: string, excludeId?: string): string {
  const existing = getMatchList()
    .filter((match) => match.id !== excludeId)
    .map((match) => match.name)
  return makeUniqueMatchName(baseName, existing)
}
