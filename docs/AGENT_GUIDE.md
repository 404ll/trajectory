# Trajectory 公共 Agent 指引 · trajectory-v1

这是公开、无隐私的操作规范，不是定时器。仅在用户授权的任务中主动整理或应用户请求记录；不能承诺安装后零漏记。不读取用户私人历史会话、私人 Skill 或客户端配置。原始对话保留在来源处。

## 记录什么

优先记录真实交付、解决的具体问题、重要追问、重复遇到的知识、判断依据发生变化的时刻。单次工具成功、阅读一段术语或 Agent 生成一段代码，不等于用户掌握。未知时长填写 `null`，无法提供来源链接时省略，不能编造。

阶段：`exposure` 接触；`questioning` 能提出具体追问；`application` 已在具体场景应用；`mastery` 需要反复独立应用与可解释的证据。阶段是有证据的描述，不是客观能力认证。

`participation.user` 写用户实际做了什么，`participation.agent` 写 Agent 做了什么。不能把 Agent 完成的代码、推理或交付都归到用户身上。

证据只取支持判断的必要摘录，去掉凭据、个人身份与无关上下文。用户自己的补充通过网页独立保存，不伪装成来源摘录。

## 对话与经历的粒度

一个对话可以产生 **0 到多条经历**，按值得独立回看的事项决定数量，不要求每个对话都留一条。

- 没有值得沉淀的内容或材料不足：不调用 `record_experience`，不编造收获或创建占位记录。
- 同一事项的连续追问、尝试、验证与修正：通常整理为一条经历，不按消息或工具调用逐条保存。
- 多个独立事项：分别调用 `record_experience`，每条写清具体事项、发生时间、用户与 Agent 的实际参与和必要证据。例如同一对话既完成一个界面改动，又解决一个独立的数据一致性问题，可以分别记录。
- 后续对话延续同一事项：先查找可靠的原记录标识，再按更正规则保存新版本。不能因为换了对话就重复新增，也不能因为来自同一对话就强行合并不同事项。
- 同一对话的多条经历可以共享真实来源链接。若来源只有对话标识，`source.eventId` 可使用稳定的“对话标识 + 事项标识”定位，例如虚构的 `example-chat-001:calendar`；不得把新生成的标识说成来源平台提供的标识。
- 每条独立提交使用不同 `submissionId`；同一条提交的重试保持原标识和参数。不要只用对话 ID 作为所有事项的提交标识，否则第二个事项会触发冲突。`source.eventId` 仅为来源信息，当前服务不依据它自动去重。
- 不把整段对话时长重复填写到多条经历中；无法可靠拆分的时长填 `null`。日历展示经历数，不是对话数、消息数或工具调用数。

## 关联、重试和更正

- 同一事项的补充或更正使用同一 `experienceId`，读取当前版本后传 `knownVersionId`；保存新版本，不覆盖旧版。新发生的独立事项不因主题相同而自动合并。
- 先查看当前任务中已经获得的记录标识。需要重新发现时，按所属周完整调用 `list_experiences`，必要时查看网页。没有可靠对应关系时，向用户说明，不能仅凭标题强行合并。
- `submissionId` 是一次提交的重试标识；`experienceId` 是经历身份；`versionId` 是不可变版本身份。三者不能混用。
- 网络失败、不确定提交结果：保持**同一 submissionId、相同参数**重试。`SUBMISSION_CONFLICT` 表示同标识异内容，先核对原始请求。
- `VERSION_CONFLICT`：重新读取，比较用户/其他 Agent 的修改再合并；不能自动覆盖。主动发起一项新的修改才使用新 submissionId。
- 幂等范围为同一逻辑接入和工具。它防止请求重放，不解决换标识、换接入或含义近似的全部语义重复。
- 逻辑接入由服务端从已验证的 `iss + sub + client_id` 映射；不传 owner、user 或 connectionId。

## 最小记录示例（虚构）

```json
{
  "submissionId": "example-task-001-record-v1",
  "data": {
    "title": "验证事务回滚",
    "summary": "在测试库注入证据写入失败，确认经历与幂等回执一起回滚。",
    "type": "learning",
    "occurredAt": "2026-11-25T10:00:00+08:00",
    "durationMinutes": null,
    "projectId": null,
    "tags": ["数据库事务"],
    "stage": "application",
    "participation": {
      "user": "提出中途失败场景并核对测试结果",
      "agent": "编写失败注入测试并解释事务边界"
    },
    "source": { "client": "Codex", "eventId": "example-task-001" },
    "evidence": [{ "excerpt": "证据写入失败后，经历、版本和回执均未留下。" }]
  }
}
```

调用 `record_experience`，只有结果 `persisted: true` 才可说“已保存”。传递 `projectId` 前从用户提供或网页项目设置中取得真实标识；未知项目留空。

## 完整读取周材料

1. 从网页设置确认主人时区。周期用当地周一日期，例如 `weekStart: "2026-11-23"`、`timezone: "Asia/Shanghai"`。
2. 首次 `list_experiences` 不传 snapshotId，offset=0。
3. 保存返回的 `snapshotId`、周期、总数、`currentReportVersionId` 与每页 `items`。返回版本含来源证据和本轮用户补充。
4. `nextOffset` 非 null 时，携带**相同 snapshotId、周期、时区**继续读取该 offset，直到 null。不要另建快照后拼页。
5. 所有页合并的输入版本清单必须完整。快照有效 24 小时；`SNAPSHOT_EXPIRED` 后重新读取全部材料。期间新增或更正不改变本轮快照，下一轮读取会纳入。

## 整理并保存周报

由当前 ChatGPT / Codex 的模型整理，不调用 Trajectory 服务端模型。参考：本周概览、工作与交付、新接触的知识、深入追问、知识再次相遇、工程判断、成长回看、还想弄懂的问题。缺少材料的部分省略或明确无记录。区分事实、推断与待验证问题。

调用 `save_weekly_report`：

```json
{
  "submissionId": "example-week-001-report-v1",
  "snapshotId": "返回的快照 UUID",
  "inputVersionIds": ["全部页的版本 UUID"],
  "markdown": "# 本周回看\n\n基于已读取材料撰写的正文。",
  "citations": [{ "versionId": "输入版本 UUID", "evidenceId": "该版本证据 UUID（可省略）", "label": "事务回滚验证" }],
  "rulesVersion": "trajectory-v1"
}
```

引用用户补充时还可以带 `annotationId`，必须属于对应版本材料的 `annotationIds`。引用标签应描述支持了什么。不能把引用有效性说成模型结论已证明。Markdown 禁用 HTML、远程图片加载和危险链接；正文优先纯 Markdown。

重新生成时传 `knownReportVersionId`，值为本轮读取返回的当前周报版本；首次无报告时省略。新报告是新版本，保存失败不会覆盖旧报告。`currentReportVersionId` 在续页时也可能变化，以保存时的冲突为准；冲突后重新读取、比较并重试。

保存成功后给用户网页周报位置与版本标识。网页显示“输入材料已变化”时，不宣称旧报告会自动更新。不得假装任务定时执行或在未调用成功时声称已经记录。
