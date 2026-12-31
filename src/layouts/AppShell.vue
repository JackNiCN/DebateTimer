<script setup lang="ts">
/**
 * @file AppShell.vue
 * @brief 应用外壳布局
 * @details 提供侧栏导航、顶部面包屑与底部主题切换，
 * 中间内容区渲染当前路由对应的子页面。
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useDark } from '@/composables/useDark'

const route = useRoute()
const { isDark, setMode } = useDark()

/** 侧栏导航项配置 */
const navigation = [
  { label: '首页', path: '/', icon: '⌂' },
  { label: '工作区', path: '/workspace', icon: '✉' },
  { label: '设置', path: '/settings', icon: '⚙' },
  { label: '关于', path: '/about', icon: 'ⓘ' },
]

/** 路由名称 -> 顶部标题 */
const titleMap: Record<string, string> = {
  Home: '首页',
  WorkSpace: '工作区',
  Create: '新建比赛',
  EditMatch: '编辑比赛',
  Settings: '设置',
  About: '关于',
}

/** 子页面路由名称 -> 应高亮的侧栏导航路径 */
const navPathMap: Record<string, string> = {
  Create: '/workspace',
  EditMatch: '/workspace',
}

/** 当前页面标题（用于顶部栏展示） */
const pageTitle = computed(() => {
  const name = route.name as string | undefined
  if (name && titleMap[name]) return titleMap[name]
  return navigation.find((item) => item.path === route.path)?.label ?? '首页'
})

/** 当前应高亮的侧栏导航路径 */
const activeNavPath = computed(() => {
  const name = route.name as string | undefined
  if (name && navPathMap[name]) return navPathMap[name]
  return route.path
})

/**
 * @brief 判断指定导航路径是否为当前激活项
 * @param path 导航路径
 * @returns 是否处于激活状态
 */
function isActive(path: string) {
  return activeNavPath.value === path
}
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <RouterLink class="brand" to="/" aria-label="辩论计时器首页">
        <img class="brand-mark" src="/favicon.ico" alt="" aria-hidden="true" />
        <span class="brand-copy">
          <strong>辩论计时器</strong>
          <small>DEBATE TIMER</small>
        </span>
      </RouterLink>

      <nav class="primary-nav" aria-label="主导航">
        <RouterLink
          v-for="item in navigation"
          :key="item.path"
          :to="item.path"
          class="nav-link"
          :class="{ 'is-active': isActive(item.path) }"
          :aria-current="isActive(item.path) ? 'page' : undefined"
        >
          <span class="nav-icon" aria-hidden="true">{{ item.icon }}</span>
          <span>{{ item.label }}</span>
          <span v-if="isActive(item.path)" class="nav-indicator" aria-hidden="true"></span>
        </RouterLink>
      </nav>

      <div class="sidebar-note">
        <span class="note-mark" aria-hidden="true">✦</span>
        <p>让每一次表达，<br />都有清晰的节奏。</p>
        <span class="note-caption">SPEAK WITH PURPOSE</span>
      </div>
      <div class="sidebar-version">简洁 · 专注 · 有序</div>
    </aside>

    <div class="workspace">
      <header class="topbar">
        <div class="breadcrumb">
          <strong>{{ pageTitle }}</strong>
        </div>
      </header>

      <main class="page-content">
        <RouterView />
      </main>

      <footer class="theme-footer">
        <div class="theme-description">
          <span class="theme-icon" aria-hidden="true">◐</span>
          <span>
            <strong>外观</strong>
            <small>选择你偏好的显示模式</small>
          </span>
        </div>
        <div class="theme-options" role="group" aria-label="显示模式">
          <button
            type="button"
            class="theme-option"
            :class="{ 'is-selected': !isDark }"
            :aria-pressed="!isDark"
            @click="setMode('light')"
          >
            <span aria-hidden="true">☀</span>
            浅色
          </button>
          <button
            type="button"
            class="theme-option"
            :class="{ 'is-selected': isDark }"
            :aria-pressed="isDark"
            @click="setMode('dark')"
          >
            <span aria-hidden="true">☾</span>
            深色
          </button>
        </div>
      </footer>
    </div>
  </div>
</template>

<style>
.app-shell {
  display: flex;
  min-height: 100vh;
  background: var(--bg);
}

.sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 2;
  display: flex;
  width: 252px;
  flex-direction: column;
  padding: 28px 18px 20px;
  border-right: 1px solid var(--border);
  background: var(--sidebar-bg);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 10px 38px;
  color: var(--text);
  text-decoration: none;
}

.brand-mark {
  display: block;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 10px;
  object-fit: contain;
}

.brand-copy,
.theme-description > span:last-child {
  display: grid;
  gap: 3px;
}

.brand-copy strong {
  font-size: 14px;
  letter-spacing: 0.02em;
}

.brand-copy small {
  color: var(--text-subtle);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.16em;
}

.nav-caption {
  padding: 0 12px 10px;
  color: var(--text-subtle);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.primary-nav {
  display: grid;
  gap: 5px;
}

.nav-link {
  position: relative;
  display: flex;
  min-height: 44px;
  align-items: center;
  gap: 12px;
  padding: 0 12px;
  border-radius: 10px;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 550;
  text-decoration: none;
  transition:
    background-color 160ms ease,
    color 160ms ease;
}

.nav-link:hover {
  background: var(--surface-2);
  color: var(--text);
}

.nav-link.is-active {
  background: var(--primary-soft);
  color: var(--primary-strong);
}

.nav-icon {
  display: grid;
  width: 20px;
  place-items: center;
  color: currentColor;
  font-size: 18px;
  line-height: 1;
}

.nav-indicator {
  width: 5px;
  height: 5px;
  margin-left: auto;
  border-radius: 50%;
  background: var(--primary);
}

.sidebar-note {
  margin-top: auto;
  padding: 18px 16px 16px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);
}

.note-mark {
  color: var(--primary);
  font-size: 18px;
}

.sidebar-note p {
  margin: 11px 0 14px;
  color: var(--text);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.7;
}

.note-caption {
  color: var(--text-subtle);
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.sidebar-version {
  padding: 18px 6px 0;
  color: var(--text-subtle);
  font-size: 10px;
}

.workspace {
  display: flex;
  width: calc(100% - 252px);
  min-height: 100vh;
  flex-direction: column;
  margin-left: 252px;
}

.topbar {
  display: flex;
  min-height: 68px;
  align-items: center;
  justify-content: space-between;
  padding: 0 clamp(24px, 5vw, 64px);
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-subtle);
  font-size: 12px;
}

.breadcrumb-divider {
  color: var(--border-strong);
}

.breadcrumb strong {
  color: var(--text);
  font-weight: 600;
}

.workspace-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: 999px;
  color: var(--text-muted);
  font-size: 10px;
}

.workspace-badge span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--primary);
}

.page-content {
  width: min(100%, 1120px);
  flex: 1;
  align-self: center;
  padding: 32px clamp(24px, 5vw, 64px) 52px;
}

.theme-footer {
  display: flex;
  min-height: 82px;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 14px clamp(24px, 5vw, 64px);
  border-top: 1px solid var(--border);
  background: var(--surface);
}

.theme-description {
  display: flex;
  align-items: center;
  gap: 11px;
}

.theme-icon {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 10px;
  background: var(--surface-2);
  color: var(--primary-strong);
  font-size: 19px;
}

.theme-description strong {
  font-size: 12px;
}

.theme-description small {
  color: var(--text-subtle);
  font-size: 10px;
}

.theme-options {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: var(--bg);
}

.theme-option {
  display: inline-flex;
  min-height: 32px;
  align-items: center;
  gap: 7px;
  padding: 0 11px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  font-size: 11px;
  transition:
    background-color 160ms ease,
    color 160ms ease;
}

.theme-option:hover {
  color: var(--text);
}

.theme-option.is-selected {
  background: var(--surface);
  box-shadow: var(--shadow-sm);
  color: var(--text);
}

@media (max-width: 760px) {
  .sidebar {
    position: static;
    width: 100%;
    padding: 14px 18px 10px;
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }

  .app-shell {
    display: block;
  }

  .brand {
    padding: 0 2px 14px;
  }

  .brand-mark {
    width: 34px;
    height: 34px;
    border-radius: 8px;
  }

  .primary-nav {
    display: flex;
    gap: 4px;
    overflow-x: auto;
  }

  .nav-caption,
  .sidebar-note,
  .sidebar-version,
  .nav-indicator {
    display: none;
  }

  .nav-link {
    min-height: 38px;
    flex: 1 0 auto;
    justify-content: center;
    gap: 7px;
    padding: 0 10px;
    font-size: 11px;
  }

  .nav-icon {
    width: auto;
    font-size: 16px;
  }

  .workspace {
    width: 100%;
    min-height: calc(100vh - 106px);
    margin-left: 0;
  }

  .topbar {
    min-height: 54px;
  }

  .page-content {
    padding-top: 32px;
    padding-bottom: 40px;
  }
}

@media (max-width: 460px) {
  .topbar {
    padding-right: 18px;
    padding-left: 18px;
  }

  .workspace-badge {
    display: none;
  }

  .page-content {
    padding-right: 18px;
    padding-left: 18px;
  }

  .theme-footer {
    padding-right: 18px;
    padding-left: 18px;
  }

  .theme-description small {
    display: none;
  }

  .theme-option {
    padding: 0 9px;
  }
}
</style>
