<!--
  @file SingleTimerEdit.vue
  @brief 单方计时编辑组件
  @details 编辑标题与计时时长（秒），修改时 emit('update', 新数据)。
-->
<template>
  <div class="edit-form">
    <label class="edit-field">
      <span class="edit-label">标题</span>
      <input
        class="edit-input"
        type="text"
        :value="model.title"
        placeholder="输入标题"
        @input="updateTitle"
      />
    </label>
    <label class="edit-field">
      <span class="edit-label">计时时长（秒）</span>
      <input
        class="edit-input"
        type="number"
        min="0"
        step="1"
        :value="model.duration"
        @input="updateDuration"
      />
    </label>
  </div>
</template>

<script setup lang="ts">
import type { SingleTimerData } from '@/types/timer'

/** 组件属性：单方计时数据 */
const props = defineProps<{
  /** 正在编辑的单方计时数据 */
  model: SingleTimerData
}>()

/** 组件事件：数据变更时回传新对象 */
const emit = defineEmits<{
  (e: 'update', value: SingleTimerData): void
}>()

/**
 * @brief 更新标题字段并回传新数据
 * @param event 输入事件
 */
function updateTitle(event: Event) {
  const value = (event.target as HTMLInputElement).value
  emit('update', { ...props.model, title: value })
}

/**
 * @brief 更新计时时长字段并回传新数据
 * @param event 输入事件
 * @details 非数字输入回退为 0，小数四舍五入、负数归零。
 */
function updateDuration(event: Event) {
  const raw = Number((event.target as HTMLInputElement).value)
  const duration = Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0
  emit('update', { ...props.model, duration })
}
</script>
