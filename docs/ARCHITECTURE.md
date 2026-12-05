# 当前架构 · MVP

2026-11-28 根据本轮已评审目标实施。本文替代先前关于模型 API、GenerationJob / Worker 和定时周报的草案；没有创建云资源或部署。完整检查边界见 IMPLEMENTATION_STATUS.md。

## 模块与调用链

TypeScript + Next.js App Router 模块化单体，目标 Vercel。Neon 提供目标 PostgreSQL 与候选 Managed Better Auth（含 OAuth Provider beta）；Drizzle 管理访问和迁移。开发测试可用隔离本地 PostgreSQL。原型单独位于 prototype/。

- Web Server Component / Web API：`webPrincipal` 校验服务端会话与固定主人、Google 绑定，再调用 `TrajectoryService`。
- MCP `/mcp`：官方 Web Standard Streamable HTTP transport，每请求独立 server/transport，无需服务器进程内会话。三个工具调用相同 TrajectoryService。
- MCP 授权：Neon issuer JWKS + jose 校验签名、issuer、精确 MCP resource audience、时效、主体和 client_id；数据库逻辑接入再次校验停用与业务权限。
- 领域服务：校验、幂等、行锁、不可变版本、快照、周报引用和聚合；事务提交成功才返回 persisted。
- PostgreSQL：唯一约束、复合外键、不可变历史触发器、事务。内存和本地文件只用于测试 / UI 偏好，不替代持久化。

一个个人实例、一位主人。`OWNER_USER_ID` 来自维护者人工配置的 Neon 用户 ID，数据库工作区 `personal` 绑定该主体。初始化不会接受首个访客身份，配置与数据库主人不一致时拒绝。所有查询和写入经数据库工作区与主体核对。工具参数不接受 owner/user/connectionId。

## 数据模型

| 表 | 职责 |
| --- | --- |
| workspaces | 固定主人和 IANA 时区，非公开多租户注册 |
| projects | 主人命名项目；经历可未归类 |
| connections | issuer + subject + OAuth client_id 唯一逻辑接入，名称、业务权限、停用时间；无明文令牌 |
| experiences | 稳定经历 ID、当前版本、首次接收时间 |
| experience_versions | 不可变结构化版本、发生时间、项目、用户/Agent 参与、来源事件、标签、阶段、可空时长、修改主体和接入 |
| evidence | 绑定不可变经历版本的必要来源摘录 / 可选 URL |
| annotations | 用户补充的追加历史，与来源摘录独立 |
| receipts | 工作区 + 接入/网页主体 + 工具 + submissionId 唯一，规范化 payload hash 和持久化回执 |
| snapshots | 24 小时整周读取快照，固定版本与补充 ID 清单 |
| reports / report_versions | 周期 + 时区唯一报告，历史正文、引用、输入清单、整理规则、主体、区间与版本 |
| report_inputs | 报告版本到经历版本的复合外键，不依赖临时快照生存期 |

经历与报告的当前版本使用延迟复合外键，在事务提交时确认版本属于该实体。历史版本、证据、补充与 report_inputs 禁止 UPDATE / DELETE；用户更正追加版本或补充。迁移从空库执行并测试。触发器和延迟外键是迁移中的显式 SQL，修改时保留。

对话与经历没有一对一约束，也没有独立会话表；一个对话可不产生经历，也可分别提交多个独立事项。`source` 存在经历版本的结构化数据中，多个经历可引用同一对话来源。是否拆条或更正由客户端依照 PRD 和 Agent 指引判断，数据库不判断事项语义。

## 写入与并发

`record_experience`、用户补充、项目写入和 `save_weekly_report` 都使用数据库事务。相同提交的事务 advisory lock 在检查回执前串行化并发重放；已有相同 hash 返回既有回执，异内容 409。回执和业务数据同事务提交，失败一起回滚。

更正经历先锁经历行，比较 knownVersionId；基于旧版的第二次并发修改返回 VERSION_CONFLICT。周报按工作区 / 周 / 时区锁定，重新保存比较 knownReportVersionId。接入行共享锁与停用更新锁串行化，停用返回后后续请求（包括重放）都拒绝。

幂等标识不是语义去重。不同 submissionId、不同接入提交相似内容仍可能新增；`source.eventId` 不构成唯一约束或去重键，不按对话、来源或标题自动合并。

## 整周材料与周报

使用 Temporal 按用户 IANA 时区计算当地周一零点至下周一零点 `[start,end)`，不固定假设 168 小时。快照事务采用 repeatable read，按 occurredAt + experienceId 稳定排序，保存当前经历版本和当时的补充 ID。续页使用同一 snapshotId 和 offset；晚到经历、更正发生时间和新增补充不会改写快照，下一轮可见。

单周上限 10,000 段经历，单页 1–50；快照 24 小时有效。保存周报必须提交完整 inputVersionIds，引用经历/证据/补充均须存在于快照。报告复制 manifest、周期绝对范围和结构化输入外键，删过期快照不会破坏历史回溯。暂无自动清理任务，需要维护者另行决定保留策略。

模型由客户端提供。应用没有服务端模型调用、GenerationJob、Worker、定时器或队列。失败写入不覆盖旧成功报告。网页对比当前整周清单（包括用户补充和晚到/移出记录）显示输入变化，旧正文不变。

引用校验只证明引用属于输入集合，不能证明模型结论。Markdown 不解析任意 HTML、不加载远程图片，URL 只允许安全 HTTP(S) 与正文片段，链接不发送 referrer。导出返回正文、完整输入版本清单、规则和结构化引用；需要网页登录且作用于主人空间。

## Web 日历、轨迹与洞察

正式页面通过 `TrajectoryService.activity/calendar/browse` 读取当前经历版本；服务端先验证工作区、主体与接入权限。`activityWhere` 统一项目、分类、关键词、标签和日期条件；自然日边界由主人 IANA 时区计算，起点含、终点取结束日的次日零点。关键词覆盖标题、摘要和标签，通配符按字面处理。

日历限定单月查询，数据库先计算完整每日数量，再限制每个日期的预览标题最多 10 条；日期下钻保留完整计数。经历列表沿用 50 条稳定游标分页，统计不受当前页限制；打开详情、切换历史版本和关闭详情保留筛选与游标。

洞察仅提供事实聚合：关联主题前 20 项、相同标签跨日出现的前三组首末依据、`questioning` 阶段的最近三条经历。不判断语义掌握、不读取原始对话、不调用模型。样本只含 ID、版本 ID、标题与当地日期；不把全量正文发往客户端用于统计。

总览默认本月，支持范围、年月和旧周参数；轨迹默认全部时间。两页共用日期操作。正式导航移除独立洞察项，旧 `/insights` 保留参数重定向到受保护的轨迹页。没有新增公共数据接口、迁移或认证替代路径。

## 身份与安全边界

使用 `@neon/auth` 0.8.2 的 Next.js server handler、client social sign-in 和 OAuth continuation / publicClient / consent。只代理必要 Google 和授权入口；所有业务端点独立授权，不只依赖导航或中间件。网页登录使用 Google 基础身份，Auth 服务需配置仅 Google；前后端均不申请 Gmail 权限。

MCP 不接受网页登录 Cookie 替代 access token。Neon OAuth 固定 OIDC scopes，业务权限为本地接入 `experience:read`、`experience:write`、`report:write`；权限不可由工具参数扩大。刷新令牌不会新建逻辑接入，停用后不自动恢复。用户退出网页不声称撤销 Agent JWT。

Web mutation 严格校验 Origin；MCP 不接受其他浏览器 Origin。原生 / 云端客户端可不带 Origin。请求最多 256 KiB，工具使用严格 Zod schema、字段长度、集合大小和分页上限。错误返回稳定 code；内部 SQL / 正文 / 令牌不进入公开错误响应。缺配置时拒绝操作，不提供测试登录或匿名演示退路。

## 验收与未验证

真实本地 PostgreSQL 集成测试和官方 MCP HTTP Client 协议测试已执行；浏览器用真实业务/数据库与临时副本身份适配器。测试身份文件仅在 tests/ 和临时副本，不进入正式访问路径。

2026-11-29 已配置独立 Neon Auth，验证真实 Google 登录、固定主人、JWKS 和 OAuth 签发，并通过真实 Codex CLI 0.167.0 的三工具闭环及网页导出/引用回溯；真实 ChatGPT 与部署后的外部可达性仍待分别验收。不能把支持 OAuth 的官方文档当成实际兼容性证明；失败时记录具体阶段与脱敏错误，不换不安全方案。配置步骤见 SETUP.md。
