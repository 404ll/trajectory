# Trajectory

把日常工作与学习中的经历，沉淀为可追溯的成长轨迹。

当前处于技术验证前的开发准备阶段：桌面 Web 原型已建立，首版方案已完成一轮评审；真实记录接入、账号和数据库尚未实现。仓库中的数据均为演示。

首版面向单人自部署实例：使用现有 ChatGPT / Codex 在日常工作中整理并提交经历，按需读取本周材料、生成并保存周报。Trajectory 负责授权、可靠存储、关联、查询与可视化；原始对话留在来源处，仅保存结构化经历和必要证据摘录。

<img src="prototype/src/assets/logo-original.png" alt="Trajectory：橙色山峰与旗帜" width="200" />

## 开始使用

需要 Node.js 22.12+ 和 npm。

```sh
npm --prefix prototype ci
npm run dev
```

访问终端显示的本地地址。查看当前设计基线时可指定端口：

```sh
npm run dev -- --port 4173
```

```sh
npm run build
```

独立 HTML：

```sh
npm run build
npm run export:prototype
```

输出为仓库根目录的 `trajectory-ui.html`，属于生成文件，不提交 Git。

## 文档入口

| 文档 | 内容 |
| --- | --- |
| [PRD](docs/PRD.md) | 用户场景、首版范围、页面行为和验收条件 |
| [技术方案](docs/ARCHITECTURE.md) | 首版架构、数据模型、MCP 契约、授权与验证边界 |
| [设计与动效](docs/DESIGN.md) | 配色、Logo 使用、组件与动效规范 |
| [开发清单](docs/ROADMAP.md) | 从原型到真实闭环的阶段拆分 |
| [决策记录](docs/DECISIONS.md) | 已确认事项和待确定选型 |

## 目录

```text
prototype/                 可运行的 React/Vite UI 原型
  src/assets/              用户提供的原始 Logo
  src/components/          图表、图谱、交互与动效组件
docs/                      产品、技术、设计与开发文档
.github/workflows/         原型构建 CI
```

正式应用采用 TypeScript + Next.js 单体，部署到 Vercel；数据库采用 Neon 提供的 PostgreSQL，通过 Drizzle 访问。网页使用 Google 登录并仅允许实例主人访问，Agent 通过远程 MCP 单独授权；Neon Auth 是待真实联调的身份方案候选。

仓库维护应用代码、架构文档、通用 Agent 指引和测试。用户的经历、周报、私人配置和凭据不进入公开仓库。首版复用现有客户端模型，不建立服务端模型调用、定时生成或独立 Worker；Skill 规定整理流程，定时启动属于后续调度能力。

正式脚手架待最小验证时建立，原型保留为设计参考。已确认的方案不代表已经实现或已批准创建云资源、采购、部署。下一步先验证 Google 登录、目标客户端授权和一条真实记录的持久化，见 [开发清单](docs/ROADMAP.md)。

## 当前能力

- 总览、成长轨迹、周报档案、能力图谱、成长洞察与设置六个页面。
- Recharts 图表、React Flow 图谱、Radix Tooltip/Popover。
- Motion 页面过渡、指标计数、卡片透视，以及 CSS 纸张层次和图谱连线反馈。
- Magic UI 主题切换；深浅主题与减少动态效果支持。
- 浏览器本地偏好和记录补充；示例周报阅读与导出。

`prototype/` 没有真实 MCP、模型调用、登录或数据库。原型时间固定在 2026 年 11 月，图表呈现演示数据；不是线上测量结果。

## 许可与品牌

公开仓库不等于已授予开源许可。项目代码的开源许可证待维护者决定；Logo 与品牌素材也未另行授权复用。第三方依赖保持其原有许可，见 [第三方声明](prototype/THIRD_PARTY_NOTICES.md) 和 [Magic UI 许可](prototype/MAGIC_UI_LICENSE)。
