# Trajectory

把日常工作与学习中的经历，沉淀为可追溯的成长轨迹。

当前处于开发准备阶段：桌面 Web 原型已建立，真实记录接入、账号、数据库和周报生成尚未实现。仓库中的数据均为演示。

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
| [技术方案草案](docs/ARCHITECTURE.md) | 数据模型、记录链路、MCP 与授权边界 |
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

正式应用的 Next.js/数据库脚手架将在技术方案确认后建立；原型保留为设计参考，避免把演示逻辑直接当成后端实现。

## 当前能力

- 总览、成长轨迹、周报档案、能力图谱、成长洞察与设置六个页面。
- Recharts 图表、React Flow 图谱、Radix Tooltip/Popover。
- Motion 页面过渡、指标计数、卡片透视，以及 CSS 纸张层次和图谱连线反馈。
- Magic UI 主题切换；深浅主题与减少动态效果支持。
- 浏览器本地偏好和记录补充；示例周报阅读与导出。

`prototype/` 没有真实 MCP、模型调用、登录或数据库。原型时间固定在 2026 年 11 月，图表呈现演示数据；不是线上测量结果。

## 许可与品牌

公开仓库不等于已授予开源许可。项目代码的开源许可证待维护者决定；Logo 与品牌素材也未另行授权复用。第三方依赖保持其原有许可，见 [第三方声明](prototype/THIRD_PARTY_NOTICES.md) 和 [Magic UI 许可](prototype/MAGIC_UI_LICENSE)。
