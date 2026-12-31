/**
 * @file seedMatches.ts
 * @brief 测试赛事种子数据
 * @details 提供一条覆盖全部环节类型的示例比赛，通过 seedMatches 写入 localStorage，
 * 便于开发调试。
 */
import { saveMatch } from '@/utils/matchStorage'
import type { MatchRecord, TimerRecord } from '@/types/match'
import type { DoubleTimerData, NoTimerData, SingleTimerData } from '@/types/timer'

/**
 * @brief 测试数据：新生表演赛
 * MD5: 32f05b9f45981c280c3502171c3820b9
 */
const matchTest1: MatchRecord = {
  id: '32f05b9f45981c280c3502171c3820b9',
  name: '新生表演赛',
  desc: '测试流程：主持人开场 → 立论 → 质询问答 → 自由辩 → 总结',
  proView: '科技发展有利于人的自由',
  conView: '科技发展不利于人的自由',
  timeline: [
    {
      componentKey: 'noTimer',
      data: { title: '新生表演赛', subtitle: '主席开场' },
    } satisfies TimerRecord<NoTimerData>,
    {
      componentKey: 'singleTimer',
      data: { title: '正方立论', duration: 180 },
    } satisfies TimerRecord<SingleTimerData>,
    {
      componentKey: 'doubleTimer',
      data: {
        title: '自由辩论',
        proLabel: '正方',
        proDuration: 240,
        conLabel: '反方',
        conDuration: 240,
      },
    } satisfies TimerRecord<DoubleTimerData>,
  ],
}

/**
 * @brief 向 localStorage 灌入测试赛事
 * @details 以固定 id 写入，重复调用会覆盖同一条测试记录。
 */
export function seedMatches(): void {
  saveMatch(matchTest1)
}
