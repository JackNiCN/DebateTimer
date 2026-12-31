<!--
  @file DoubleTimerEdit.vue
  @brief 双方计时编辑组件
  @details 编辑标题、正反方名称与各自时长（秒），修改时 emit('update', 新数据)。
-->
<template>
  <div class="edit-form">
    <label class="edit-field edit-field--full">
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
      <span class="edit-label">正方名称</span>
      <input
        class="edit-input"
        type="text"
        :value="model.proLabel"
        placeholder="正方"
        @input="updateProLabel"
      />
    </label>
    <label class="edit-field">
      <span class="edit-label">正方时长（秒）</span>
      <input
        class="edit-input"
        type="number"
        min="0"
        step="1"
        :value="model.proDuration"
        @input="updateProDuration"
      />
    </label>
    <label class="edit-field">
      <span class="edit-label">反方名称</span>
      <input
        class="edit-input"
        type="text"
        :value="model.conLabel"
        placeholder="反方"
        @input="updateConLabel"
      />
    </label>
    <label class="edit-field">
      <span class="edit-label">反方时长（秒）</span>
      <input
        class="edit-input"
        type="number"
        min="0"
        step="1"
        :value="model.conDuration"
        @input="updateConDuration"
      />
    </label>
  </div>
</template>

<script setup lang="ts">
import type { DoubleTimerData } from '@/types/timer'

/** 组件属性：双方计时数据 */
const props = defineProps<{
  /** 正在编辑的双方计时数据 */
  model: DoubleTimerData
}>()

/** 组件事件：数据变更时回传新对象 */
const emit = defineEmits<{
  (e: 'update', value: DoubleTimerData): void
}>()

/**
 * @brief 解析时长输入框的值为非负整数秒
 * @param event 输入事件
 * @returns 合法秒数；非法输入返回 0
 */
function toDuration(event: Event): number {
  const raw = Number((event.target as HTMLInputElement).value)
  return Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0
}

/**
 * @brief 更新标题字段并回传新数据
 * @param event 输入事件
 */
function updateTitle(event: Event) {
  emit('update', { ...props.model, title: (event.target as HTMLInputElement).value })
}

/**
 * @brief 更新正方名称并回传新数据
 * @param event 输入事件
 */
function updateProLabel(event: Event) {
  emit('update', { ...props.model, proLabel: (event.target as HTMLInputElement).value })
}

/**
 * @brief 更新反方名称并回传新数据
 * @param event 输入事件
 */
function updateConLabel(event: Event) {
  emit('update', { ...props.model, conLabel: (event.target as HTMLInputElement).value })
}

/**
 * @brief 更新正方时长并回传新数据
 * @param event 输入事件
 */
function updateProDuration(event: Event) {
  emit('update', { ...props.model, proDuration: toDuration(event) })
}

/**
 * @brief 更新反方时长并回传新数据
 * @param event 输入事件
 */
function updateConDuration(event: Event) {
  emit('update', { ...props.model, conDuration: toDuration(event) })
}
</script>
