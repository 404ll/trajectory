# Trajectory

把日常工作与学习中的经历，沉淀为可追溯的成长轨迹。

首版 MVP 的本地实现已建立：Next.js 正式应用、PostgreSQL / Drizzle 迁移、独立 Web / MCP 认证、经历不可变版本、固定周材料与版本化周报。独立 Neon 开发库与 OAuth 发现已接通，真实 Google 登录、固定主人绑定与刷新恢复已验证；真实 Codex 已完成经历与周报闭环验收，ChatGPT 仍待单独验证。未部署，不能视为生产就绪。

<img src="prototype/src/assets/logo-original.png" alt="Trajectory：橙色山峰与旗帜" width="200" />

## 启动正式应用

需要 Node.js 22.12+、属于本项目的 PostgreSQL 和 Neon Auth。复制 `.env.example` 到 `.env.local`，按 [配置说明](docs/SETUP.md) 填写，仅配置固定实例主人。凭据不要提交 Git。

```sh
npm ci
npm run config:check
npm run db:migrate
npm run dev
```

打开 `http://localhost:3000`。缺少配置时应用显示明确提示并拒绝受保护操作。正式数据只存数据库，浏览器仅保存主题与侧栏偏好。

## 核心链路

获授权 Agent → `record_experience` → PostgreSQL 事务提交 → 网页刷新可见 → `list_experiences` 读取固定整周材料 → 客户端模型整理 → `save_weekly_report` → 网页阅读、Markdown 导出、引用下钻。

- 经历可暂未归类；更正需要已知版本，旧经历、证据与周报保持可读。
- 用户补充独立保存，发生与接收时间分开，时长未知保持未知。
- 请求幂等、并发冲突与事务回滚已用真实 PostgreSQL 验证；不宣称解决全部语义重复。
- Agent 令牌独立验签并匹配本地逻辑接入，连接停用后拒绝请求；退出网页登录与撤销 Agent 分开。
- 模型使用 ChatGPT / Codex 客户端能力；应用不持有模型 key，不提供服务端生成、任务队列或定时器。
- 正式应用已接入真实成长日历、紧凑成长轨迹与同页洞察，采用五项导航；能力图谱与模型生成洞察仍未接入。

## 验证

```sh
npm run typecheck
npm test
npm run test:integration
npm run test:browser
npm run build
npm run build:prototype
```

集成与浏览器测试需要 shell 环境中的 TEST_DATABASE_URL，仅允许 loopback 的 `trajectory_test` 隔离库，且会清空该库。浏览器测试使用本机 Chrome，在临时副本替换身份模块；不进入正式身份路径，不等于 Google OAuth 验收。实际结果见 [实施状态](docs/IMPLEMENTATION_STATUS.md)。

## 保留设计原型

```sh
npm --prefix prototype ci
npm run dev:prototype -- --port 4173
npm run build:prototype
npm run export:prototype
```

`prototype/` 保持五页 React / Vite 演示基线，成长轨迹采用紧凑列表与洞察侧栏，使用静态数据与局部浏览器存储，没有真实鉴权和数据库。输出 `trajectory-ui.html` 不提交。

## 文档与目录

| 文档 / 目录 | 内容 |
| --- | --- |
| [PRD](docs/PRD.md) | 产品目标与验收条件 |
| [架构](docs/ARCHITECTURE.md) | 当前正式实现、模型与安全边界 |
| [配置与接入](docs/SETUP.md) | 环境、启动、迁移和各客户端步骤 |
| [实施状态](docs/IMPLEMENTATION_STATUS.md) | 已执行检查、外部阻塞和限制 |
| [Agent 公共指引](docs/AGENT_GUIDE.md) | 记录、贡献、重试、整周读取和周报规范 |
| [设计](docs/DESIGN.md) / [开发清单](docs/ROADMAP.md) / [决策](docs/DECISIONS.md) | 基线、进度与已确认选择 |
| src/app/ | 页面、Web API、MCP 与授权发现 |
| src/lib/ | 身份、schema 与共享业务服务 |
| drizzle/ | 版本化 SQL 迁移及不可变历史约束 |
| tests/ | 规则、真实 PostgreSQL、MCP HTTP 协议和浏览器验收 |
| prototype/ | 独立原型与品牌素材 |

## 许可与品牌

公开仓库不等于授予开源许可；项目许可证和品牌素材复用授权仍待维护者决定。第三方依赖保持原许可，见 [正式应用声明](docs/THIRD_PARTY_NOTICES.md) 和 [原型声明](prototype/THIRD_PARTY_NOTICES.md)。Logo 仅用于网站品牌位置。
