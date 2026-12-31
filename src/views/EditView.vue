<template>
  <div v-if="ready" class="page">
    <header class="page-heading">
      <h1>编辑比赛</h1>
      <p v-if="matchName">{{ matchName }}</p>
    </header>

    <section class="match-info">
      <div class="input-group">
        <label class="text-label" for="matchNameInput"
          ><span class="required-star">*</span>比赛名称：</label
        >
        <input
          id="matchNameInput"
          v-model="matchName"
          class="text-input"
          name="matchName"
          placeholder="输入比赛名称"
        />
        <p v-if="nameConflictTip" class="field-hint" role="status">{{ nameConflictTip }}</p>
      </div>
      <div class="input-group">
        <label class="text-label" for="matchDescInput"
          ><span class="required-star"> </span>比赛描述：</label
        >
        <input
          id="matchDescInput"
          v-model="matchDesc"
          class="text-input"
          name="matchDesc"
          placeholder="输入比赛描述"
        />
      </div>
      <div class="input-group">
        <label class="text-label" for="proViewInput"
          ><span class="required-star">*</span>正方辩题：</label
        >
        <input
          id="proViewInput"
          v-model="proView"
          class="text-input"
          name="proView"
          placeholder="输入正方辩题"
        />
      </div>
      <div class="input-group">
        <label class="text-label" for="conViewInput"
          ><span class="required-star">*</span>反方辩题：</label
        >
        <input
          id="conViewInput"
          v-model="conView"
          class="text-input"
          name="conView"
          placeholder="输入反方辩题"
        />
      </div>
    </section>

    <section class="timeline-section">
      <div class="section-head">
        <div>
          <h2>比赛流程</h2>
          <p class="section-desc">共 {{ timeline.length }} 个环节，按顺序展示</p>
        </div>
        <button type="button" class="btn btn-primary" @click="openDialog">添加环节</button>
      </div>

      <p v-if="!timeline.length" class="empty-timeline">
        还没有环节，点击「添加环节」从组件库选择并拖入流程。
      </p>

      <ol v-else class="timeline-list">
        <li v-for="(item, index) in timeline" :key="index" class="timeline-item">
          <div class="timeline-row">
            <span class="timeline-index">{{ index + 1 }}</span>
            <div class="timeline-summary">
              <strong>{{ labelOf(item.componentKey) }}</strong>
              <span>{{ summaryOf(item) }}</span>
            </div>
            <div class="row-actions">
              <button
                type="button"
                class="mini-btn"
                title="上移"
                :disabled="index === 0"
                @click="moveTimeline(index, -1)"
              >
                ↑
              </button>
              <button
                type="button"
                class="mini-btn"
                title="下移"
                :disabled="index === timeline.length - 1"
                @click="moveTimeline(index, 1)"
              >
                ↓
              </button>
              <button type="button" class="mini-btn" @click="toggleExpand(index)">
                {{ expandedIndex === index ? '收起' : '编辑' }}
              </button>
              <button
                type="button"
                class="mini-btn mini-btn--danger"
                @click="removeTimeline(index)"
              >
                删除
              </button>
            </div>
          </div>
          <div v-if="expandedIndex === index" class="timeline-editor">
            <component
              :is="editOf(item.componentKey)"
              :model="item.data as any"
              @update="updateTimelineItem(index, $event)"
            />
          </div>
        </li>
      </ol>
    </section>

    <div class="button-box">
      <button type="button" class="btn btn-secondary" @click="handleCancel">取消</button>
      <button type="button" class="btn btn-primary" @click="handleNext">保存</button>
      <button type="button" class="btn btn-primary" @click="handleStart">保存并开始</button>
    </div>

    <Teleport to="body">
      <div v-if="dialogOpen" class="dialog-overlay" @click.self="closeDialog">
        <div class="editor-dialog" role="dialog" aria-modal="true" aria-label="管理比赛环节">
          <header class="dialog-head">
            <h2>添加环节</h2>
            <button type="button" class="dialog-close" aria-label="关闭" @click="closeDialog">
              ×
            </button>
          </header>

          <div class="dialog-body">
            <section class="library-pane">
              <h3>已注册组件</h3>
              <p class="pane-hint">
                拖拽组件到右侧流程列表，或点击「添加」；点击「展开编辑」可预览该组件的编辑表单。
              </p>
              <ul class="library-list">
                <li
                  v-for="comp in registeredComponents"
                  :key="comp.key"
                  class="library-item"
                  draggable="true"
                  @dragstart="onDragStart($event, comp.key)"
                  @dragend="onDragEnd"
                >
                  <div class="library-head">
                    <span class="drag-handle" aria-hidden="true">⋮⋮</span>
                    <div class="library-info">
                      <strong>{{ comp.label }}</strong>
                      <span>{{ comp.description }}</span>
                    </div>
                    <div class="row-actions">
                      <button type="button" class="mini-btn" @click="togglePreview(comp.key)">
                        {{ previewKey === comp.key ? '收起' : '展开编辑' }}
                      </button>
                      <button type="button" class="mini-btn" @click="appendComponent(comp.key)">
                        添加
                      </button>
                    </div>
                  </div>
                  <div v-if="previewKey === comp.key" class="library-preview">
                    <component
                      :is="comp.edit"
                      :model="previewModels[comp.key]"
                      @update="updatePreview(comp.key, $event)"
                    />
                  </div>
                </li>
              </ul>
            </section>

            <section
              class="flow-pane"
              :class="{ 'is-drag-over': draggingKey !== null }"
              @dragover.prevent
              @drop.prevent="onDropAtEnd"
            >
              <h3>当前流程</h3>
              <p class="pane-hint">
                每项可展开编辑、调整顺序或删除；从左侧拖入组件可插入到对应位置。
              </p>

              <p v-if="!draftTimeline.length" class="flow-empty">把左侧组件拖到这里</p>

              <ol v-else class="flow-list">
                <li
                  v-for="(item, index) in draftTimeline"
                  :key="index"
                  class="flow-item"
                  :class="{ 'is-drop-target': dragOverIndex === index }"
                  @dragover.prevent="dragOverIndex = index"
                  @dragleave="onDragLeave(index)"
                  @drop.stop.prevent="onDropAt($event, index)"
                >
                  <div class="flow-row">
                    <span class="timeline-index">{{ index + 1 }}</span>
                    <div class="timeline-summary">
                      <strong>{{ labelOf(item.componentKey) }}</strong>
                      <span>{{ summaryOf(item) }}</span>
                    </div>
                    <div class="row-actions">
                      <button
                        type="button"
                        class="mini-btn"
                        title="上移"
                        :disabled="index === 0"
                        @click="moveDraft(index, -1)"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        class="mini-btn"
                        title="下移"
                        :disabled="index === draftTimeline.length - 1"
                        @click="moveDraft(index, 1)"
                      >
                        ↓
                      </button>
                      <button type="button" class="mini-btn" @click="toggleDraftExpand(index)">
                        {{ draftExpanded === index ? '收起' : '编辑' }}
                      </button>
                      <button
                        type="button"
                        class="mini-btn mini-btn--danger"
                        @click="removeDraft(index)"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                  <div v-if="draftExpanded === index" class="timeline-editor">
                    <component
                      :is="editOf(item.componentKey)"
                      :model="item.data as any"
                      @update="updateDraftItem(index, $event)"
                    />
                  </div>
                </li>
              </ol>
            </section>
          </div>

          <footer class="dialog-foot">
            <button type="button" class="btn btn-secondary" @click="closeDialog">取消</button>
            <button type="button" class="btn btn-primary" @click="confirmDialog">完成</button>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
/**
 * @file EditView.vue
 * @brief 编辑比赛页面
 * @details 编辑比赛信息与流程（timeline）；支持从组件库拖拽/点击添加环节、
 * 环节排序/展开编辑/删除；保存后写回 localStorage。
 */
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  getMatchById,
  isMatchNameTaken,
  saveMatch,
  suggestUniqueMatchName,
} from '@/utils/matchStorage'
import type { MatchRecord, TimerRecord } from '@/types/match'
import {
  timerRegistry,
  createTimerRecord,
  getRegisteredComponents,
  type TimerComponentKey,
} from '@/utils/componentRegistry'

const route = useRoute()
const router = useRouter()

const rawId = route.params.id
const matchId = typeof rawId === 'string' ? rawId : ''
const loadedMatch = matchId ? getMatchById(matchId) : null
const ready = ref(!!loadedMatch)

if (!loadedMatch) {
  router.replace('/workspace')
}

const matchName = ref(loadedMatch?.name ?? '')
const matchDesc = ref(loadedMatch?.desc ?? '')
const proView = ref(loadedMatch?.proView ?? '')
const conView = ref(loadedMatch?.conView ?? '')

/** 名称冲突提示：保存时若与其他比赛重名，将自动追加「（2）」等后缀 */
const nameConflictTip = computed(() => {
  const name = matchName.value.trim()
  if (!name || !loadedMatch || !isMatchNameTaken(name, loadedMatch.id)) return ''
  return `已存在同名比赛，保存时将自动重命名为「${suggestUniqueMatchName(name, loadedMatch.id)}」`
})

/**
 * @brief 深拷贝一条环节记录，避免编辑草稿时污染原数据
 * @param record 待拷贝的计时器记录
 * @returns 数据独立的记录副本
 */
function cloneRecord(record: TimerRecord): TimerRecord {
  return {
    componentKey: record.componentKey,
    data: JSON.parse(JSON.stringify(record.data ?? null)),
  }
}

const timeline = ref<TimerRecord[]>(loadedMatch ? loadedMatch.timeline.map(cloneRecord) : [])
const expandedIndex = ref<number | null>(null)

const registeredComponents = getRegisteredComponents()

/**
 * @brief 获取环节组件的中文名称
 * @param key 组件注册标识
 * @returns 组件名称；未注册时回退为原始 key
 */
function labelOf(key: string): string {
  return timerRegistry[key as TimerComponentKey]?.label ?? key
}

/**
 * @brief 获取环节对应的编辑组件
 * @param key 组件注册标识
 * @returns 编辑组件；未注册时回退为文字环节编辑组件
 */
function editOf(key: string) {
  return timerRegistry[key as TimerComponentKey]?.edit ?? timerRegistry.noTimer.edit
}

/**
 * @brief 生成环节记录的摘要文案
 * @param record 计时器记录
 * @returns 用于列表展示的摘要文本
 */
function summaryOf(record: TimerRecord): string {
  const data = (record.data ?? {}) as Record<string, unknown>
  const title = typeof data.title === 'string' && data.title ? data.title : '未命名'
  switch (record.componentKey) {
    case 'singleTimer':
      return `${title} · ${String(data.duration ?? 0)} 秒`
    case 'doubleTimer':
      return `${title} · ${String(data.proLabel ?? '正方')} ${String(data.proDuration ?? 0)} 秒 / ${String(data.conLabel ?? '反方')} ${String(data.conDuration ?? 0)} 秒`
    case 'noTimer': {
      const subtitle =
        typeof data.subtitle === 'string' && data.subtitle ? ` · ${data.subtitle}` : ''
      return `${title}${subtitle}`
    }
    default:
      return title
  }
}

/** @brief 展开或收起指定环节的编辑区 */
function toggleExpand(index: number) {
  expandedIndex.value = expandedIndex.value === index ? null : index
}

/**
 * @brief 在流程列表中移动环节
 * @param index 当前下标
 * @param delta 移动方向（-1 上移，1 下移）
 */
function moveTimeline(index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= timeline.value.length) return
  const next = [...timeline.value]
  ;[next[index], next[target]] = [next[target]!, next[index]!]
  timeline.value = next
  expandedIndex.value = null
}

/** @brief 从流程列表中移除指定环节 */
function removeTimeline(index: number) {
  timeline.value = timeline.value.filter((_, i) => i !== index)
  expandedIndex.value = null
}

/**
 * @brief 更新流程列表指定环节的数据
 * @param index 环节下标
 * @param value 编辑组件回传的新数据
 */
function updateTimelineItem(index: number, value: unknown) {
  const item = timeline.value[index]
  if (item) item.data = value
}

// ---------- 添加环节对话框 ----------

const dialogOpen = ref(false)
const draftTimeline = ref<TimerRecord[]>([])
const draftExpanded = ref<number | null>(null)
const dragOverIndex = ref<number | null>(null)
const draggingKey = ref<TimerComponentKey | null>(null)
const previewKey = ref<TimerComponentKey | null>(null)
const previewModels = reactive<Record<string, unknown>>({})

/** @brief 重置组件库中各编辑组件的预览数据 */
function resetPreviews() {
  for (const comp of registeredComponents) {
    previewModels[comp.key] = comp.createDefaultData()
  }
  previewKey.value = null
}

/** @brief 打开添加环节对话框，并把当前流程复制为草稿 */
function openDialog() {
  draftTimeline.value = timeline.value.map(cloneRecord)
  draftExpanded.value = null
  dragOverIndex.value = null
  resetPreviews()
  dialogOpen.value = true
}

/** @brief 关闭对话框并清理拖拽与预览状态（不改动正式流程） */
function closeDialog() {
  dialogOpen.value = false
  draftExpanded.value = null
  dragOverIndex.value = null
  draggingKey.value = null
  previewKey.value = null
}

/** @brief 将草稿流程应用到正式流程并关闭对话框 */
function confirmDialog() {
  timeline.value = draftTimeline.value.map(cloneRecord)
  expandedIndex.value = null
  closeDialog()
}

/**
 * @brief 展开或收起组件库中某组件的预览表单
 * @param key 组件注册标识
 */
function togglePreview(key: TimerComponentKey) {
  previewKey.value = previewKey.value === key ? null : key
}

/**
 * @brief 更新组件库预览表单的数据
 * @param key 组件注册标识
 * @param value 编辑组件回传的新数据
 */
function updatePreview(key: TimerComponentKey, value: unknown) {
  previewModels[key] = value
}

/**
 * @brief 向草稿流程末尾追加一个默认环节
 * @param key 组件注册标识
 */
function appendComponent(key: TimerComponentKey) {
  draftTimeline.value.push(createTimerRecord(key))
}

/** @brief 展开或收起草稿流程中指定环节的编辑区 */
function toggleDraftExpand(index: number) {
  draftExpanded.value = draftExpanded.value === index ? null : index
}

/**
 * @brief 在草稿流程中移动环节
 * @param index 当前下标
 * @param delta 移动方向（-1 上移，1 下移）
 */
function moveDraft(index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= draftTimeline.value.length) return
  const next = [...draftTimeline.value]
  ;[next[index], next[target]] = [next[target]!, next[index]!]
  draftTimeline.value = next
  draftExpanded.value = null
}

/** @brief 从草稿流程中移除指定环节 */
function removeDraft(index: number) {
  draftTimeline.value = draftTimeline.value.filter((_, i) => i !== index)
  draftExpanded.value = null
}

/**
 * @brief 更新草稿流程指定环节的数据
 * @param index 环节下标
 * @param value 编辑组件回传的新数据
 */
function updateDraftItem(index: number, value: unknown) {
  const item = draftTimeline.value[index]
  if (item) item.data = value
}

// ---------- 拖拽 ----------

/**
 * @brief 记录开始拖拽的组件类型并写入 dataTransfer
 * @param event 拖拽事件
 * @param key 组件注册标识
 */
function onDragStart(event: DragEvent, key: TimerComponentKey) {
  draggingKey.value = key
  if (event.dataTransfer) {
    event.dataTransfer.setData('text/plain', key)
    event.dataTransfer.effectAllowed = 'copy'
  }
}

/** @brief 结束拖拽时清理拖拽与落点状态 */
function onDragEnd() {
  draggingKey.value = null
  dragOverIndex.value = null
}

/**
 * @brief 从拖拽事件中解析被拖入的组件标识
 * @param event 拖拽事件
 * @returns 合法的组件注册标识；无法解析时返回 null
 */
function resolveDraggedKey(event: DragEvent): TimerComponentKey | null {
  const raw = event.dataTransfer?.getData('text/plain') || draggingKey.value
  if (raw && raw in timerRegistry) return raw as TimerComponentKey
  return draggingKey.value && draggingKey.value in timerRegistry ? draggingKey.value : null
}

/**
 * @brief 在草稿流程指定位置插入新环节
 * @param index 插入位置（自动限制在合法范围内）
 * @param key 组件注册标识
 */
function insertAt(index: number, key: TimerComponentKey) {
  const item = createTimerRecord(key)
  const next = [...draftTimeline.value]
  next.splice(Math.min(Math.max(index, 0), next.length), 0, item)
  draftTimeline.value = next
  draftExpanded.value = null
}

/**
 * @brief 处理拖放：将组件插入到指定环节之前
 * @param event 拖放事件
 * @param index 目标位置下标
 */
function onDropAt(event: DragEvent, index: number) {
  const key = resolveDraggedKey(event)
  if (key) insertAt(index, key)
  dragOverIndex.value = null
  draggingKey.value = null
}

/**
 * @brief 处理拖放到流程末尾：追加新环节
 * @param event 拖放事件
 */
function onDropAtEnd(event: DragEvent) {
  if (!draggingKey.value && !event.dataTransfer?.types?.includes('text/plain')) return
  const key = resolveDraggedKey(event)
  if (key) insertAt(draftTimeline.value.length, key)
  dragOverIndex.value = null
  draggingKey.value = null
}

/**
 * @brief 拖拽离开目标环节时清除落点高亮
 * @param index 离开的环节下标
 */
function onDragLeave(index: number) {
  if (dragOverIndex.value === index) dragOverIndex.value = null
}

// ---------- 保存 / 取消 ----------

/** @brief 取消编辑并返回工作区 */
function handleCancel() {
  router.push('/workspace')
}

/**
 * @brief 校验表单、写回本地存储并返回更新后的赛事记录
 * @returns 更新后的赛事记录；必填项缺失时提示并返回 null
 */
function persistMatch(): MatchRecord | null {
  if (!loadedMatch) return null
  const name = matchName.value.trim()
  const desc = matchDesc.value.trim()
  const pro = proView.value.trim()
  const con = conView.value.trim()

  if (!name || !pro || !con) {
    alert('请填写比赛名称、正方辩题和反方辩题')
    return null
  }

  const updated: MatchRecord = {
    ...loadedMatch,
    name: suggestUniqueMatchName(name, loadedMatch.id),
    desc,
    proView: pro,
    conView: con,
    timeline: timeline.value.map(cloneRecord),
  }
  saveMatch(updated)
  return updated
}

/** @brief 保存修改并返回工作区 */
function handleNext() {
  if (!persistMatch()) return
  router.push('/workspace')
}

/** @brief 保存修改并直接进入计时页面 */
function handleStart() {
  const updated = persistMatch()
  if (!updated) return
  router.push({ name: 'TimerPresent', params: { id: updated.id } })
}
</script>

<style scoped>
.page {
  display: grid;
  gap: 28px;
}

.page-heading {
  display: grid;
  justify-items: start;
  gap: 6px;
}

.page-heading h1 {
  margin: 0;
  color: var(--text);
  font-family: Georgia, 'Songti SC', 'SimSun', serif;
  font-size: clamp(30px, 4vw, 42px);
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1.25;
}

.page-heading p {
  margin: 0;
  color: var(--text-muted);
  font-size: 13px;
}

.match-info {
  display: grid;
  gap: 14px;
}

.input-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.field-hint {
  flex-basis: 100%;
  margin: 0;
  padding-left: calc(5rem + 0.75rem);
  color: var(--warning);
  font-size: 12px;
  line-height: 1.6;
}

.text-label {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  font-size: 14px;
}

.required-star {
  width: 1rem;
  color: var(--danger);
}

.text-input {
  flex: 1 1 0%;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  outline: none;
}

.timeline-section {
  display: grid;
  gap: 12px;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.section-head h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 650;
}

.section-desc {
  margin: 4px 0 0;
  color: var(--text-muted);
  font-size: 12px;
}

.empty-timeline {
  margin: 0;
  padding: 24px 16px;
  border: 1px dashed var(--border-strong);
  border-radius: 10px;
  color: var(--text-muted);
  font-size: 13px;
  text-align: center;
}

.timeline-list,
.flow-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline-item,
.flow-item {
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}

.timeline-row,
.flow-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
}

.timeline-index {
  display: grid;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  place-items: center;
  border-radius: 50%;
  background: var(--surface-accent);
  color: var(--primary-strong);
  font-size: 12px;
  font-weight: 700;
}

.timeline-summary {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}

.timeline-summary strong {
  font-size: 13px;
  font-weight: 600;
}

.timeline-summary span {
  overflow: hidden;
  color: var(--text-muted);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row-actions {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  gap: 6px;
}

.mini-btn {
  padding: 4px 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--control-bg);
  color: var(--text);
  font-size: 12px;
  line-height: 1.4;
  cursor: pointer;
}

.mini-btn:hover:not(:disabled) {
  border-color: var(--border-strong);
  background: var(--surface-2);
}

.mini-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.mini-btn--danger {
  color: var(--danger);
}

.timeline-editor,
.library-preview {
  padding: 12px;
  border-top: 1px solid var(--border);
}

.button-box {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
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
  cursor: pointer;
  transition:
    background 160ms ease,
    border-color 160ms ease;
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

.editor-dialog {
  display: flex;
  flex-direction: column;
  width: min(1040px, 100%);
  max-height: min(760px, 90vh);
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);
  box-shadow: var(--shadow-md);
  overflow: hidden;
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
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
  padding: 16px 18px;
  overflow: auto;
}

.library-pane,
.flow-pane {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  min-height: 280px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 10px;
}

.flow-pane.is-drag-over {
  border-color: var(--primary);
}

.library-pane h3,
.flow-pane h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.pane-hint {
  margin: 0;
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.6;
}

.library-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.library-item {
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  cursor: grab;
}

.library-item:active {
  cursor: grabbing;
}

.library-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
}

.drag-handle {
  flex-shrink: 0;
  color: var(--text-subtle);
  font-size: 14px;
  letter-spacing: -2px;
  user-select: none;
}

.library-info {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}

.library-info strong {
  font-size: 13px;
  font-weight: 600;
}

.library-info span {
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.5;
}

.flow-empty {
  display: grid;
  flex: 1;
  place-items: center;
  margin: 0;
  border: 1px dashed var(--border-strong);
  border-radius: 8px;
  color: var(--text-muted);
  font-size: 13px;
}

.flow-item.is-drop-target {
  border-color: var(--primary);
  box-shadow: 0 -2px 0 var(--primary);
}

.dialog-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 18px;
  border-top: 1px solid var(--border);
}

/* 子组件编辑表单通用样式 */
:deep(.edit-form) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 14px;
}

:deep(.edit-field) {
  display: grid;
  gap: 4px;
  min-width: 0;
}

:deep(.edit-field--full) {
  grid-column: 1 / -1;
}

:deep(.edit-label) {
  color: var(--text-muted);
  font-size: 12px;
}

:deep(.edit-input) {
  width: 100%;
  padding: 6px 8px;
  border-radius: 6px;
  font-size: 13px;
  outline: none;
}

:deep(.edit-input:focus) {
  border-color: var(--control-focus);
}

@media (max-width: 760px) {
  .dialog-body {
    grid-template-columns: 1fr;
  }

  .timeline-row,
  .flow-row {
    flex-wrap: wrap;
  }

  .timeline-summary {
    flex-basis: calc(100% - 40px);
  }

  :deep(.edit-form) {
    grid-template-columns: 1fr;
  }
}
</style>
