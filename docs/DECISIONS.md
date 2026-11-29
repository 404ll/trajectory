# 决策与待定事项

2026-11-28 建立并按本轮已评审目标更新。已批准实施不等于采购、创建云资源或部署授权。

## 已确认

| 编号 | 决定 |
| --- | --- |
| D01 | 产品工作名 Trajectory；公开仓库 404ll/trajectory |
| D02 | 保留六页桌面设计方向，详情使用侧栏；先跑核心闭环，不强行搬完原型 |
| D03 | 桌面 Web；手机、原生 App、PWA 暂缓 |
| D04 | 暖白＋陶土语义色，深浅主题；品牌橙不替换全部语义色 |
| D05 | 复用 Magic UI AnimatedThemeToggler，键盘与减少动态效果优先 |
| D06 | 界面文案简短，保留真实周报与证据正文 |
| D07 | 合理 transform / opacity 动效，不妨碍操作 |
| D08 | Logo 只用于网站品牌位置 |
| D09 | TypeScript + Next.js App Router 模块化单体；目标 Vercel；PostgreSQL / Neon + Drizzle |
| D10 | 一个个人实例、一位主人；Google 基础登录、固定 OWNER_USER_ID；不申请 Gmail 权限 |
| D11 | MCP 单独授权，Web 和 MCP 复用共享业务服务 |
| D12 | ChatGPT / Codex 客户端使用现有模型生成经历和周报；应用负责校验、持久化与追溯 |
| D13 | 不引入服务端模型 API、GenerationJob、定时器、队列、Worker、会话采集、向量库或独立图数据库 |
| D14 | 原始对话留在来源，只保留结构化经历与必要证据；用户补充独立追加 |
| D15 | 经历/周报不可变版本；请求幂等、已知版本冲突；整周材料固定快照，报告永久复制实际输入清单 |
| D16 | 本轮仅功能分支与本地提交，不推送、不创建 PR、不合并、不部署 |
| D17 | 2026-11-29 用户明确授权：在现有个人 Free 组织的 AWS 新加坡区新建独立 Trajectory 开发项目并启用 Neon Auth；不升级套餐、不部署网站 |

## 实施选择与兼容性边界

- Neon Auth 保留为候选实际认证服务，使用当前官方 SDK 0.8.2。官方文档确认 Managed Better Auth 的 OAuth Provider beta 能提供 MCP OAuth、CIMD / 已注册 public client、PKCE 和 resource audience；已实现相应页面、资源发现和资源服务验签。2026-11-29 已配置独立 Neon Auth 并通过真实 Codex CLI 0.167.0 的经历/周报闭环；ChatGPT 与生产环境兼容性仍未验证。
- 使用官方 MCP TypeScript SDK 1.32.2 的无状态 Streamable HTTP transport，单次请求 JSON 响应；本地官方 HTTP Client 已通过三工具协议测试。没有使用自签生产 token 或公开接口替代 OAuth。
- 业务权限由本地 connection allowlist 控制。Neon OAuth 固定 OIDC scopes 不支持自定义经历权限，所以连接单独记录 read/write/report 权限；这不是 OAuth scope 自定义能力。
- 以工作区 / 主体 / client_id 维护稳定逻辑接入；停用不自动恢复，OAuth 刷新不新建连接。停用后重新接入需要新客户端身份，避免旧 JWT 随恢复重新有效。
- 周材料使用 24 小时数据库快照与固定 manifest，最多 10,000 段，分页 1–50。报告复制 manifest 与外键，不依赖临时快照。未来清理与保留策略单独决定，不加任务平台。
- Drizzle + pg 使用标准 PostgreSQL 事务，兼容目标 Neon 连接；本轮真实测试使用新建的本机临时 PostgreSQL 14.20，不接触个人或其他项目数据。
- 浏览器验收在测试临时副本替换身份模块，正式路径不存在认证替代开关。测试通过不替代 Google / Neon / 真实客户端验收。

## 后续需人工完成与仍待定

1. 配置属于本项目开发环境的 Neon 数据库与 Auth，人工绑定主人 Google 身份；具体步骤见 SETUP.md。
2. 先完成真实 Codex 端到端授权，再独立验证真实 ChatGPT。出现不兼容时记录实际失败阶段、影响与替代建议，不能静默降低鉴权。
3. ChatGPT 云端需要已授权且能访问的 HTTPS MCP / 登录 / consent 地址；本轮没有授权创建部署或隧道，因此保持待验收。
4. 数据完整导出、删除、保留策略与备份恢复；当前只有周报 Markdown 导出，历史不可变。
5. 开源许可证和品牌素材复用许可；仓库公开不等于授权。
6. 任何部署、资源创建或采购必须单独明确授权。
