/**
 * @file index.ts
 * @brief 路由配置
 * @details 使用 hash 历史模式（便于静态托管无需服务端回退）。
 * 顶层根路由挂 AppShell（侧栏 + 内容区），其子路由为各业务页面；
 * /match/:id 独立为计时全屏路由，挂 MatchLayout。
 */
import { createRouter, createWebHashHistory } from 'vue-router'

/** 应用路由表 */
const routes = [
  {
    path: '/',
    component: () => import('../layouts/AppShell.vue'),
    children: [
      {
        path: '',
        name: 'Home',
        component: () => import('../views/HomeView.vue'),
      },
      {
        path: 'workspace',
        name: 'WorkSpace',
        component: () => import('../views/WorkspaceView.vue'),
      },
      {
        path: 'create',
        name: 'Create',
        component: () => import('../views/CreateView.vue'),
      },
      {
        path: 'edit/:id',
        name: 'EditMatch',
        component: () => import('../views/EditView.vue'),
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('../views/SettingsView.vue'),
      },
      {
        path: 'about',
        name: 'About',
        component: () => import('../views/AboutView.vue'),
      },
    ],
  },
  {
    path: '/match/:id',
    name: 'MatchTimer',
    component: () => import('../layouts/MatchLayout.vue'),
    children: [
      {
        path: '',
        name: 'TimerPresent',
        component: () => import('../views/TimerView.vue'),
      },
    ],
  },
]

/** 全局路由实例（hash 模式） */
const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

export default router
