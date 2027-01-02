# Changelog

本项目所有显著变更都会记录在此文件中。格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [0.2.1] - 2027-01-02

### 新增

- 首屏加载动画：在 `index.html` 内联样式与标记，HTML 到达即渲染，不依赖外链资源；包含环形旋转、Logo 呼吸与不确定进度条，自动适配浅色 / 深色主题并尊重 `prefers-reduced-motion`。
- 路由切换进度条：接入 NProgress，懒加载页面切换时在顶部显示主题化细进度条（颜色读取 `--primary`），导航完成或出错时自动收尾；首次导航由首屏动画接管，避免叠加。

### 变更

- `src/main.ts` 在首屏路由就绪并完成绘制后淡出移除加载动画，并设 8 秒兜底超时，避免初始化异常时动画长期遮挡页面。
- 新增运行时依赖 `nprogress` 与开发依赖 `@types/nprogress`，新增样式文件 `src/style/nprogress.css`。

## [0.2.0] - 2026-12-31

### 新增

- 计时器组件体系：`NoTimerShow`（文字环节）、`SingleTimerShow`（单方数码管计时）、`DoubleTimerShow`（正反并排 + 一键切换发言方），并通过 `componentRegistry` 注册。
- `useTimerControl` 计时状态机：开始 / 暂停 / 停止 / 重置 / 切换发言方，基于时间戳防漂移，切环节自动暂停上一环节。
- 七段数码管复用组件 `SegmentDisplay`。
- 比赛新建（`CreateView`）与流程编辑（`EditView`）页面：组件库预览、拖拽入流程、环节排序/编辑/删除。
- 设置页（`SettingsView`）：可录制快捷键（开始暂停 / 停止 / 重置 / 切换发言方 / 上一下一环节）。
- 时间提醒：三次可配置阈值，前两次可选提示音（WebAudio 合成）并试听，第三次警戒期间可启用「秒针滴答」，到达时页面边框闪烁，计时结束播放长音并继续闪烁 5 秒。
- 开始计时短促反馈音。
- 浅色 / 深色主题切换与本地持久化。
- 工作区本地记录管理：单条删除（带确认）、单条/全部导出（JSON 与二进制 `.dtm`）、文件导入及冲突预览。
- 导入冲突策略：跳过冲突、覆盖本地、保留副本（自动生成新 id 并追加「（2）」等名称后缀）。
- 名称冲突机制：新建与编辑页实时提示重名并在保存时自动追加后缀；名称比较忽略首尾空白与英文大小写。
- 单元测试：赛事 JSON/二进制编解码、校验和损坏检测、导入冲突策略与名称生成（`src/utils/__tests__`）。

### 变更

- 单方与双方计时器展示接入运行时状态，支持倒计时与「暂停/停止/结束」的视觉区分。
- 双方计时器正方/反方分别使用红、蓝配色。
- 工作区列表改为读取真实本地数据，并可跳转编辑。
- 工程化：新增 `eslint.config.js`（ESLint 10 + typescript-eslint + eslint-plugin-vue + Prettier 兼容）与 `lint` / `format:check` 脚本，全量源码通过 ESLint、Prettier、`vue-tsc` 与单元测试。
- 全量源码补充 Doxygen/JSDoc 注释，统一函数声明顺序与模块内分组，清理冗余分支、调试日志与未使用代码。
- 首页卡片入场动画改为 IntersectionObserver 统一封装，并在组件卸载时断开监听；编辑页保存逻辑抽为 `persistMatch()` 避免重复校验。

### 修复

- 修复 `EditView` 保存后跳转需刷新才显示计时页的问题（改为跳转子路由 `TimerPresent`）。
- 修复开发服务器缓存旧模块导致的 `createTimerRecord` 导出缺失问题。

## [0.1.0] - 2026-12-31

### 新增

- 项目初始骨架：Vue 3 + Vite + TypeScript 工程配置、路由、布局与基础页面。
