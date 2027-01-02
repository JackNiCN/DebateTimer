/**
 * @file main.ts
 * @brief 应用入口
 * @details 创建 Vue 应用实例，挂载路由，注入全局样式（设计令牌、基础样式、动画库）后挂载到 #app；
 * 首屏路由就绪并完成绘制后淡出并移除 index.html 内联的首屏加载动画。
 */
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './style/tokens.css'
import './style/base.css'
import 'animate.css'

/** 首屏加载动画的兜底移除延时（毫秒），避免路由初始化异常时动画长期遮挡页面 */
const BOOT_LOADER_FALLBACK_DELAY = 8000

/** 淡出过渡的兜底清理延时（毫秒），避免 transitionend 未触发时节点残留 */
const BOOT_LOADER_REMOVE_DELAY = 600

/**
 * 淡出并移除 index.html 内联的首屏加载动画。
 * 添加隐藏类触发 CSS 过渡，过渡结束后移除节点；重复调用安全。
 */
function dismissBootLoader(): void {
  const loader = document.getElementById('boot-loader')
  if (!loader || loader.classList.contains('is-hidden')) return
  loader.classList.add('is-hidden')
  loader.addEventListener('transitionend', () => loader.remove(), { once: true })
  window.setTimeout(() => loader.remove(), BOOT_LOADER_REMOVE_DELAY)
}

/** Vue 应用实例 */
const app = createApp(App)

app.use(router)

app.mount('#app')

// 首屏路由（含懒加载布局）就绪后再等待一帧，确保首页已完成绘制，避免移除动画时出现空白闪烁
router
  .isReady()
  .then(() => {
    window.requestAnimationFrame(dismissBootLoader)
  })
  .catch(() => {
    dismissBootLoader()
  })

window.setTimeout(dismissBootLoader, BOOT_LOADER_FALLBACK_DELAY)
