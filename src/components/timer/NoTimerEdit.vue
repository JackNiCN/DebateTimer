<!--
  @file NoTimerEdit.vue
  @brief 文字环节编辑组件
  @details 编辑标题与副标题，修改时 emit('update', 新数据)。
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
        @input="updateField('title', $event)"
      />
    </label>
    <label class="edit-field">
      <span class="edit-label">副标题</span>
      <input
        class="edit-input"
        type="text"
        :value="model.subtitle"
        placeholder="输入副标题"
        @input="updateField('subtitle', $event)"
      />
    </label>
  </div>
</template>

<script setup lang="ts">
import type { NoTimerData } from '@/types/timer'

/** 组件属性：文字环节数据 */
const props = defineProps<{
  /** 正在编辑的文字环节数据 */
  model: NoTimerData
}>()

/** 组件事件：数据变更时回传新对象 */
const emit = defineEmits<{
  (e: 'update', value: NoTimerData): void
}>()

/**
 * @brief 更新指定文本字段并回传新数据
 * @param key 字段名（title / subtitle）
 * @param event 输入事件
 */
function updateField<K extends keyof NoTimerData>(key: K, event: Event) {
  const value = (event.target as HTMLInputElement).value
  emit('update', { ...props.model, [key]: value })
}
</script>
