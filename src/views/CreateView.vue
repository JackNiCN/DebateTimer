<template>
  <div class="page">
    <header class="page-heading">
      <h1>创建一个新的计时器</h1>
    </header>

    <div class="input-group">
      <label class="text-label" for="matchNameInput"
        ><span class="required-star">*</span>比赛名称：</label
      >
      <input
        id="matchNameInput"
        v-model="matchName"
        type="text"
        placeholder="输入比赛名称"
        class="text-input"
        name="matchName"
      />
      <p v-if="nameConflictTip" class="field-hint" role="status">{{ nameConflictTip }}</p>
    </div>

    <div class="input-group">
      <label class="text-label" for="matchDescInput"
        ><span class="required-star"></span>比赛描述：</label
      >
      <input
        id="matchDescInput"
        v-model="matchDesc"
        type="text"
        placeholder="输入比赛描述"
        class="text-input"
        name="matchDesc"
      />
    </div>

    <div class="input-group">
      <label class="text-label" for="proViewInput"
        ><span class="required-star">*</span>正方辩题：</label
      >
      <input
        id="proViewInput"
        v-model="proView"
        type="text"
        placeholder="输入正方辩题"
        class="text-input"
        name="proView"
      />
    </div>

    <div class="input-group">
      <label class="text-label" for="conViewInput"
        ><span class="required-star">*</span>反方辩题：</label
      >
      <input
        id="conViewInput"
        v-model="conView"
        type="text"
        placeholder="输入反方辩题"
        class="text-input"
        name="conView"
      />
    </div>

    <div class="button-box">
      <button class="btn btn-secondary" @click="handleCancel">取消</button>
      <button class="btn btn-primary" @click="handleNext">下一步</button>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * @file CreateView.vue
 * @brief 新建比赛页面
 * @details 填写比赛名称、描述与正反方辩题，校验后创建空 timeline 的 MatchRecord
 * 写入 localStorage，并跳转到编辑页。
 */
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  createMatchId,
  isMatchNameTaken,
  saveMatch,
  suggestUniqueMatchName,
} from '@/utils/matchStorage'
import type { MatchRecord } from '@/types/match'

const router = useRouter()

const matchName = ref('')
const matchDesc = ref('')
const proView = ref('')
const conView = ref('')

/** 名称冲突提示：输入的名称已存在时，提前告知将自动重命名后的结果 */
const nameConflictTip = computed(() => {
  const name = matchName.value.trim()
  if (!name || !isMatchNameTaken(name)) return ''
  return `已存在同名比赛，创建时将自动重命名为「${suggestUniqueMatchName(name)}」`
})

/** @brief 取消创建并返回工作区 */
function handleCancel() {
  router.push('/workspace')
}

/** @brief 校验表单、创建空流程的比赛记录并进入编辑页 */
function handleNext() {
  const name = matchName.value.trim()
  const desc = matchDesc.value.trim()
  const pro = proView.value.trim()
  const con = conView.value.trim()

  if (!name || !pro || !con) {
    alert('请填写比赛名称、正方辩题和反方辩题')
    return
  }

  const match: MatchRecord = {
    id: createMatchId(),
    name: suggestUniqueMatchName(name),
    desc,
    proView: pro,
    conView: con,
    timeline: [],
  }
  saveMatch(match)
  router.push({ name: 'EditMatch', params: { id: match.id } })
}
</script>

<style scoped>
.page {
  display: grid;
  gap: 34px;
}

.page-heading {
  display: grid;
  justify-items: start;
  gap: 12px;
}

.page-heading h1 {
  color: var(--text);
  font-family: Georgia, 'Songti SC', 'SimSun', serif;
  font-size: clamp(32px, 4vw, 46px);
  font-weight: 500;
  letter-spacing: -0.045em;
  line-height: 1.28;
}

.input-group {
  display: flex;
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
}

.btn-secondary:hover {
  border-color: var(--border-strong);
}

.button-box {
  display: inline-flex;
  justify-content: right;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
}
</style>
