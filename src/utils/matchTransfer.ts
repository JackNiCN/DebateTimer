/**
 * @file matchTransfer.ts
 * @brief 赛事导入导出与冲突处理工具
 * @details
 * 负责：
 * 1. 生成导入计划（不落盘）：对每条待导入记录判定 id / 名称冲突，并按策略给出处理动作；
 * 2. 执行导入计划：将结果批量写入 localStorage；
 * 3. 浏览器端文件下载辅助函数。
 *
 * 三种导入策略：
 * - skip：遇到 id 或名称冲突时跳过该条；
 * - overwrite：优先按 id 覆盖，其次按名称覆盖本地同名记录（保留本地 id）；
 * - copy：有冲突时生成新 id 并自动重命名（追加「（2）」等）作为副本保留。
 * @author 辩论计时器项目
 */

import type { MatchRecord } from '@/types/match'
import {
  createMatchId,
  getMatchList,
  makeUniqueMatchName,
  matchNameKey,
  normalizeMatchName,
  saveMatches,
} from '@/utils/matchStorage'

/** 导入冲突处理策略：跳过 / 覆盖 / 保留副本 */
export type ImportStrategy = 'skip' | 'overwrite' | 'copy'

/** 单条记录的处理动作：新增 / 覆盖 / 跳过 / 副本 */
export type ImportAction = 'add' | 'overwrite' | 'skip' | 'copy'

/** 导入计划中的单条记录 */
export interface ImportPlanItem {
  /** 在待导入数组中的下标 */
  index: number
  /** 待导入的原始记录 */
  incoming: MatchRecord
  /** 是否与本地记录 id 冲突 */
  idConflict: boolean
  /** 是否与本地记录名称冲突 */
  nameConflict: boolean
  /** 本地冲突记录摘要（名称或 id 冲突时给出） */
  conflictWith: { id: string; name: string } | null
  /** 最终处理动作 */
  action: ImportAction
  /** 最终写入的赛事记录；action 为 skip 时为 null */
  result: MatchRecord | null
  /** 相对原记录是否发生了重命名 */
  renamed: boolean
  /** 面向用户的处理说明 */
  note: string
}

/** 导入计划统计信息 */
export interface ImportPlanStats {
  /** 待导入记录总数 */
  total: number
  /** 按新增处理的记录数 */
  add: number
  /** 按覆盖处理的记录数 */
  overwrite: number
  /** 按跳过处理的记录数 */
  skip: number
  /** 按副本处理的记录数 */
  copy: number
  /** 发生自动重命名的记录数 */
  renamed: number
}

/** 导入计划：策略、逐条动作与统计 */
export interface ImportPlan {
  /** 本次采用的冲突处理策略 */
  strategy: ImportStrategy
  /** 逐条记录的处理计划 */
  items: ImportPlanItem[]
  /** 汇总统计 */
  stats: ImportPlanStats
}

/** 导入执行结果 */
export interface ImportResult extends ImportPlanStats {
  /** 实际写入 localStorage 的记录数 */
  saved: number
}

/** 冲突策略选项元信息（供界面展示） */
export const IMPORT_STRATEGY_OPTIONS: ReadonlyArray<{
  value: ImportStrategy
  label: string
  description: string
}> = [
  {
    value: 'copy',
    label: '保留副本',
    description: '冲突的记录保留为独立副本：生成新 id，名称追加「（2）」等后缀',
  },
  {
    value: 'overwrite',
    label: '覆盖本地',
    description: '按 id 或名称覆盖本地同名记录，本地 id 保持不变',
  },
  {
    value: 'skip',
    label: '跳过冲突',
    description: 'id 或名称与本地冲突的记录不导入，仅导入全新记录',
  },
]

/**
 * @brief 检查当前本地存储中是否已存在 id 或同名记录，用于界面提示
 * @param records 待导入记录
 * @returns 冲突概况：id 冲突数与名称冲突数
 */
export function summarizeImportConflicts(records: MatchRecord[]): {
  idConflicts: number
  nameConflicts: number
} {
  const local = getMatchList()
  const localIds = new Set(local.map((match) => match.id))
  const localNames = new Set(local.map((match) => matchNameKey(match.name)))
  let idConflicts = 0
  let nameConflicts = 0
  for (const record of records) {
    if (localIds.has(record.id)) idConflicts += 1
    if (localNames.has(matchNameKey(record.name))) nameConflicts += 1
  }
  return { idConflicts, nameConflicts }
}

/**
 * @brief 生成导入计划（纯计算，不写入存储）
 * @param records 待导入的赛事记录
 * @param strategy 冲突处理策略
 * @returns 导入计划，含逐条动作与统计
 * @details 模拟执行过程中会把已加入的模拟记录继续参与后续冲突判定，
 * 因此同一批导入文件内部的重复 id / 重复名称也会被正确处理。
 */
export function planImport(records: MatchRecord[], strategy: ImportStrategy): ImportPlan {
  const simulated: MatchRecord[] = getMatchList().map((match) => ({ ...match }))
  const items: ImportPlanItem[] = []

  /**
   * @brief 记录一条处理计划，并把写入结果同步到模拟列表参与后续冲突判定
   * @param item 单条处理计划
   */
  const pushItem = (item: ImportPlanItem) => {
    items.push(item)
    if (item.result) simulated.push(item.result)
  }

  records.forEach((incoming, index) => {
    const normalizedName = normalizeMatchName(incoming.name) || '未命名比赛'
    const incomingKey = matchNameKey(normalizedName)

    const idTarget = simulated.find((match) => match.id === incoming.id) ?? null
    const nameTarget =
      simulated.find(
        (match) => match.id !== incoming.id && matchNameKey(match.name) === incomingKey,
      ) ?? null
    const idConflict = idTarget !== null
    const nameConflict = nameTarget !== null
    const conflictSource = idTarget ?? nameTarget
    const conflictWith = conflictSource
      ? { id: conflictSource.id, name: conflictSource.name }
      : null
    const hasConflict = idConflict || nameConflict

    if (strategy === 'skip' && hasConflict) {
      const reasons: string[] = []
      if (idConflict) reasons.push(`id 与「${idTarget!.name}」重复`)
      if (nameConflict) reasons.push(`名称与「${nameTarget!.name}」重复`)
      pushItem({
        index,
        incoming,
        idConflict,
        nameConflict,
        conflictWith,
        action: 'skip',
        result: null,
        renamed: false,
        note: `跳过：${reasons.join('，')}`,
      })
      return
    }

    if (strategy === 'overwrite' && hasConflict) {
      const target = idTarget ?? nameTarget!
      let finalName = normalizedName
      let renamed = false
      // id 命中但名称又与另一条本地记录冲突：覆盖 id 的同时为重名追加后缀
      if (idTarget && nameTarget && nameTarget.id !== idTarget.id) {
        const others = simulated
          .filter((match) => match.id !== target.id)
          .map((match) => match.name)
        const unique = makeUniqueMatchName(normalizedName, others)
        renamed = unique !== normalizedName
        finalName = unique
      }
      const result: MatchRecord = { ...incoming, id: target.id, name: finalName }
      const targetPos = simulated.findIndex((match) => match.id === target.id)
      if (targetPos >= 0) simulated[targetPos] = result
      pushItem({
        index,
        incoming,
        idConflict,
        nameConflict,
        conflictWith,
        action: 'overwrite',
        result,
        renamed,
        note: `覆盖本地「${target.name}」${renamed ? `，因名称冲突改名为「${finalName}」` : ''}`,
      })
      return
    }

    if (strategy === 'copy' && hasConflict) {
      const usedIds = new Set(simulated.map((match) => match.id))
      let nextId = createMatchId()
      let guard = 0
      while (usedIds.has(nextId) && guard < 10) {
        nextId = createMatchId()
        guard += 1
      }
      const uniqueName = makeUniqueMatchName(
        normalizedName,
        simulated.map((match) => match.name),
      )
      const result: MatchRecord = { ...incoming, id: nextId, name: uniqueName }
      pushItem({
        index,
        incoming,
        idConflict,
        nameConflict,
        conflictWith,
        action: 'copy',
        result,
        renamed: uniqueName !== normalizedName,
        note: `作为副本导入，重命名为「${uniqueName}」`,
      })
      return
    }

    // 无冲突，或策略为 copy/overwrite 但未命中冲突：按原样新增
    const result: MatchRecord = { ...incoming, name: normalizedName }
    pushItem({
      index,
      incoming,
      idConflict,
      nameConflict,
      conflictWith,
      action: 'add',
      result,
      renamed: normalizedName !== incoming.name,
      note: '新增',
    })
  })

  const stats: ImportPlanStats = {
    total: items.length,
    add: items.filter((item) => item.action === 'add').length,
    overwrite: items.filter((item) => item.action === 'overwrite').length,
    skip: items.filter((item) => item.action === 'skip').length,
    copy: items.filter((item) => item.action === 'copy').length,
    renamed: items.filter((item) => item.renamed).length,
  }
  return { strategy, items, stats }
}

/**
 * @brief 按策略执行导入计划并写入 localStorage
 * @param records 待导入的赛事记录
 * @param strategy 冲突处理策略
 * @returns 导入结果统计
 */
export function importMatches(records: MatchRecord[], strategy: ImportStrategy): ImportResult {
  const plan = planImport(records, strategy)
  const toSave = plan.items
    .map((item) => item.result)
    .filter((item): item is MatchRecord => item !== null)
  saveMatches(toSave)
  return { ...plan.stats, saved: toSave.length }
}

/**
 * @brief 触发浏览器下载字节数据
 * @param bytes 文件内容
 * @param fileName 下载文件名
 * @param mimeType MIME 类型
 */
export function downloadBytes(bytes: Uint8Array, fileName: string, mimeType: string): void {
  const blob = new Blob([bytes as BlobPart], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  // 延迟释放，兼容部分浏览器下载尚未开始即被回收的情况
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * @brief 触发浏览器下载文本数据
 * @param text 文本内容
 * @param fileName 下载文件名
 * @param mimeType MIME 类型
 */
export function downloadText(
  text: string,
  fileName: string,
  mimeType = 'application/json;charset=utf-8',
): void {
  const bytes = new TextEncoder().encode(text)
  downloadBytes(bytes, fileName, mimeType)
}
