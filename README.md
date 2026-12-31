# DebateTimer · 辩论计时器

一个免费、离线可用、无需注册的辩论赛计时工具。把时间还给观点本身——清晰掌握每个环节的时长，把注意力留给思考与表达。

## 功能特性

- **三种计时环节**：文字环节（标题/副标题）、单方计时（大号七段数码管）、双方计时（正反并排 + 一键切换发言方）。
- **完整的比赛流程**：新建比赛 → 编辑环节（组件库拖拽、排序、删除、实时编辑）→ 保存到本地 → 全屏计时。
- **计时控制**：开始 / 暂停 / 停止 / 重置，基于时间戳计算剩余时长，后台标签页恢复后也不漂移。
- **可录制快捷键**：为开始暂停、停止、重置、切换发言方、上/下一环节录制自定义组合键。
- **时间提醒（WebAudio）**：三次可配置阈值；前两次可分别选提示音并试听，最后一段可选「秒针滴答」；到达警戒时间页面边框闪烁；计时结束播放长音并继续闪烁 5 秒。
- **浅色 / 深色主题**，偏好本地保存。
- **纯前端静态应用**：数据存于 `localStorage`，不依赖后端、不联网，开箱即用。

## 技术栈

| 分类 | 技术                                                               |
| ---- | ------------------------------------------------------------------ |
| 框架 | Vue 3（`<script setup>` + Composition API）                        |
| 构建 | Vite                                                               |
| 语言 | TypeScript                                                         |
| 路由 | Vue Router（hash 模式）                                            |
| 音频 | Web Audio API（`OscillatorNode` 现场合成，无音频文件）             |
| 测试 | Vitest                                                             |
| 质量 | ESLint（typescript-eslint + eslint-plugin-vue）、Prettier、vue-tsc |

## 环境要求

- Node.js >= 22.18（或 >= 24.12）
- 包管理器：pnpm（推荐）/ npm / yarn

## 快速开始

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev

# 生产构建
pnpm build

# 本地预览构建产物
pnpm preview
```

## 质量检查

```bash
# 类型检查
pnpm type-check

# 单元测试（监听模式用 pnpm test:unit:watch）
pnpm test:unit

# 代码检查（ESLint）
pnpm lint

# 格式化代码（Prettier）
pnpm format

# 仅检查格式是否规范
pnpm format:check
```

## 项目结构

```
src/
├── components/
│   └── timer/             # 计时器展示/编辑组件
│       ├── NoTimerShow.vue        # 文字环节展示
│       ├── NoTimerEdit.vue        # 文字环节编辑
│       ├── SingleTimerShow.vue    # 单方计时展示
│       ├── SingleTimerEdit.vue    # 单方计时编辑
│       ├── DoubleTimerShow.vue    # 双方计时展示
│       ├── DoubleTimerEdit.vue    # 双方计时编辑
│       └── SegmentDisplay.vue     # 七段数码管（复用）
├── composables/           # 组合式函数（无 UI 的状态逻辑）
│   ├── useDark.ts                 # 主题（浅色/深色）
│   ├── useSettings.ts             # 偏好设置响应式单例
│   ├── useTimerControl.ts         # 计时状态机与时钟调度
│   ├── useTimerAlerts.ts          # 阈值提醒/提示音/边框闪烁
│   └── useTimerHotkeys.ts         # 计时页快捷键分发
├── layouts/               # 页面骨架
│   ├── AppShell.vue               # 侧栏 + 内容区的应用外壳
│   └── MatchLayout.vue            # 计时全屏外壳
├── router/                # 路由配置
├── style/                 # 设计令牌与全局样式
│   ├── tokens.css                 # CSS 变量（含深色主题）
│   └── base.css                   # 基础重置与通用样式
├── test/                  # 测试与种子数据
│   └── seedMatches.ts             # 测试赛事种子
├── types/                 # 类型定义
│   ├── match.ts                   # 赛事/计时器记录类型
│   ├── timer.ts                   # 计时器数据类型与运行时状态
│   └── settings.ts                # 偏好设置类型
├── utils/                 # 纯工具函数
│   ├── alertSound.ts              # WebAudio 提示音合成
│   ├── componentRegistry.ts       # 计时器组件注册表
│   ├── matchStorage.ts            # localStorage 持久化
│   ├── settings.ts                # 设置默认值/校验/持久化
│   └── timerTransform.ts          # 记录 <-> 运行时对象转换
└── views/                 # 页面
    ├── HomeView.vue               # 首页
    ├── WorkspaceView.vue          # 工作区（比赛列表）
    ├── CreateView.vue             # 新建比赛
    ├── EditView.vue               # 编辑比赛流程
    ├── SettingsView.vue           # 设置（快捷键/时间提醒）
    ├── TimerView.vue              # 计时页
    └── AboutView.vue              # 关于
```

## 核心设计

### 计时状态机

`useTimerControl` 是唯一计时事实来源。每个槽位拥有 `idle → running → paused/stopped/finished` 的状态，剩余时长用「开始时间戳 + 基准剩余」反推，避免 `setInterval` 累积误差。切换环节时自动暂停上一环节仍在运行的槽位，保证同一时刻只有一个计时器在走。

### 组件注册表

持久化只存 `componentKey` 字符串与 `data`。`componentRegistry` 维护 `key → {展示组件, 编辑组件, 名称, 说明, 默认数据}` 的映射，加载时查表注入真实组件引用，新增环节类型只需在注册表加一条记录。

### 偏好设置

`useSettings` 提供全局响应式单例，任何修改立即写入 `localStorage`；`utils/settings.ts` 负责默认值、格式校验与「损坏数据回退默认」的兜底。

### 时间提醒

`useTimerAlerts` 按「环节 + 槽位」跟踪每个阈值的触发标记，跨越阈值时播放提示音、到达警戒时每秒滴答、计时结束后长音并延时熄灭闪烁，避免暂停/恢复时的重复播报。

## 📄 许可证

本项目采用 [GNU General Public License v3.0](./LICENSE)。
