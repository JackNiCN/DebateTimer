/**
 * @file index.ts
 * @brief 路由配置
 * @details 使用 hash 历史模式（便于静态托管无需服务端回退）。
 * 顶层根路由挂 AppShell（侧栏 + 内容区），其子路由为各业务页面；
 * /match/:id 独立为计时全屏路由，挂 MatchLayout。
 * 懒加载页面的切换由 NProgress 顶部进度条反馈加载进度，首次导航由 index.html 内联加载动画接管。
 */
import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteLocationNormalized } from 'vue-router'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'
import '../style/nprogress.css'

/** NProgress 全局配置：隐藏右上角旋转图标，加快自动递增以适配路由懒加载的短等待 */
NProgress.configure({ showSpinner: false, trickleSpeed: 120, minimum: 0.12 })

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

/**
 * 判断当前导航是否为应用启动时的首次导航。
 * 首次导航的组件加载由 index.html 内联加载动画呈现，不与 NProgress 叠加。
 * @param from 跳转前的路由（首次导航时 matched 为空）
 * @returns 是否为首次导航
 */
function isInitialNavigation(from: RouteLocationNormalized): boolean {
  return from.matched.length === 0
}

// 切换路由即启动顶部进度条；懒加载组件在此期间解析，导航确认后由 afterEach 收尾
router.beforeEach((_to, from) => {
  if (!isInitialNavigation(from)) {
    NProgress.start()
  }
})

router.afterEach(() => {
  NProgress.done()
})

router.onError(() => {
  NProgress.done()
})

export default router
