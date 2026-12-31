/**
 * @file helpers.ts
 * @brief 测试辅助：重置本地存储并直接写入赛事记录
 */
import type { MatchRecord } from '@/types/match'
import { saveMatch } from '@/utils/matchStorage'

/** @brief 清空本地赛事存储 */
export function resetStorage(): void {
  localStorage.clear()
}

/**
 * @brief 写入一条测试赛事
 * @param match 测试用赛事记录
 */
export function addMatchForTest(match: MatchRecord): void {
  saveMatch(match)
}
