/**
 * @file main.ts
 * @brief 应用入口
 * @details 创建 Vue 应用实例，挂载路由，注入全局样式（设计令牌、基础样式、动画库）后挂载到 #app。
 */
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './style/tokens.css'
import './style/base.css'
import 'animate.css'

/** Vue 应用实例 */
const app = createApp(App)

app.use(router)

app.mount('#app')
