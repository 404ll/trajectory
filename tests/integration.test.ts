import { beforeAll, afterAll, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { testDatabase, migrateTest, seed, data, week } from "./database";
import * as s from "../src/lib/schema";
import { agentPrincipal } from "../src/lib/identity";
const { db, pool } = testDatabase();
let ctx: Awaited<ReturnType<typeof seed>>;
beforeAll(() => migrateTest(db));
afterAll(() => pool.end());
beforeEach(async () => {
  ctx = await seed(db);
});
const record = (submissionId: string, extra = {}) =>
  ctx.service.record(ctx.agent, { submissionId, data, ...extra });
async function snapshot() {
  return ctx.service.listMaterials(ctx.agent, week);
}
function report(
  snapshot: Awaited<ReturnType<typeof ctx.service.listMaterials>>,
  extra = {},
) {
  return {
    submissionId: "report-1",
    snapshotId: snapshot.snapshotId,
    inputVersionIds: snapshot.items.map((i) => i.versionId),
    markdown: "# 本周回看\n\n完成一次事务验证。",
    citations: snapshot.items.map((i) => ({
      versionId: i.versionId,
      evidenceId: i.evidence[0]?.id,
      label: "事务验证",
    })),
    rulesVersion: "trajectory-v1",
    ...extra,
  };
}
describe("真实 PostgreSQL 事务与并发", () => {
  it("并发与串行重放只产生一份经历、证据和幂等回执", async () => {
    const results = await Promise.all(
      Array.from({ length: 8 }, () => record("same")),
    );
    expect(new Set(results.map((r) => r.experienceId)).size).toBe(1);
    expect(results.filter((r) => !r.deduplicated)).toHaveLength(1);
    expect((await record("same")).deduplicated).toBe(true);
    expect(await db.select().from(s.experiences)).toHaveLength(1);
    expect(await db.select().from(s.evidence)).toHaveLength(1);
    expect(await db.select().from(s.receipts)).toHaveLength(1);
    await expect(
      record("same", { data: { ...data, title: "不同内容" } }),
    ).rejects.toMatchObject({ code: "SUBMISSION_CONFLICT" });
  });
  it("两个基于相同旧版的修改仅一个成功", async () => {
    const first = await record("initial");
    const updates = await Promise.allSettled(
      ["a", "b"].map((suffix) =>
        record(`update-${suffix}`, {
          experienceId: first.experienceId,
          knownVersionId: first.versionId,
          data: { ...data, title: `更新 ${suffix}` },
        }),
      ),
    );
    expect(updates.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(updates.filter((r) => r.status === "rejected")).toHaveLength(1);
    expect(await db.select().from(s.experienceVersions)).toHaveLength(2);
    const old = await ctx.service.detail(
      ctx.web,
      String(first.experienceId),
      String(first.versionId),
    );
    expect(old.version.data.title).toBe(data.title);
    await expect(
      db
        .update(s.experienceVersions)
        .set({ number: 99 })
        .where(eq(s.experienceVersions.id, String(first.versionId))),
    ).rejects.toThrow();
  });
  it("证据写入中途失败，业务与回执整体回滚，之后可复用同一提交", async () => {
    await pool.query(
      "CREATE FUNCTION test_evidence_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'injected failure'; END; $$; CREATE TRIGGER test_evidence_failure BEFORE INSERT ON evidence FOR EACH ROW EXECUTE FUNCTION test_evidence_failure()",
    );
    try {
      await expect(record("rollback")).rejects.toThrow();
      expect(await db.select().from(s.experiences)).toHaveLength(0);
      expect(await db.select().from(s.experienceVersions)).toHaveLength(0);
      expect(await db.select().from(s.receipts)).toHaveLength(0);
    } finally {
      await pool.query(
        "DROP TRIGGER test_evidence_failure ON evidence; DROP FUNCTION test_evidence_failure()",
      );
    }
    expect((await record("rollback")).persisted).toBe(true);
  });
  it("非主人、错空间、未授权与停用连接均拒绝", async () => {
    await expect(ctx.service.browse(ctx.outsider)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(
      ctx.service.record(
        { ...ctx.agent, workspaceId: "other" },
        { submissionId: "x", data },
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(agentPrincipal(db, null)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    const first = await record("before-revoke");
    await ctx.service.revoke(ctx.web, ctx.agent.connectionId);
    await expect(record("after-revoke")).rejects.toMatchObject({
      code: "CONNECTION_DENIED",
    });
    await expect(record("before-revoke")).rejects.toMatchObject({
      code: "CONNECTION_DENIED",
    });
    await expect(
      ctx.service.listMaterials(ctx.agent, week),
    ).rejects.toMatchObject({ code: "CONNECTION_DENIED" });
    expect(
      (await ctx.service.detail(ctx.web, String(first.experienceId))).experience
        .id,
    ).toBe(first.experienceId);
    await expect(
      ctx.service.detail(
        { workspaceId: "other", subject: "other" },
        String(first.experienceId),
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("只读连接无法记录或保存报告；工具身份字段不能覆盖主体", async () => {
    await db
      .update(s.connections)
      .set({ permissions: ["experience:read"] })
      .where(eq(s.connections.id, ctx.agent.connectionId));
    await expect(record("denied")).rejects.toMatchObject({
      code: "CONNECTION_DENIED",
    });
    await expect(
      ctx.service.saveReport(ctx.agent, report(await snapshot())),
    ).rejects.toMatchObject({ code: "CONNECTION_DENIED" });
    await expect(
      ctx.service.record(ctx.web, { submissionId: "x", data, owner: "other" }),
    ).rejects.toThrow();
  });
});
describe("固定周材料与版本化报告", () => {
  it("周边界排除下周与前一刻，包含零点；时长未知原样保存", async () => {
    for (const [i, occurredAt] of [
      "2026-11-22T23:59:59+08:00",
      "2026-11-23T00:00:00+08:00",
      "2026-11-29T23:59:59+08:00",
      "2026-11-30T00:00:00+08:00",
    ].entries())
      await record(String(i), { data: { ...data, occurredAt } });
    const result = await snapshot();
    expect(result.total).toBe(2);
    expect(
      result.items.every((i) => i.version.data.durationMinutes === null),
    ).toBe(true);
  });
  it("分页期间晚到记录、发生时间更正和用户补充不改变快照，下一轮可见", async () => {
    const a = await record("a");
    const b = await record("b", {
      data: { ...data, occurredAt: "2026-11-26T00:00:00+08:00" },
    });
    const page1 = await ctx.service.listMaterials(ctx.agent, {
      ...week,
      limit: 1,
    });
    expect(page1.nextOffset).toBe(1);
    await record("late", {
      data: { ...data, occurredAt: "2026-11-24T00:00:00+08:00" },
    });
    await record("move", {
      experienceId: b.experienceId,
      knownVersionId: b.versionId,
      data: { ...data, occurredAt: "2026-11-30T00:00:00+08:00" },
    });
    await ctx.service.annotate(ctx.web, {
      experienceId: a.experienceId,
      knownVersionId: a.versionId,
      submissionId: "note",
      body: "快照之后的补充",
    });
    const page2 = await ctx.service.listMaterials(ctx.agent, {
      ...week,
      limit: 1,
      snapshotId: page1.snapshotId,
      offset: page1.nextOffset!,
    });
    expect(page2.items[0].versionId).toBe(b.versionId);
    expect(page2.total).toBe(2);
    expect(page2.nextOffset).toBeNull();
    expect(page1.items[0].annotationIds).toHaveLength(0);
    const fresh = await snapshot();
    expect(fresh.items.map((i) => i.versionId)).not.toContain(b.versionId);
    expect(
      fresh.items.find((i) => i.experienceId === a.experienceId)!.annotationIds,
    ).toHaveLength(1);
    await expect(
      ctx.service.listMaterials(ctx.agent, {
        ...week,
        snapshotId: page1.snapshotId,
        timezone: "UTC",
      }),
    ).rejects.toMatchObject({ code: "SNAPSHOT_MISMATCH" });
  });
  it("完整输入与引用必须有效，重放周报不新增版本，更新经历不破坏旧周报", async () => {
    const first = await record("a");
    const material = await snapshot();
    const input = report(material);
    await expect(
      ctx.service.saveReport(ctx.agent, { ...input, inputVersionIds: [] }),
    ).rejects.toMatchObject({ code: "INCOMPLETE_INPUTS" });
    await expect(
      ctx.service.saveReport(ctx.agent, {
        ...input,
        citations: [{ versionId: randomUUID(), label: "假的" }],
      }),
    ).rejects.toMatchObject({ code: "INVALID_CITATION" });
    await expect(
      ctx.service.saveReport(ctx.agent, {
        ...input,
        citations: [
          {
            versionId: first.versionId,
            evidenceId: randomUUID(),
            label: "假的证据",
          },
        ],
      }),
    ).rejects.toMatchObject({ code: "INVALID_CITATION" });
    const saved = await Promise.all(
      Array.from({ length: 4 }, () => ctx.service.saveReport(ctx.agent, input)),
    );
    expect(new Set(saved.map((r) => r.versionId)).size).toBe(1);
    await expect(
      ctx.service.saveReport(ctx.agent, { ...input, markdown: "更改内容" }),
    ).rejects.toMatchObject({ code: "SUBMISSION_CONFLICT" });
    await record("update", {
      experienceId: first.experienceId,
      knownVersionId: first.versionId,
      data: { ...data, title: "更新后的经历" },
    });
    const detail = await ctx.service.reportDetail(
      ctx.web,
      String(saved[0].reportId),
    );
    expect(detail.stale).toBe(true);
    expect(detail.materials[0].version.data.title).toBe(data.title);
    await db.delete(s.snapshots).where(eq(s.snapshots.id, material.snapshotId));
    expect(
      (await ctx.service.reportDetail(ctx.web, String(saved[0].reportId)))
        .materials[0].evidence,
    ).toHaveLength(1);
  });
  it("重生成产生新版本，保存失败保留旧报告；并发更改不覆盖", async () => {
    await record("a");
    const material = await snapshot();
    const first = await ctx.service.saveReport(ctx.agent, report(material));
    await pool.query(
      "CREATE FUNCTION test_report_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'injected failure'; END; $$; CREATE TRIGGER test_report_failure BEFORE INSERT ON report_inputs FOR EACH ROW EXECUTE FUNCTION test_report_failure()",
    );
    const regeneration = report(material, {
      submissionId: "regenerate",
      knownReportVersionId: first.versionId,
      markdown: "# 第二版",
    });
    try {
      await expect(
        ctx.service.saveReport(ctx.agent, regeneration),
      ).rejects.toThrow();
      expect(
        (await ctx.service.reportDetail(ctx.web, String(first.reportId)))
          .version.id,
      ).toBe(first.versionId);
      expect(await db.select().from(s.reportVersions)).toHaveLength(1);
    } finally {
      await pool.query(
        "DROP TRIGGER test_report_failure ON report_inputs; DROP FUNCTION test_report_failure()",
      );
    }
    const results = await Promise.allSettled([
      ctx.service.saveReport(ctx.agent, regeneration),
      ctx.service.saveReport(ctx.agent, {
        ...regeneration,
        submissionId: "competing",
        markdown: "# 竞争版",
      }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const detail = await ctx.service.reportDetail(
      ctx.web,
      String(first.reportId),
    );
    expect(detail.versions).toHaveLength(2);
    expect(
      (
        await ctx.service.reportDetail(
          ctx.web,
          String(first.reportId),
          String(first.versionId),
        )
      ).version.markdown,
    ).toContain("本周回看");
  });
  it("空材料可以明确保存无记录报告，过期快照拒绝保存", async () => {
    const material = await snapshot();
    expect(material.items).toHaveLength(0);
    expect(
      (
        await ctx.service.saveReport(
          ctx.agent,
          report(material, { markdown: "本周无记录；不足以作出结论。" }),
        )
      ).persisted,
    ).toBe(true);
    await db
      .update(s.snapshots)
      .set({ expiresAt: new Date(0) })
      .where(eq(s.snapshots.id, material.snapshotId));
    await expect(
      ctx.service.saveReport(
        ctx.agent,
        report(material, { submissionId: "expired" }),
      ),
    ).rejects.toMatchObject({ code: "SNAPSHOT_EXPIRED" });
  });
});

describe("基础真实统计与主人时区", () => {
  it("只统计当前版本与当前空间，保留未知时长，主题按经历去重，日期可下钻", async () => {
    const first = await record("stat-a", {
      data: { ...data, tags: ["事务", "事务"] },
    });
    await record("stat-b", {
      data: {
        ...data,
        durationMinutes: 30,
        occurredAt: "2026-11-26T00:00:00+08:00",
        tags: ["事务"],
      },
    });
    await ctx.service.record(
      { workspaceId: "other", subject: "other" },
      { submissionId: "other", data: { ...data, durationMinutes: 9999 } },
    );
    const stats = await ctx.service.statistics(ctx.web, week.weekStart);
    expect(stats.total).toBe(2);
    expect(stats.activeDays).toBe(2);
    expect(stats.knownMinutes).toBe(30);
    expect(stats.unknown).toBe(1);
    expect(stats.topics).toEqual([{ tag: "事务", count: 2 }]);
    expect(
      (await ctx.service.browse(ctx.web, { date: "2026-11-26" })).items,
    ).toHaveLength(1);
    await record("move-out", {
      experienceId: first.experienceId,
      knownVersionId: first.versionId,
      data: { ...data, occurredAt: "2026-11-30T00:00:00+08:00" },
    });
    expect((await ctx.service.statistics(ctx.web, week.weekStart)).total).toBe(
      1,
    );
  });
  it("新快照使用主人设置时区，既有快照仍可按原时区续读", async () => {
    await record("a");
    const material = await snapshot();
    await ctx.service.setTimezone(ctx.web, {
      timezone: "America/New_York",
      submissionId: "tz",
    });
    await expect(snapshot()).rejects.toMatchObject({
      code: "TIMEZONE_MISMATCH",
    });
    expect(
      (
        await ctx.service.listMaterials(ctx.agent, {
          ...week,
          snapshotId: material.snapshotId,
        })
      ).snapshotId,
    ).toBe(material.snapshotId);
    await expect(
      ctx.service.setTimezone(ctx.agent, {
        timezone: "UTC",
        submissionId: "agent-tz",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    const spring = await ctx.service.listMaterials(ctx.agent, {
      weekStart: "2026-03-02",
      timezone: "America/New_York",
    });
    expect(
      (spring.periodEnd.getTime() - spring.periodStart.getTime()) / 3600000,
    ).toBe(167);
  });
});
