/**
 * @file matchTransfer.spec.ts
 * @brief 赛事编解码与导入冲突策略单元测试
 */
import { beforeEach, describe, expect, it } from 'vitest'
import type { MatchRecord } from '@/types/match'
import { addMatchForTest, resetStorage } from './helpers'
import {
  decodeMatchesBinary,
  encodeMatchesBinary,
  parseMatchesFromJson,
  parseTransferFile,
  serializeMatchesToJson,
} from '@/utils/matchCodec'
import { importMatches, planImport } from '@/utils/matchTransfer'
import { getMatchById, getMatchList, suggestUniqueMatchName } from '@/utils/matchStorage'

/**
 * @brief 构造一条包含单个单方计时环节的测试赛事
 * @param id 赛事 id
 * @param name 赛事名称
 * @param duration 计时时长（秒）
 * @returns 测试用 MatchRecord
 */
function makeMatch(id: string, name: string, duration = 180): MatchRecord {
  return {
    id,
    name,
    desc: '',
    proView: '正方',
    conView: '反方',
    timeline: [
      {
        componentKey: 'singleTimer',
        data: { title: '立论', duration },
      },
    ],
  }
}

beforeEach(() => {
  resetStorage()
})

describe('matchCodec 编解码', () => {
  it('JSON 导出后可无损解析', () => {
    const matches = [makeMatch('a1', '测试赛'), makeMatch('b2', '第二场', 240)]
    const text = serializeMatchesToJson(matches)
    expect(parseMatchesFromJson(text)).toEqual(matches)
  })

  it('二进制导出后可无损解析且格式可自动识别', () => {
    const matches = [makeMatch('a1', '测试赛'), makeMatch('b2', '第二场', 240)]
    const bytes = encodeMatchesBinary(matches)
    expect(decodeMatchesBinary(bytes)).toEqual(matches)
    const parsed = parseTransferFile('backup.dtm', bytes.buffer as ArrayBuffer)
    expect(parsed.format).toBe('binary')
    expect(parsed.matches).toEqual(matches)
  })

  it('二进制文件被篡改时校验失败', () => {
    const bytes = encodeMatchesBinary([makeMatch('a1', '测试赛')])
    const broken = new Uint8Array(bytes)
    broken[12] = broken[12]! ^ 0xff
    expect(() => decodeMatchesBinary(broken)).toThrow(/校验失败/)
  })

  it('支持单条 MatchRecord 与数组两种 JSON 形态', () => {
    const single = makeMatch('a1', '单条')
    expect(parseMatchesFromJson(JSON.stringify(single))).toEqual([single])
    expect(parseMatchesFromJson(JSON.stringify([single]))).toEqual([single])
  })

  it('拒绝无法识别的内容', () => {
    expect(() => parseMatchesFromJson('not-json')).toThrow()
    expect(() => parseMatchesFromJson('{"foo":1}')).toThrow()
  })
})

describe('导入冲突策略', () => {
  it('skip：id 或名称冲突时跳过，其余新增', () => {
    addMatchForTest(makeMatch('a1', '本地赛'))
    const result = importMatches(
      [makeMatch('a1', '改名赛'), makeMatch('b2', '本地赛'), makeMatch('c3', '全新赛')],
      'skip',
    )
    expect(result.add).toBe(1)
    expect(result.skip).toBe(2)
    expect(getMatchById('a1')?.name).toBe('本地赛')
    expect(getMatchList().some((match) => match.name === '全新赛')).toBe(true)
  })

  it('overwrite：按 id 覆盖，保留本地 id', () => {
    addMatchForTest(makeMatch('a1', '旧名'))
    const result = importMatches([makeMatch('a1', '新名')], 'overwrite')
    expect(result.overwrite).toBe(1)
    expect(getMatchById('a1')?.name).toBe('新名')
  })

  it('overwrite：仅名称冲突时按名称覆盖并保留本地 id', () => {
    addMatchForTest(makeMatch('local-id', '同名赛'))
    const result = importMatches([makeMatch('incoming-id', '同名赛')], 'overwrite')
    expect(result.overwrite).toBe(1)
    expect(getMatchList()).toHaveLength(1)
    expect(getMatchById('local-id')).not.toBeNull()
    expect(getMatchById('incoming-id')).toBeNull()
  })

  it('copy：冲突时生成新 id 并自动重命名', () => {
    addMatchForTest(makeMatch('a1', '同名赛'))
    const result = importMatches([makeMatch('a1', '同名赛')], 'copy')
    expect(result.copy).toBe(1)
    expect(result.renamed).toBe(1)
    expect(getMatchList()).toHaveLength(2)
    const names = getMatchList()
      .map((match) => match.name)
      .sort()
    expect(names).toEqual(['同名赛', '同名赛（2）'].sort())
  })

  it('同一批文件内的重复名称在 copy 策略下依次追加后缀', () => {
    const plan = planImport(
      [makeMatch('x1', '重复'), makeMatch('x2', '重复'), makeMatch('x3', '重复')],
      'copy',
    )
    expect(plan.items.map((item) => item.result?.name)).toEqual(['重复', '重复（2）', '重复（3）'])
  })

  it('overwrite：id 命中但名称又与另一条本地记录冲突时自动改名', () => {
    addMatchForTest(makeMatch('a1', '甲'))
    addMatchForTest(makeMatch('b2', '乙'))
    const result = importMatches([makeMatch('a1', '乙')], 'overwrite')
    expect(result.overwrite).toBe(1)
    expect(getMatchById('a1')?.name).toBe('乙（2）')
    expect(getMatchById('b2')?.name).toBe('乙')
  })
})

describe('名称冲突建议', () => {
  it('在已有名称基础上递增后缀', () => {
    addMatchForTest(makeMatch('a1', '新人赛'))
    addMatchForTest(makeMatch('a2', '新人赛（2）'))
    expect(suggestUniqueMatchName('新人赛')).toBe('新人赛（3）')
    expect(suggestUniqueMatchName('全新')).toBe('全新')
    expect(suggestUniqueMatchName('新人赛', 'a1')).toBe('新人赛')
  })
})
