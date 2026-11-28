# 技术方案草案

状态：建议，尚未创建正式应用、数据库、身份服务或模型资源。这里确定模块边界和验收方式，具体供应商另行决策。

## 1. 推荐起点

采用 TypeScript 的 Next.js App Router 单体应用：Web、服务端接口和领域服务先放在一个应用里，避免首版维护多个部署。数据库建议 PostgreSQL，迁移与类型映射建议 Drizzle；输入使用运行时 schema 校验。MCP 作为同一领域服务的适配层，避免维护第二套写入逻辑。

这是基于项目规模的方案建议。现有 React/Vite 原型保留在 `prototype/`；正式应用待技术方向确认后放入 `app/`、`src/` 等标准目录。当前不建立空的微服务或复杂 monorepo。

| 层 | 职责 |
| --- | --- |
| Web | 展示、筛选、补充、触发生成、授权状态 |
| HTTP / MCP 适配器 | 认证、输入校验、调用领域服务、错误映射 |
| 领域服务 | 幂等写入、来源保存、标签关联、周报版本 |
| 存储层 | 事务、权限过滤、迁移和聚合查询 |
| 后台任务 | 周报生成、重试、未来的定时任务 |

UI 不直接访问数据库；MCP 与 HTTP 入口均使用服务端解析的主体身份。

## 2. 第一条记录链路

```text
获授权的 Agent / 客户端
        ↓ record_experience
MCP 适配器 → 鉴权与 schema 校验
        ↓
记录服务 → 幂等检查 → 事务保存经历、来源和证据关联
        ↓                 ↓
持久化回执          Web 查询 / 统计
```

建议结果结构：

```json
{
  "recordId": "example-record-id",
  "persisted": true,
  "deduplicated": false
}
```

只有事务提交成功才返回 `persisted: true`。超时重试必须复用同一个外部事件标识。相同标识且不同 payload 返回冲突，不能默默覆盖。

## 3. 建议模型

| 实体 | 关键字段与约束 |
| --- | --- |
| Workspace | id、owner、timezone；首版一个用户一个个人空间 |
| Connection | workspace、客户端名称、授权主体、权限、撤销时间；不保存明文令牌 |
| Experience | id、workspace、type、title、summary、occurredAt、receivedAt、durationMinutes（可空）、source、connectionId、externalEventId、payloadHash |
| Evidence | experience、来源类型、可选 URI、选定摘录；不默认存会话全文 |
| Annotation | experience、用户补充、更新时间；与来源独立 |
| Concept | workspace、名称、kind（能力/知识）、规范化键 |
| ExperienceConcept | experience、concept、来源/规则版本、validFrom、validTo |
| ConceptRelation | from、to、kind、证据引用、validFrom、validTo |
| GoalVersion | workspace、正文、effectiveFrom；方向变化不重写历史 |
| WeeklyReport | workspace、当地周期起止日、timezone、latestVersion |
| ReportVersion | report、version、状态、Markdown、结构化内容、输入记录版本、生成配置标识、时间 |
| GenerationJob | report、状态、尝试次数、错误码、租约/截止时间、输入版本 |

`(workspace, connectionId, externalEventId)` 唯一。Connection 表示稳定的逻辑接入：同一次接入的重新授权和凭据轮换保留 ID，真正创建新的接入才分配新 ID；不能只凭客户端显示名合并身份。所有用户数据查询必须携带 workspace 范围，不允许仅凭前端传入记录 ID 访问。

历史关系保存有效期；选定日期 D 时，展示 D 时有效的关系，以及 D 之前发生且可见的经历。若首版无法满足完整版本历史，隐藏历史快照功能，不能显示看似精确的伪历史。

## 4. MCP 与授权

先验证一个客户端的真实接入，再扩大兼容范围。服务端工具输入建议包括 `externalEventId`、`occurredAt`、`type`、`title`、`summary`、可选 `durationMinutes`、`evidence` 和 `concepts`；不接收任意 owner。

正式远程 MCP 使用当前 HTTP 授权规范评估 OAuth、受保护资源元数据、客户端兼容性和最小权限。登录 Web 与授权 Agent 是两条相关但不同的流程，需要分别验收。

可选的本地开发路线是 stdio 适配器从环境读取开发凭据；它只用于个人本地联调，不代表完成远程授权。不得为了赶进度暴露无需认证的写入口。

建议最小权限：经历写入、经历读取、周报读取分别控制。撤销连接后新请求立即失效；服务端从授权映射空间。具体身份产品和授权实现仍待决策。

## 5. 周报任务

第一版先做手动触发、异步生成，后接定时器：

```text
选择周期 → 固定输入记录版本 → 创建唯一任务
        → 模型生成结构化正文与引用 → schema / 引用校验
        → 保存新 ReportVersion → 标记完成
```

状态采用 `queued / running / succeeded / failed`。同一输入的重复触发返回已有任务；输入变化可创建新版本。任务失败保留原有报告；重试有次数上限与可见错误。任务处理器不依赖一次短 HTTP 请求持续存活，部署前再决定由宿主任务能力还是独立 worker 执行。

模型只接收该空间授权范围内必要的记录。生成内容视为不可信输入，Markdown 渲染禁用任意 HTML/脚本；引用必须属于输入记录集合。模型供应商、凭据归属和成本限额待定。

## 6. 查询与导出

- 经历列表采用游标分页，按发生时间与 ID 稳定排序；详情独立请求。
- 第一版关键词查询先用数据库能力，暂不引入向量库和独立图数据库。
- 热力图、雷达与统计通过共享聚合口径计算；未知时长不默认为 0 分钟的测量值。
- 导出在服务端按当前用户空间生成，包含来源和版本；第三方令牌、密钥与内部任务日志不进入导出。
- UI 原型的静态数据、固定时钟与 localStorage 在接入正式服务时逐项替换。

## 7. 验证顺序

1. schema、幂等冲突、事务回滚、时区归属等领域测试。
2. 两个测试空间的跨空间读写拒绝；撤销连接；重试不重复写。
3. 一条真实工具调用到 Web 刷新后的端到端检查。
4. 周报失败、重试、版本保留和引用正确性。
5. 图表筛选、键盘、深浅主题、减少动态效果和图谱操作。

只有完成上述链路后，才能将“示例连接”“演示数据”等状态替换为真实接入状态。

## 8. 官方参考

- [Next.js App Router 安装与项目结构](https://nextjs.org/docs/app/getting-started/installation)
- [Drizzle ORM](https://orm.drizzle.team/docs/overview)
- [MCP HTTP Authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization)

实现时重新确认具体 SDK、协议版本与客户端支持矩阵，不把本文当成固定版本安装清单。
