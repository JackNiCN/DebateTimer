<template>
  <div class="page">
    <div class="split">
      <p class="split_text">
        共创建了 <span class="count" aria-live="polite">{{ matchCount }}</span> 场
      </p>
      <div class="toolbar">
        <button class="btn btn-primary" @click="handleCreate">新建比赛</button>
        <button class="btn btn-secondary" @click="openImportPicker">导入</button>
        <button
          class="btn btn-secondary"
          :disabled="matchCount === 0"
          @click="openExportDialog('all')"
        >
          导出全部
        </button>
        <button v-if="isDev" class="btn btn-primary" @click="handleSeedMatches">
          灌入测试赛事
        </button>
      </div>
    </div>

    <input
      ref="fileInputRef"
      type="file"
      class="sr-only"
      accept=".json,.dtm,application/json,application/octet-stream"
      aria-label="选择要导入的赛事文件"
      @change="onImportFileChange"
    />

    <p v-if="notice" class="notice" :class="`notice--${notice.type}`" role="status">
      <span>{{ notice.text }}</span>
      <button type="button" class="notice-close" aria-label="关闭提示" @click="notice = null">
        ×
      </button>
    </p>

    <hr />
    <ul id="match-list" class="card-list" :aria-busy="loading">
      <template v-if="loading">
        <li v-for="n in 3" :key="n" class="card-list__item">
          <article class="card card-skeleton">
            <div class="skeleton skeleton-title"></div>
            <div class="skeleton skeleton-line"></div>
          </article>
        </li>
      </template>
      <li v-else-if="matchItems.length === 0" class="card-list_empty-item">
        <p>这里空空如也，快去创建吧</p>
      </li>
      <template v-else>
        <li v-for="item in matchItems" :key="item.id" class="card-list__item">
          <article class="card">
            <RouterLink :to="{ name: 'EditMatch', params: { id: item.id } }" class="card-link">
              <h3 class="card_title">{{ item.name }}</h3>
              <span class="card_meta"
                >正方： <span>{{ item.pro }}</span></span
              >
              <span class="card_meta"
                >反方： <span>{{ item.con }}</span></span
              >
            </RouterLink>
            <div class="card-actions">
              <button type="button" class="mini-btn" @click="startMatcher(item)">进入</button>
              <button type="button" class="mini-btn" @click="openExportDialog('single', item)">
                导出
              </button>
              <button type="button" class="mini-btn mini-btn--danger" @click="askDelete(item)">
                删除
              </button>
            </div>
          </article>
        </li>
      </template>
    </ul>

    <Teleport to="body">
      <div v-if="deleteTarget" class="dialog-overlay" @click.self="deleteTarget = null">
        <div class="ws-dialog ws-dialog--sm" role="dialog" aria-modal="true" aria-label="删除比赛">
          <header class="dialog-head">
            <h2>删除比赛</h2>
            <button
              type="button"
              class="dialog-close"
              aria-label="关闭"
              @click="deleteTarget = null"
            >
              ×
            </button>
          </header>
          <div class="dialog-body dialog-body--single">
            <p class="dialog-text">
              确定删除本地记录「<strong>{{ deleteTarget.name }}</strong
              >」吗？
            </p>
            <p class="dialog-warn">删除后无法恢复，该比赛的流程与配置会一并清除。</p>
          </div>
          <footer class="dialog-foot">
            <button type="button" class="btn btn-secondary" @click="deleteTarget = null">
              取消
            </button>
            <button type="button" class="btn btn-danger" @click="confirmDelete">删除</button>
          </footer>
        </div>
      </div>

      <div v-if="exportTarget" class="dialog-overlay" @click.self="exportTarget = null">
        <div class="ws-dialog ws-dialog--sm" role="dialog" aria-modal="true" aria-label="导出比赛">
          <header class="dialog-head">
            <h2>导出{{ exportTarget.mode === 'all' ? '全部比赛' : '比赛' }}</h2>
            <button
              type="button"
              class="dialog-close"
              aria-label="关闭"
              @click="exportTarget = null"
            >
              ×
            </button>
          </header>
          <div class="dialog-body dialog-body--single">
            <p v-if="exportTarget.mode === 'single'" class="dialog-text">
              将导出「<strong>{{ exportTarget.name }}</strong
              >」。
            </p>
            <p v-else class="dialog-text">将导出本地全部 {{ matchCount }} 场比赛。</p>

            <fieldset class="strategy-group">
              <legend>导出格式</legend>
              <label class="strategy-option" :class="{ 'is-active': exportFormat === 'json' }">
                <input v-model="exportFormat" type="radio" value="json" />
                <span>
                  <strong>JSON 文本（.json）</strong>
                  <small>可读文本，带格式标识与版本号，方便查看和手工编辑</small>
                </span>
              </label>
              <label class="strategy-option" :class="{ 'is-active': exportFormat === 'binary' }">
                <input v-model="exportFormat" type="radio" value="binary" />
                <span>
                  <strong>二进制（.dtm）</strong>
                  <small>紧凑二进制格式，带校验和，适合备份与传输</small>
                </span>
              </label>
            </fieldset>

            <p v-if="exportPreview" class="file-preview">
              文件名：<code>{{ exportPreview.fileName }}</code>
            </p>
          </div>
          <footer class="dialog-foot">
            <button type="button" class="btn btn-secondary" @click="exportTarget = null">
              取消
            </button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="!exportPreview"
              @click="confirmExport"
            >
              导出
            </button>
          </footer>
        </div>
      </div>

      <div v-if="importOpen" class="dialog-overlay" @click.self="closeImportDialog">
        <div class="ws-dialog" role="dialog" aria-modal="true" aria-label="导入比赛">
          <header class="dialog-head">
            <h2>导入比赛</h2>
            <button type="button" class="dialog-close" aria-label="关闭" @click="closeImportDialog">
              ×
            </button>
          </header>
          <div class="dialog-body dialog-body--single">
            <p class="dialog-text">
              文件「<strong>{{ importSourceName }}</strong
              >」共包含 <strong>{{ importRecords.length }}</strong> 条赛事记录。
            </p>
            <p
              v-if="importConflicts.idConflicts || importConflicts.nameConflicts"
              class="dialog-warn"
            >
              与本地存在冲突：id 重复 {{ importConflicts.idConflicts }} 条，名称重复
              {{ importConflicts.nameConflicts }}
              条。
            </p>
            <p v-else class="dialog-ok">没有与本地冲突的记录，将全部新增。</p>

            <fieldset class="strategy-group">
              <legend>冲突处理方式</legend>
              <label
                v-for="option in IMPORT_STRATEGY_OPTIONS"
                :key="option.value"
                class="strategy-option"
                :class="{ 'is-active': importStrategy === option.value }"
              >
                <input v-model="importStrategy" type="radio" :value="option.value" />
                <span>
                  <strong>{{ option.label }}</strong>
                  <small>{{ option.description }}</small>
                </span>
              </label>
            </fieldset>

            <div class="plan-summary" aria-live="polite">
              <span class="plan-chip">新增 {{ importPlan.stats.add }}</span>
              <span class="plan-chip">覆盖 {{ importPlan.stats.overwrite }}</span>
              <span class="plan-chip">副本 {{ importPlan.stats.copy }}</span>
              <span class="plan-chip">跳过 {{ importPlan.stats.skip }}</span>
              <span v-if="importPlan.stats.renamed" class="plan-chip plan-chip--warn">
                自动重命名 {{ importPlan.stats.renamed }}
              </span>
            </div>

            <ul class="plan-list">
              <li
                v-for="entry in importPlan.items"
                :key="entry.index"
                class="plan-item"
                :class="`is-${entry.action}`"
              >
                <div class="plan-item__head">
                  <strong>{{ entry.incoming.name }}</strong>
                  <span class="plan-badge">{{ actionLabel(entry.action) }}</span>
                </div>
                <span class="plan-note">{{ entry.note }}</span>
              </li>
            </ul>
          </div>
          <footer class="dialog-foot">
            <button type="button" class="btn btn-secondary" @click="closeImportDialog">取消</button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="importExecutableCount === 0"
              @click="confirmImport"
            >
              导入
            </button>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
/**
 * @file WorkspaceView.vue
 * @brief 工作区（比赛列表）
 * @details 读取本地赛事列表并渲染卡片，支持新建、跳转编辑、删除本地记录、
 * 单条/全部导出（JSON 与二进制 .dtm）、文件导入及冲突处理策略选择；
 * 开发环境下可一键灌入测试赛事。
 */
import { useRouter } from 'vue-router'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { MatchRecord } from '@/types/match'
import { deleteMatch, getMatchById, getMatchList } from '@/utils/matchStorage'
import {
  buildExportFileName,
  encodeMatchesBinary,
  parseTransferFile,
  serializeMatchesToJson,
  type TransferFormat,
} from '@/utils/matchCodec'
import {
  IMPORT_STRATEGY_OPTIONS,
  downloadBytes,
  downloadText,
  importMatches,
  planImport,
  summarizeImportConflicts,
  type ImportAction,
  type ImportStrategy,
} from '@/utils/matchTransfer'
import { seedMatches } from '@/test/seedMatches'

/** 列表卡片展示用的精简比赛项 */
interface MatchItem {
  id: string
  name: string
  pro: string
  con: string
}

/** 导出对话框的目标：全部比赛或单场比赛 */
type ExportTarget = { mode: 'all' } | { mode: 'single'; id: string; name: string }

/** 顶部提示条状态 */
interface NoticeState {
  type: 'success' | 'error' | 'info'
  text: string
}

const router = useRouter()
const isDev = import.meta.env.DEV

const loading = ref(false)
const matchItems = ref<MatchItem[]>([])
const matchCount = computed(() => matchItems.value.length)
const notice = ref<NoticeState | null>(null)
let noticeTimer: ReturnType<typeof setTimeout> | null = null

/**
 * @brief 显示顶部提示条，5 秒后自动消失
 * @param type 提示类型
 * @param text 提示文本
 */
function showNotice(type: NoticeState['type'], text: string) {
  notice.value = { type, text }
  if (noticeTimer) clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => {
    notice.value = null
    noticeTimer = null
  }, 5000)
}

/** @brief 从本地存储重新读取赛事并刷新列表 */
function refreshMatchList() {
  matchItems.value = getMatchList().map((match) => ({
    id: match.id,
    name: match.name,
    pro: match.proView,
    con: match.conView,
  }))
}

/** @brief 开发环境：灌入测试赛事并刷新列表 */
function handleSeedMatches() {
  seedMatches()
  refreshMatchList()
}

// ---------- 删除 ----------

const deleteTarget = ref<MatchItem | null>(null)

/** 打开删除确认框 */
function askDelete(item: MatchItem) {
  deleteTarget.value = item
}

/** 确认删除本地记录 */
function confirmDelete() {
  const target = deleteTarget.value
  if (!target) return
  const removed = deleteMatch(target.id)
  deleteTarget.value = null
  refreshMatchList()
  if (removed) showNotice('success', `已删除「${target.name}」`)
  else showNotice('error', `未找到「${target.name}」，可能已被删除`)
}

// ---------- 导出 ----------

const exportTarget = ref<ExportTarget | null>(null)
const exportFormat = ref<TransferFormat>('json')

/** 按当前导出目标收集赛事记录 */
function collectExportMatches(): MatchRecord[] {
  const target = exportTarget.value
  if (!target) return []
  if (target.mode === 'all') return getMatchList()
  const record = getMatchById(target.id)
  return record ? [record] : []
}

/** 导出预览：将导出的比赛数与文件名 */
const exportPreview = computed(() => {
  if (!exportTarget.value) return null
  const matches = collectExportMatches()
  if (!matches.length) return null
  return {
    count: matches.length,
    fileName: buildExportFileName(matches, exportFormat.value),
  }
})

/**
 * @brief 打开导出对话框
 * @param mode 导出范围：全部或单场
 * @param item 单场导出时的目标比赛
 */
function openExportDialog(mode: 'all' | 'single', item?: MatchItem) {
  if (mode === 'all') {
    if (!matchItems.value.length) {
      showNotice('info', '还没有可导出的比赛')
      return
    }
    exportFormat.value = 'json'
    exportTarget.value = { mode: 'all' }
    return
  }
  if (!item) return
  exportFormat.value = 'json'
  exportTarget.value = { mode: 'single', id: item.id, name: item.name }
}

/** 执行导出并触发下载 */
function confirmExport() {
  const preview = exportPreview.value
  const matches = collectExportMatches()
  if (!preview || !matches.length) {
    showNotice('error', '没有可导出的比赛记录')
    exportTarget.value = null
    return
  }
  try {
    if (exportFormat.value === 'binary') {
      const bytes = encodeMatchesBinary(matches)
      downloadBytes(bytes, preview.fileName, 'application/octet-stream')
    } else {
      const text = serializeMatchesToJson(matches)
      downloadText(text, preview.fileName)
    }
    showNotice('success', `已导出 ${preview.count} 场比赛：${preview.fileName}`)
  } catch (error) {
    showNotice('error', error instanceof Error ? error.message : '导出失败')
  }
  exportTarget.value = null
}

// ---------- 导入 ----------

const fileInputRef = ref<HTMLInputElement | null>(null)
const importOpen = ref(false)
const importSourceName = ref('')
const importRecords = ref<MatchRecord[]>([])
const importStrategy = ref<ImportStrategy>('copy')

const importPlan = computed(() => planImport(importRecords.value, importStrategy.value))
const importConflicts = computed(() => summarizeImportConflicts(importRecords.value))

/** 本次导入计划中实际会写入的记录数（跳过项不计） */
const importExecutableCount = computed(() => {
  const stats = importPlan.value.stats
  return stats.add + stats.overwrite + stats.copy
})

/** 打开系统文件选择器 */
function openImportPicker() {
  fileInputRef.value?.click()
}

/** 读取并解析所选文件，成功后打开导入确认框 */
async function onImportFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    const buffer = await file.arrayBuffer()
    const { matches } = parseTransferFile(file.name, buffer)
    importRecords.value = matches
    importSourceName.value = file.name
    importStrategy.value = 'copy'
    importOpen.value = true
  } catch (error) {
    showNotice('error', error instanceof Error ? error.message : '导入失败，无法解析文件')
  }
}

/** 关闭导入对话框并清空临时数据 */
function closeImportDialog() {
  importOpen.value = false
  importRecords.value = []
  importSourceName.value = ''
}

/** 确认导入：按所选策略写入本地并刷新列表 */
function confirmImport() {
  if (!importRecords.value.length) return
  const result = importMatches(importRecords.value, importStrategy.value)
  closeImportDialog()
  refreshMatchList()
  if (result.saved > 0) {
    showNotice(
      'success',
      `导入完成：新增 ${result.add} 场，覆盖 ${result.overwrite} 场，副本 ${result.copy} 场，跳过 ${result.skip} 场`,
    )
  } else {
    showNotice('info', `没有导入任何记录：${result.skip} 场因冲突被跳过`)
  }
}

/**
 * @brief 将导入动作转为中文标签
 * @param action 导入动作
 * @returns 中文标签
 */
function actionLabel(action: ImportAction): string {
  switch (action) {
    case 'add':
      return '新增'
    case 'overwrite':
      return '覆盖'
    case 'copy':
      return '副本'
    default:
      return '跳过'
  }
}

// ---------- 页面导航与生命周期 ----------

/** @brief 跳转到新建比赛页面 */
function handleCreate() {
  router.push('/create')
}

/**
 * @brief 进入指定比赛的计时页面
 * @param item 列表中的比赛项
 */
function startMatcher(item: MatchItem) {
  router.push({ name: 'TimerPresent', params: { id: item.id } })
}

onMounted(refreshMatchList)

onBeforeUnmount(() => {
  if (noticeTimer) clearTimeout(noticeTimer)
})
</script>

<style scoped>
.page {
  display: grid;
  gap: 12px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 16px;
  border: 1px solid transparent;
  border-radius: 10px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  text-decoration: none;
  cursor: pointer;
  transition:
    background 160ms ease,
    border-color 160ms ease,
    transform 160ms ease;
}

.btn:active {
  transform: translateY(1px);
}

.btn:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.btn:disabled,
.btn[aria-disabled='true'] {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}

.btn-primary {
  background: var(--primary);
  color: var(--on-primary);
}

.btn-primary:hover {
  background: var(--primary-strong);
}

.btn-secondary {
  color: var(--primary);
  border-color: var(--border);
  background: transparent;
}

.btn-secondary:hover {
  border-color: var(--border-strong);
}

.btn-danger {
  background: var(--danger);
  color: #fff;
}

.btn-danger:hover {
  filter: brightness(0.93);
}

.split {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.split_text {
  min-width: 0;
  flex: 1;
}

p {
  color: var(--text);
  font-size: 14px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.count {
  color: var(--primary-strong);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.notice {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin: 0;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface-2);
  font-size: 13px;
  line-height: 1.6;
}

.notice--success {
  border-color: color-mix(in srgb, var(--success) 40%, var(--border));
  background: color-mix(in srgb, var(--success) 10%, var(--surface));
}

.notice--error {
  border-color: color-mix(in srgb, var(--danger) 40%, var(--border));
  background: color-mix(in srgb, var(--danger) 10%, var(--surface));
}

.notice--info {
  border-color: var(--border-strong);
}

.notice-close {
  flex-shrink: 0;
  border: 0;
  background: transparent;
  color: var(--text-muted);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.notice-close:hover {
  color: var(--text);
}

.card-list {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.card-list_empty-item {
  grid-column: 1 / -1;
  display: grid;
  justify-items: center;
  gap: 12px;
  padding: 48px 16px;
  color: var(--text-subtle);
  font-size: 13px;
  text-align: center;
  border: 1px dashed var(--border);
  border-radius: 14px;
}

.card-list_empty-item p {
  color: var(--text-muted);
  font-size: 13px;
  line-height: 1.8;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);
  transition: border-color 160ms ease;
}

.card:hover {
  border-color: var(--border-strong);
}

.card-link {
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-decoration: none;
}

.card-link:hover .card_title {
  color: var(--primary-strong);
}

.card_title {
  margin: 0;
  font-size: 13px;
  font-weight: 650;
  color: var(--primary);
  transition: color 160ms ease;
}

.card_meta {
  color: var(--text-subtle);
  font-size: 10px;
  flex-shrink: 0;
}

.card-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.mini-btn {
  padding: 4px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 12px;
  line-height: 1.6;
  cursor: pointer;
  transition:
    border-color 160ms ease,
    background 160ms ease,
    color 160ms ease;
}

.mini-btn:hover {
  border-color: var(--border-strong);
  background: var(--surface-2);
}

.mini-btn--danger {
  color: var(--danger);
  border-color: color-mix(in srgb, var(--danger) 35%, var(--border));
}

.mini-btn--danger:hover {
  border-color: var(--danger);
  background: color-mix(in srgb, var(--danger) 10%, var(--surface));
}

.mini-btn:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.card-skeleton {
  pointer-events: none;
  border-color: var(--border);
}

.skeleton {
  background: linear-gradient(
    90deg,
    var(--surface-accent) 25%,
    rgb(22 136 117 / 12%) 50%,
    var(--surface-accent) 75%
  );
  background-size: 200% 100%;
  border-radius: 4px;
  animation: shimmer 1.4s ease-in-out infinite;
}

.skeleton-title {
  height: 14px;
  width: 60%;
}

.skeleton-line {
  height: 10px;
  width: 100%;
}

/* 对话框 */
.dialog-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgb(0 0 0 / 40%);
}

.ws-dialog {
  display: flex;
  flex-direction: column;
  width: min(560px, 100%);
  max-height: min(760px, 90vh);
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);
  box-shadow: var(--shadow-md);
  overflow: hidden;
}

.ws-dialog--sm {
  width: min(440px, 100%);
}

.dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
}

.dialog-head h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
}

.dialog-close {
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}

.dialog-close:hover {
  background: var(--surface-2);
  color: var(--text);
}

.dialog-body {
  display: grid;
  gap: 12px;
  padding: 16px 18px;
  overflow: auto;
}

.dialog-text {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
}

.dialog-warn {
  margin: 0;
  color: var(--warning);
  font-size: 12px;
  line-height: 1.6;
}

.dialog-ok {
  margin: 0;
  color: var(--success);
  font-size: 12px;
  line-height: 1.6;
}

.dialog-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 18px;
  border-top: 1px solid var(--border);
}

.strategy-group {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  border: 0;
}

.strategy-group legend {
  margin-bottom: 6px;
  padding: 0;
  color: var(--text-muted);
  font-size: 12px;
}

.strategy-option {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 10px;
  cursor: pointer;
  transition:
    border-color 160ms ease,
    background 160ms ease;
}

.strategy-option.is-active {
  border-color: var(--primary);
  background: var(--primary-soft);
}

.strategy-option input {
  margin-top: 3px;
  accent-color: var(--primary);
}

.strategy-option span {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.strategy-option strong {
  font-size: 13px;
  font-weight: 600;
}

.strategy-option small {
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.5;
}

.file-preview {
  margin: 0;
  color: var(--text-muted);
  font-size: 12px;
}

.file-preview code {
  color: var(--text);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  word-break: break-all;
}

.plan-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.plan-chip {
  padding: 2px 8px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.7;
}

.plan-chip--warn {
  border-color: color-mix(in srgb, var(--warning) 45%, var(--border));
  color: var(--warning);
}

.plan-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.plan-item {
  display: grid;
  gap: 2px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-left: 3px solid var(--border-strong);
  border-radius: 8px;
}

.plan-item.is-add {
  border-left-color: var(--success);
}

.plan-item.is-overwrite {
  border-left-color: var(--primary);
}

.plan-item.is-copy {
  border-left-color: var(--warning);
}

.plan-item.is-skip {
  border-left-color: var(--text-subtle);
  opacity: 0.75;
}

.plan-item__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.plan-item__head strong {
  font-size: 12px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.plan-badge {
  flex-shrink: 0;
  color: var(--text-muted);
  font-size: 11px;
}

.plan-note {
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.5;
  word-break: break-word;
}
</style>
