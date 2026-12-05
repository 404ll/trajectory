# MVP 实施状态

## 2026-12-01 · 正式日历与合并洞察的成长轨迹

- 已将月历、悬停事项、快捷范围、年月跳转、紧凑轨迹、真实主题/重现/追问依据与五项导航接入正式 Next.js 应用。旧 `/insights` 保留参数重定向。
- 通过共享服务端条件约束日期、分类、项目、主题与关键词；统计覆盖全部匹配记录，列表沿用 50 条分页。主人时区、未知时长、不可变详情、补充、更正和授权保持原有契约。
- 类型检查、8 项规则/SDK 测试、17 项真实 PostgreSQL 测试、3 条 Chrome 端到端路径和正式构建均通过；主题回归验证实际 480ms 圆形扩散及原配套样式。验证使用本机隔离库与合成材料，没有清空云端数据库，没有新增正式身份替代路径。
- 本机正式开发服务已启动；未部署，未重新执行真实 Google / Neon OAuth 或真实客户端验收。事实聚合不等同于模型生成洞察，完整边界见 [正式接入验收](acceptance/formal-calendar-journey.md)。

## 2026-11-29 · 真实 Codex 完整链路已验收

- 使用真实 Codex CLI 0.167.0，沿用用户批准的 OAuth 接入；客户端仅配置 trajectory，本轮材料与日志留在受限本机临时目录，没有使用测试身份替换认证，没有服务端模型 API。
- `record_experience` 实际调用成功，原样重放返回相同经历与版本，deduplicated=true。`list_experiences` 读取 Asia/Shanghai 的 2026-11-23 至 2026-11-30（不含）整周快照，本轮 1 条材料、单页结束。Codex 自己的模型整理中文周报，再调用 `save_weekly_report` 保存并原样重放，返回同一报告与版本。
- 只读核对真实 Neon 库：1 条经历、1 个经历版本、1 份周报、1 个周报版本；报告 manifest、输入外键、结构化来源引用与整理规则一致。所有材料均明确标记为接入验收数据，不作为用户真实工作或能力评价。
- 真实 Google 会话的网页验收：经历刷新后可读；周报正文可读；Markdown 已实际下载并校验正文、报告版本、输入清单、规则和引用；从周报引用可定位到对应不可变经历版本和证据。IAB 下载事件等待没有正常返回，改用其文档提供的文件下载接口成功取得实际文件；没有把等待动作当成导出通过。
- 修复发现的 Web 接入问题：通用表单附带 submissionId，但连接配置 schema 严格拒绝该字段。现在 HTTP 适配层剥离表单元数据，仍由服务端注入 issuer；未知身份字段继续被严格 schema 拒绝。隔离浏览器回归新增创建连接、刷新确认、停用流程，已通过。
- 本轮检查：类型检查、5 项规则/SDK 测试、含新增接入回归的 Chrome 浏览器测试、正式应用构建和 git diff --check 均通过。测试浏览器用隔离本机 PostgreSQL，真实 Codex 用独立 Neon development 库，未混用；未对 Neon 执行清空测试。
- 范围：Codex 本机 HTTP/MCP → Next.js → 云端 Neon 的开发闭环通过。真实 ChatGPT、生产部署、该接入的退出/撤销与重新授权、刷新令牌专项测试仍不能据此宣称通过。Codex 接入保持启用，未在验收后主动撤销用户刚批准的权限。

## 2026-11-29 · 独立开发资源与登录准备

- 用户已明确选择新建独立 Trajectory 开发项目。在现有个人 Free 组织的 AWS 新加坡区创建 Trajectory，PostgreSQL 17，根分支 development、数据库 trajectory；未升级套餐、未部署网站，未修改其他项目数据库。
- 本机 `.env.local` 已配置 DATABASE_URL、DIRECT_DATABASE_URL、NEON_AUTH_BASE_URL、NEON_AUTH_COOKIE_SECRET 和 APP_URL；权限 0600，Git 忽略，不输出密钥。OWNER_USER_ID 已根据用户亲自完成的有效 Google 会话核对并绑定；没有采用首位访问者自动认领。
- 已对新开发库执行仓库 Drizzle 迁移。pooled / direct 两类连接均实际通过，12 张业务表齐全；连接显式使用完整 TLS 校验。
- Neon Managed Better Auth 已启用，开发环境复用 Neon 提供的共享 Google provider，本机 localhost:3000 已加入 trusted origins。实际 Google 登录初始化返回 200，经 Neon 中转到 Google，scope 仅 email / profile / openid；用户已亲自完成 Google 登录和回调；核对了有效会话与 Google 绑定，固定主人配置写入后，真实首页及刷新恢复已通过。退出与重新登录仍待单独验证。
- OAuth Provider 已配置 login / consent / MCP resource，启用 CIMD、保持 DCR 关闭。实际 discovery 的 issuer 一致，JWKS 可读取；本机 MCP 无令牌请求返回 401 且包含资源发现 challenge。
- Neon 默认邮箱密码登录仍开启：关闭该上游方式被自动审批拒绝，待 Google 登录验证后另行明确授权。应用自己的邮箱密码/注册代理入口仍拒绝，网页只提供 Google 登录；不能宣称上游也已关闭。
- 本机应用位于 http://localhost:3000/，主人已能访问真实数据库空状态。真实 Codex OAuth 与三工具调用已完成验收（见上）；ChatGPT 仍待单独验收。已添加名为 trajectory、指向本机 /mcp 的 Codex MCP 配置。未读取私人历史会话或其他客户端配置。
- 新增迁移直连配置并通过类型检查、配置存在性与补丁检查；关闭 Next.js 自动追加 agent rules，保留用户原有 AGENTS.md。下方为 11 月 28 日实现验收记录。

日期：2026-11-28（Asia/Shanghai）。分支 `codex/mvp-core`，基于真实仓库 `404ll/trajectory` 的 `68d4658`，开始时工作区干净。仅本地交付，不推送、不创建 PR、不合并、不部署。

## 已实现

1. Next.js / TypeScript 正式应用，复用暖白＋陶土 token、Logo、侧栏方向与 Magic UI 主题组件。原型独立保留。正式数据只来自 PostgreSQL；主题/侧栏偏好使用 localStorage。
2. 固定实例主人、Google 会话与 Neon Auth SDK 适配、Google callback 与 SDK middleware；独立 MCP JWT EdDSA / issuer / audience / 到期 / iat / subject / client_id 验证。配置缺失时拒绝受保护操作。
3. 项目、经历、不可变版本、必要证据、独立补充、逻辑接入、幂等回执、固定周材料、周报/版本/输入关系的 Drizzle SQL 迁移。未知时长、用户与 Agent 贡献、发生与接收时间分别保存。
4. 三个 MCP 工具与网页共用业务服务；相同提交重放、内容冲突、并发旧版修改、事务回滚、最小权限与连接停用。停用后不自动恢复，网页退出与 Agent 授权分开。
5. 经历筛选、详情、来源、版本、用户补充与更正；周报列表、正文、引用聚焦、版本和 Markdown 导出。报告保存完整输入版本/补充清单、周期、时区和整理规则；历史追溯不依赖临时快照，材料变化提示不改旧正文。
6. 基础真实周统计、日期下钻与主人时区设置；未知时长单列，主题关联不冒充能力分数。图谱与复杂洞察明确未接入。
7. `.env.example`、配置/接入说明、公共 Agent 指引、更新后的 README / PRD / 架构 / 决策 / 路线图与本地测试。CI 配置补上正式应用检查与临时 PostgreSQL 服务，尚未推送运行。

## 实际执行检查

| 检查 | 结果与边界 |
| --- | --- |
| npm run config:check | 通过；仅输出变量名称与存在状态。所有真实项目外部配置仍缺失。 |
| npm run typecheck | 通过，包含页面/路由、测试和迁移脚本。 |
| npm test | 5 项通过：当地周/DST、JWT 信任边界、Markdown/URL、安全输入、真实安装的 Neon SDK 初始化。没有连接真实 Auth。 |
| npm run test:integration | 13 项通过：12 项真实 PostgreSQL 业务测试 + 1 项官方 MCP HTTP Client 三工具协议测试。使用本机 PostgreSQL 14.20 合成数据；协议测试使用测试专用签发方。 |
| npm run db:migrate | 实际运行通过；同一 SQL 迁移已从空隔离库执行，并能幂等重跑。 |
| npm run build | 正式 Next.js 16.4.6 构建通过，含 OAuth callback 与 Proxy。 |
| npm run build:prototype | 原型 Vite 构建通过；保留已有 use-client 指令和 bundle 大小提示，没有因此重构原型。 |
| npm run test:browser | Chrome 关键路径通过：总览真实数据/日期下钻、刷新、补充、更正、两个页面的旧版冲突、旧版本、周报输入变化、引用定位、导出、停用、键盘侧栏、刷新偏好、深色、减少动态效果、无权限和导出拒绝。 |
| 正式生产包缺配置检查 | 用 Chrome 打开正式生产构建，显示配置提示；MCP POST、发现元数据、受保护导出返回 503，不开放匿名操作。 |
| git diff --check | 通过。 |
| GitHub Actions | 仅更新配置，未推送，未运行远端 CI。 |

浏览器测试复制实际源码至系统临时目录，只在副本替换身份模块并移除真实 OAuth proxy；业务、数据库、页面、表单保持实际实现。测试替代器位于 tests/，正式访问路径不包含测试登录开关。不能把这些结果写成真实 Google 或 Neon OAuth 通过。

数据库风险用真实 PostgreSQL 验证：8 个同提交并发重放仅一份业务数据；不同内容冲突；两个旧版本更新只有一项成功；证据和报告输入写入失败整体回滚；非主人/跨空间/缺权限/停用拒绝；跨页晚到记录、更正与补充不改变固定材料；无效引用、完整输入、旧报告保留和快照删除后追溯；统计按当前版本、空间与当地日期计算。

## 客户端与外部配置状态

| 路径 | 状态 |
| --- | --- |
| 官方 MCP TypeScript HTTP SDK | 协议联调通过；不代表真实客户端授权。 |
| Neon Auth SDK | 0.8.2 实际安装/初始化/类型/构建通过；官方文档支持 OAuth Provider beta。 |
| Google / Neon 实际服务 | **未验证**，没有本项目 DATABASE_URL、NEON_AUTH_BASE_URL、NEON_AUTH_COOKIE_SECRET、OWNER_USER_ID、APP_URL。 |
| 真实 Codex | **未验证，下一步优先**；仅核对本机 CLI HTTP/OAuth 参数，未修改私人配置。 |
| 真实 ChatGPT | **未验证**；还需账户具备自定义 MCP app 能力和已授权、云端可达的 HTTPS 地址。 |
| Vercel / 生产 | 未部署、未创建资源、未做生产验收。 |

没有足够证据宣布 Neon Auth 不兼容，也没有把其官方支持描述当成实际兼容证明。若实际流程失败，应记录注册/PKCE/回调/resource/签发/工具调用中的具体阶段，提供影响和替代建议，不能绕过鉴权。

维护者下一步（密钥不要发聊天）：

1. 按 [SETUP.md](SETUP.md) 为本项目开发环境填写本地 `.env.local`；Neon 控制台配置 Google 基础 OAuth，确认 trusted domains。
2. 在 `/auth/sign-in` 用主人 Google 身份登录，仅用于人工核对 Auth Users 的 ID；将核实的 ID 固定到 OWNER_USER_ID。绑定完成之前业务保持拒绝，不自动接受首位访客。
3. 执行迁移并启动应用，验证登录/恢复/退出。开启 Neon OAuth Provider 的 login / consent / MCP resource 配置，在设置中启用匹配 client_id 的本地业务权限。
4. 先以真实 Codex 完成记录 → 刷新 → 完整整周材料 → 客户端模型整理/保存 → 周报导出与引用回溯 → 停用后拒绝。随后在另行获授权的可达 HTTPS 环境验证 ChatGPT。

## 本机测试资源

Docker 守护进程未运行。本轮使用已安装的 PostgreSQL，隔离数据目录 `/private/tmp/trajectory-pg/data`，端口 `127.0.0.1:55438`，数据库 `trajectory_test`。测试只使用合成数据，不接触其他项目库。所有测试完成后已停止 PostgreSQL 进程；保留临时数据目录便于维护者自行删除或重跑，不承载正式数据。

浏览器测试副本会在完成后自动停止并移除；手工早期验收副本位于系统临时目录，没有部署。真实生产包缺配置检查进程也已停止。

## 当前限制

- 真实身份/客户端配置仍是外部验收前提；当前交付是可运行、可测试的本地 MVP，不是已部署产品。
- 周材料最多 10,000 段/周，快照 24 小时，单页最多 50；未加自动清理任务。
- 网页经历使用稳定游标分页，但普通浏览并发发生时间更正可能移动列表位置；Agent 周材料使用固定快照。周报网页只展示最近 100 份，全文搜索和更多历史分页后续补充。
- 用户更正可修改标题、摘要、发生时间与项目；复杂结构/来源修订通过 Agent 新版本。用户补充追加保存，不覆写来源。
- 停用连接不自动恢复；重新接入需新的 OAuth 客户端身份，避免旧 JWT 因恢复重新获得访问。
- 没有服务端生成、自动采集、定时器、队列、图谱关系或模型能力评分。公共指引不会保证零漏记。
- 上线前仍需生产容量/限流、备份恢复、完整导出、删除/保留策略与实际环境验收；相关能力没有假实现。
