import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, gte, lt, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "./db";
import * as s from "./schema";
import { fail } from "./errors";
import { activityInput, activityWhere, readActivity, readCalendar } from "./activity";
import {
  hash,
  limitInput,
  listInput,
  recordInput,
  reportInput,
  weekRange,
  type Manifest,
} from "./rules";
export const permissions = [
  "experience:read",
  "experience:write",
  "report:write",
] as const;
export type Principal = {
  workspaceId: string;
  subject: string;
  connectionId?: string;
};
type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** 网页与 MCP 共用的业务服务，统一处理权限、事务和不可变版本。 */
export class TrajectoryService {
  constructor(private db: Database) {}

  /** 核对主人身份和接入权限；共享锁使当前操作与停用连接按顺序完成。 */
  private async authorize(tx: Tx, p: Principal, permission: string) {
    const [space] = await tx
      .select()
      .from(s.workspaces)
      .where(
        and(
          eq(s.workspaces.id, p.workspaceId),
          eq(s.workspaces.ownerId, p.subject),
        ),
      );
    if (!space) fail("FORBIDDEN", "仅实例主人可访问。", 403);
    if (p.connectionId) {
      const [connection] = await tx
        .select()
        .from(s.connections)
        .where(
          and(
            eq(s.connections.id, p.connectionId),
            eq(s.connections.workspaceId, p.workspaceId),
            eq(s.connections.subject, p.subject),
          ),
        )
        .for("share");
      if (
        !connection ||
        connection.revokedAt ||
        !connection.permissions.includes(permission)
      )
        fail("CONNECTION_DENIED", "连接已停用或缺少权限。", 403);
    }
    return space;
  }

  /** 对同一业务键加事务锁，让并发请求依次处理；事务结束时自动释放。 */
  private async lock(tx: Tx, key: string) {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`,
    );
  }

  /**
   * 所有幂等写入的公共入口：先授权，再按接入、工具和提交编号检查回执。
   * 相同编号和内容返回原结果，异内容报冲突；业务数据与回执在同一事务提交。
   */
  private async write<T extends Record<string, unknown>>(
    p: Principal,
    operation: string,
    submissionId: string,
    input: unknown,
    permission: string,
    fn: (tx: Tx) => Promise<T>,
  ) {
    limitInput(input);
    return this.db.transaction(async (tx) => {
      await this.authorize(tx, p, permission);
      const actorKey = p.connectionId ?? `web:${p.subject}`;
      await this.lock(
        tx,
        JSON.stringify([p.workspaceId, actorKey, operation, submissionId]),
      );
      const where = and(
        eq(s.receipts.workspaceId, p.workspaceId),
        eq(s.receipts.actorKey, actorKey),
        eq(s.receipts.operation, operation),
        eq(s.receipts.submissionId, submissionId),
      );
      const [receipt] = await tx.select().from(s.receipts).where(where);
      const payloadHash = hash(input);
      if (receipt) {
        if (receipt.payloadHash !== payloadHash)
          fail(
            "SUBMISSION_CONFLICT",
            "同一提交标识对应不同内容，请检查原提交。",
            409,
          );
        return {
          ...(receipt.result as T & { persisted: true }),
          deduplicated: true,
        };
      }
      const result = {
        ...(await fn(tx)),
        persisted: true as const,
        deduplicated: false,
      };
      await tx
        .insert(s.receipts)
        .values({
          workspaceId: p.workspaceId,
          actorKey,
          operation,
          submissionId,
          payloadHash,
          result,
        });
      return result;
    });
  }

  /**
   * 创建经历或追加更正版本，并一起保存证据、更新当前版本指针。
   * 更正前锁定经历并核对 knownVersionId，避免覆盖其他人刚保存的修改。
   */
  async record(p: Principal, raw: unknown) {
    limitInput(raw);
    const input = recordInput.parse(raw);
    return this.write(
      p,
      "record_experience",
      input.submissionId,
      input,
      "experience:write",
      async (tx) => {
        if (input.data.projectId) {
          const [project] = await tx
            .select()
            .from(s.projects)
            .where(
              and(
                eq(s.projects.id, input.data.projectId),
                eq(s.projects.workspaceId, p.workspaceId),
              ),
            );
          if (!project) fail("INVALID_PROJECT", "项目不存在。");
        }
        const versionId = randomUUID();
        let experienceId = input.experienceId,
          number = 1;
        if (experienceId) {
          const [current] = await tx
            .select()
            .from(s.experiences)
            .where(
              and(
                eq(s.experiences.id, experienceId),
                eq(s.experiences.workspaceId, p.workspaceId),
              ),
            )
            .for("update");
          if (!current) fail("NOT_FOUND", "经历不存在。", 404);
          if (current.currentVersionId !== input.knownVersionId)
            fail("VERSION_CONFLICT", "经历已更新，请读取最新版本后重试。", 409);
          const [previous] = await tx
            .select()
            .from(s.experienceVersions)
            .where(eq(s.experienceVersions.id, current.currentVersionId));
          number = previous.number + 1;
        } else {
          experienceId = randomUUID();
          await tx
            .insert(s.experiences)
            .values({
              id: experienceId,
              workspaceId: p.workspaceId,
              currentVersionId: versionId,
            });
        }
        const { evidence: excerpts, ...data } = input.data;
        await tx
          .insert(s.experienceVersions)
          .values({
            id: versionId,
            experienceId,
            number,
            data,
            occurredAt: new Date(data.occurredAt),
            projectId: data.projectId,
            actor: p.subject,
            connectionId: p.connectionId,
          });
        if (excerpts.length)
          await tx
            .insert(s.evidence)
            .values(excerpts.map((e) => ({ versionId, ...e })));
        await tx
          .update(s.experiences)
          .set({ currentVersionId: versionId })
          .where(eq(s.experiences.id, experienceId));
        return { experienceId, versionId, number };
      },
    );
  }

  /** 在已知经历版本上追加用户补充，保留原始来源和既有补充。 */
  async annotate(p: Principal, raw: unknown) {
    const input = z
      .object({
        experienceId: z.uuid(),
        knownVersionId: z.uuid(),
        submissionId: z.string().min(1).max(160),
        body: z.string().trim().min(1).max(12000),
      })
      .strict()
      .parse(raw);
    return this.write(
      p,
      "annotate",
      input.submissionId,
      input,
      "experience:write",
      async (tx) => {
        const [experience] = await tx
          .select()
          .from(s.experiences)
          .where(
            and(
              eq(s.experiences.id, input.experienceId),
              eq(s.experiences.workspaceId, p.workspaceId),
            ),
          )
          .for("update");
        if (!experience) fail("NOT_FOUND", "经历不存在。", 404);
        if (experience.currentVersionId !== input.knownVersionId)
          fail("VERSION_CONFLICT", "经历已更新，请刷新后保存补充。", 409);
        const [annotation] = await tx
          .insert(s.annotations)
          .values({
            experienceId: experience.id,
            body: input.body,
            author: p.subject,
          })
          .returning();
        return { annotationId: annotation.id };
      },
    );
  }

  /** 创建当前空间的项目；同名项目复用已有记录，提交重试走统一幂等入口。 */
  async createProject(p: Principal, raw: unknown) {
    const input = z
      .object({
        name: z.string().trim().min(1).max(100),
        submissionId: z.string().min(1).max(160),
      })
      .strict()
      .parse(raw);
    return this.write(
      p,
      "project",
      input.submissionId,
      input,
      "experience:write",
      async (tx) => {
        const [project] = await tx
          .insert(s.projects)
          .values({ workspaceId: p.workspaceId, name: input.name })
          .onConflictDoUpdate({
            target: [s.projects.workspaceId, s.projects.name],
            set: { name: input.name },
          })
          .returning();
        return { projectId: project.id };
      },
    );
  }

  /**
   * 为指定整周建立固定材料快照，续页沿用同一份版本和补充 ID 清单。
   * 可重复读事务保证建快照时取数一致，后续更正与晚到记录留待新快照读取。
   */
  async listMaterials(p: Principal, raw: unknown) {
    limitInput(raw);
    const input = listInput.parse(raw);
    const range = weekRange(input.weekStart, input.timezone);
    return this.db.transaction(
      async (tx) => {
        await this.authorize(tx, p, "experience:read");
        let snapshot;
        if (input.snapshotId) {
          [snapshot] = await tx
            .select()
            .from(s.snapshots)
            .where(
              and(
                eq(s.snapshots.id, input.snapshotId),
                eq(s.snapshots.workspaceId, p.workspaceId),
              ),
            );
          if (!snapshot || snapshot.expiresAt < new Date())
            fail(
              "SNAPSHOT_EXPIRED",
              "材料快照不存在或已过期，请从第一页重新读取。",
              410,
            );
          if (
            snapshot.weekStart !== input.weekStart ||
            snapshot.timezone !== input.timezone
          )
            fail("SNAPSHOT_MISMATCH", "续页必须沿用同一周期与时区。");
        } else {
          const [workspace] = await tx
            .select()
            .from(s.workspaces)
            .where(eq(s.workspaces.id, p.workspaceId));
          if (input.timezone !== workspace.timezone)
            fail("TIMEZONE_MISMATCH", "请使用网页设置中的主人时区。");
          if (input.offset !== 0)
            fail("SNAPSHOT_REQUIRED", "续页需要快照标识。");
          const rows = await tx
            .select({
              id: s.experiences.id,
              versionId: s.experienceVersions.id,
            })
            .from(s.experiences)
            .innerJoin(
              s.experienceVersions,
              eq(s.experiences.currentVersionId, s.experienceVersions.id),
            )
            .where(
              and(
                eq(s.experiences.workspaceId, p.workspaceId),
                gte(s.experienceVersions.occurredAt, range.start),
                lt(s.experienceVersions.occurredAt, range.end),
              ),
            )
            .orderBy(
              asc(s.experienceVersions.occurredAt),
              asc(s.experiences.id),
            )
            .limit(10001);
          if (rows.length > 10000)
            fail("TOO_MANY_MATERIALS", "周期材料超过首版上限。");
          const notes = rows.length
            ? await tx
                .select()
                .from(s.annotations)
                .where(
                  inArray(
                    s.annotations.experienceId,
                    rows.map((r) => r.id),
                  ),
                )
                .orderBy(asc(s.annotations.createdAt), asc(s.annotations.id))
            : [];
          const manifest = rows.map((r) => ({
            experienceId: r.id,
            versionId: r.versionId,
            annotationIds: notes
              .filter((a) => a.experienceId === r.id)
              .map((a) => a.id),
          }));
          [snapshot] = await tx
            .insert(s.snapshots)
            .values({
              workspaceId: p.workspaceId,
              weekStart: input.weekStart,
              timezone: input.timezone,
              periodStart: range.start,
              periodEnd: range.end,
              manifest,
              expiresAt: new Date(Date.now() + 86400000),
            })
            .returning();
        }
        const slice = snapshot.manifest.slice(
          input.offset,
          input.offset + input.limit,
        );
        const items = await this.materials(tx, slice);
        const nextOffset =
          input.offset + items.length < snapshot.manifest.length
            ? input.offset + items.length
            : null;
        const [currentReport] = await tx
          .select()
          .from(s.reports)
          .where(
            and(
              eq(s.reports.workspaceId, p.workspaceId),
              eq(s.reports.weekStart, snapshot.weekStart),
              eq(s.reports.timezone, snapshot.timezone),
            ),
          );
        return {
          currentReportVersionId: currentReport?.currentVersionId ?? null,
          snapshotId: snapshot.id,
          weekStart: snapshot.weekStart,
          timezone: snapshot.timezone,
          periodStart: snapshot.periodStart,
          periodEnd: snapshot.periodEnd,
          total: snapshot.manifest.length,
          items,
          nextOffset,
          expiresAt: snapshot.expiresAt,
        };
      },
      { isolationLevel: "repeatable read" },
    );
  }

  /** 按固定清单还原经历版本、证据和补充，供快照分页及历史周报追溯使用。 */
  private async materials(tx: Tx, manifest: Manifest) {
    if (!manifest.length) return [];
    const versionIds = manifest.map((m) => m.versionId),
      noteIds = manifest.flatMap((m) => m.annotationIds);
    const versions = await tx
      .select()
      .from(s.experienceVersions)
      .where(inArray(s.experienceVersions.id, versionIds));
    const excerpts = await tx
      .select()
      .from(s.evidence)
      .where(inArray(s.evidence.versionId, versionIds))
      .orderBy(asc(s.evidence.id));
    const notes = noteIds.length
      ? await tx
          .select()
          .from(s.annotations)
          .where(inArray(s.annotations.id, noteIds))
          .orderBy(asc(s.annotations.createdAt), asc(s.annotations.id))
      : [];
    return manifest.map((m) => ({
      ...m,
      version: versions.find((v) => v.id === m.versionId)!,
      evidence: excerpts.filter((e) => e.versionId === m.versionId),
      annotations: notes.filter((a) => m.annotationIds.includes(a.id)),
    }));
  }

  /**
   * 校验完整快照输入与引用，保存客户端模型生成的周报及其输入关系。
   * 重新保存需核对已知周报版本；始终追加版本，失败时保留上一份成功结果。
   */
  async saveReport(p: Principal, raw: unknown) {
    limitInput(raw);
    const input = reportInput.parse(raw);
    return this.write(
      p,
      "save_weekly_report",
      input.submissionId,
      input,
      "report:write",
      async (tx) => {
        const [snapshot] = await tx
          .select()
          .from(s.snapshots)
          .where(
            and(
              eq(s.snapshots.id, input.snapshotId),
              eq(s.snapshots.workspaceId, p.workspaceId),
            ),
          );
        if (!snapshot || snapshot.expiresAt < new Date())
          fail("SNAPSHOT_EXPIRED", "请重新读取完整周期材料。", 410);
        if (
          hash([...input.inputVersionIds].sort()) !==
          hash(snapshot.manifest.map((m) => m.versionId).sort())
        )
          fail("INCOMPLETE_INPUTS", "输入版本必须与完整材料清单一致。");
        const materials = await this.materials(tx, snapshot.manifest);
        for (const citation of input.citations) {
          const item = materials.find(
            (m) => m.versionId === citation.versionId,
          );
          if (
            !item ||
            (citation.evidenceId &&
              !item.evidence.some((e) => e.id === citation.evidenceId)) ||
            (citation.annotationId &&
              !item.annotationIds.includes(citation.annotationId))
          )
            fail(
              "INVALID_CITATION",
              "引用必须属于该快照内的经历、证据或用户补充。",
            );
        }
        await this.lock(
          tx,
          JSON.stringify([
            p.workspaceId,
            "report",
            snapshot.weekStart,
            snapshot.timezone,
          ]),
        );
        const [existing] = await tx
          .select()
          .from(s.reports)
          .where(
            and(
              eq(s.reports.workspaceId, p.workspaceId),
              eq(s.reports.weekStart, snapshot.weekStart),
              eq(s.reports.timezone, snapshot.timezone),
            ),
          )
          .for("update");
        if (
          (existing?.currentVersionId ?? undefined) !==
          input.knownReportVersionId
        )
          fail(
            "VERSION_CONFLICT",
            "周报版本已变化；重新读取当前版本后保存。",
            409,
          );
        const reportId = existing?.id ?? randomUUID(),
          versionId = randomUUID();
        let number = 1;
        if (existing) {
          const [previous] = await tx
            .select()
            .from(s.reportVersions)
            .where(eq(s.reportVersions.id, existing.currentVersionId));
          number = previous.number + 1;
        } else
          await tx
            .insert(s.reports)
            .values({
              id: reportId,
              workspaceId: p.workspaceId,
              weekStart: snapshot.weekStart,
              timezone: snapshot.timezone,
              currentVersionId: versionId,
            });
        await tx
          .insert(s.reportVersions)
          .values({
            id: versionId,
            reportId,
            number,
            markdown: input.markdown,
            citations: input.citations,
            manifest: snapshot.manifest,
            periodStart: snapshot.periodStart,
            periodEnd: snapshot.periodEnd,
            rulesVersion: input.rulesVersion,
            actor: p.subject,
            connectionId: p.connectionId,
          });
        if (snapshot.manifest.length)
          await tx
            .insert(s.reportInputs)
            .values(
              snapshot.manifest.map((m) => ({
                reportVersionId: versionId,
                experienceId: m.experienceId,
                versionId: m.versionId,
              })),
            );
        await tx
          .update(s.reports)
          .set({ currentVersionId: versionId })
          .where(eq(s.reports.id, reportId));
        return { reportId, versionId, number };
      },
    );
  }

  /** 按筛选条件读取当前经历版本，用发生时间和经历 ID 作为分页游标。 */
  async browse(p: Principal, raw: unknown = {}) {
    const { cursor, ...filters } = z.object({
      ...activityInput.shape,
      cursor: z.object({ occurredAt: z.iso.datetime({ offset: true }), id: z.uuid() }).optional(),
    }).strict().parse(raw);
    const input = activityInput.parse(filters);
    return this.db.transaction(async (tx) => {
      const workspace = await this.authorize(tx, p, "experience:read");
      const rows = await tx
        .select({ experience: s.experiences, version: s.experienceVersions })
        .from(s.experiences)
        .innerJoin(s.experienceVersions, eq(s.experiences.currentVersionId, s.experienceVersions.id))
        .where(and(
          activityWhere(p.workspaceId, workspace.timezone, input),
          cursor ? sql`(${s.experienceVersions.occurredAt}, ${s.experiences.id}) < (${cursor.occurredAt}::timestamptz, ${cursor.id}::uuid)` : undefined,
        ))
        .orderBy(desc(s.experienceVersions.occurredAt), desc(s.experiences.id))
        .limit(51);
      const items = rows.slice(0, 50), last = items.at(-1);
      return {
        items,
        nextCursor: rows.length > 50 && last ? { occurredAt: last.version.occurredAt.toISOString(), id: last.experience.id } : null,
      };
    });
  }

  /** 聚合全部匹配经历，统计范围与列表筛选一致，不受当前列表页数限制。 */
  async activity(p: Principal, raw: unknown = {}) {
    const input = activityInput.parse(raw);
    return this.db.transaction(async (tx) => {
      const workspace = await this.authorize(tx, p, "experience:read");
      return readActivity(tx, p.workspaceId, workspace.timezone, input);
    }, { isolationLevel: "repeatable read" });
  }

  /** 按主人时区读取单月日历数量和事项预览，保持同次查询内的数据一致。 */
  async calendar(p: Principal, raw: unknown) {
    const input = activityInput.parse(raw);
    if (!input.from || !input.to || input.from.slice(0, 7) !== input.to.slice(0, 7))
      fail("INVALID_DATE", "日历读取需要同一个月内的起止日期。");
    return this.db.transaction(async (tx) => {
      const workspace = await this.authorize(tx, p, "experience:read");
      return readCalendar(tx, p.workspaceId, workspace.timezone, input);
    }, { isolationLevel: "repeatable read" });
  }

  /** 读取当前或指定历史版本的详情，同时返回版本列表、对应证据和用户补充。 */
  async detail(p: Principal, experienceId: string, versionId?: string) {
    z.uuid().parse(experienceId);
    if (versionId) z.uuid().parse(versionId);
    return this.db.transaction(async (tx) => {
      await this.authorize(tx, p, "experience:read");
      const [experience] = await tx
        .select()
        .from(s.experiences)
        .where(
          and(
            eq(s.experiences.id, experienceId),
            eq(s.experiences.workspaceId, p.workspaceId),
          ),
        );
      if (!experience) fail("NOT_FOUND", "经历不存在。", 404);
      const versions = await tx
        .select()
        .from(s.experienceVersions)
        .where(eq(s.experienceVersions.experienceId, experience.id))
        .orderBy(desc(s.experienceVersions.number));
      const version = versions.find(
        (v) => v.id === (versionId ?? experience.currentVersionId),
      );
      if (!version) fail("NOT_FOUND", "版本不存在。", 404);
      const excerpts = await tx
        .select()
        .from(s.evidence)
        .where(eq(s.evidence.versionId, version.id))
        .orderBy(asc(s.evidence.id));
      const notes = await tx
        .select()
        .from(s.annotations)
        .where(eq(s.annotations.experienceId, experience.id))
        .orderBy(asc(s.annotations.createdAt), asc(s.annotations.id));
      return {
        experience,
        version,
        versions,
        evidence: excerpts,
        annotations: notes,
      };
    });
  }

  /** 按周期倒序读取最近 100 份周报，每份展示当前版本。 */
  async reportList(p: Principal) {
    return this.db.transaction(async (tx) => {
      await this.authorize(tx, p, "experience:read");
      return tx
        .select({ report: s.reports, version: s.reportVersions })
        .from(s.reports)
        .innerJoin(
          s.reportVersions,
          eq(s.reports.currentVersionId, s.reportVersions.id),
        )
        .where(eq(s.reports.workspaceId, p.workspaceId))
        .orderBy(desc(s.reports.weekStart))
        .limit(100);
    });
  }

  /** 还原周报当时的输入材料，并比较当前整周清单以判断材料是否已变化。 */
  async reportDetail(p: Principal, reportId: string, versionId?: string) {
    z.uuid().parse(reportId);
    if (versionId) z.uuid().parse(versionId);
    return this.db.transaction(
      async (tx) => {
        await this.authorize(tx, p, "experience:read");
        const [report] = await tx
          .select()
          .from(s.reports)
          .where(
            and(
              eq(s.reports.id, reportId),
              eq(s.reports.workspaceId, p.workspaceId),
            ),
          );
        if (!report) fail("NOT_FOUND", "周报不存在。", 404);
        const versions = await tx
          .select()
          .from(s.reportVersions)
          .where(eq(s.reportVersions.reportId, report.id))
          .orderBy(desc(s.reportVersions.number));
        const version = versions.find(
          (v) => v.id === (versionId ?? report.currentVersionId),
        );
        if (!version) fail("NOT_FOUND", "版本不存在。", 404);
        const materials = await this.materials(tx, version.manifest);
        const range = weekRange(report.weekStart, report.timezone);
        const rows = await tx
          .select({
            experienceId: s.experiences.id,
            versionId: s.experiences.currentVersionId,
          })
          .from(s.experiences)
          .innerJoin(
            s.experienceVersions,
            eq(s.experienceVersions.id, s.experiences.currentVersionId),
          )
          .where(
            and(
              eq(s.experiences.workspaceId, p.workspaceId),
              gte(s.experienceVersions.occurredAt, range.start),
              lt(s.experienceVersions.occurredAt, range.end),
            ),
          )
          .orderBy(asc(s.experienceVersions.occurredAt), asc(s.experiences.id));
        const notes = rows.length
          ? await tx
              .select()
              .from(s.annotations)
              .where(
                inArray(
                  s.annotations.experienceId,
                  rows.map((r) => r.experienceId),
                ),
              )
              .orderBy(asc(s.annotations.createdAt), asc(s.annotations.id))
          : [];
        const currentManifest = rows.map((r) => ({
          ...r,
          annotationIds: notes
            .filter((a) => a.experienceId === r.experienceId)
            .map((a) => a.id),
        }));
        return {
          report,
          version,
          versions,
          materials,
          stale: hash(currentManifest) !== hash(version.manifest),
        };
      },
      { isolationLevel: "repeatable read" },
    );
  }

  /** 按主人时区汇总指定整周的当前经历，分别统计已知时长与时长未知的数量。 */
  async statistics(p: Principal, weekStart: string) {
    return this.db.transaction(
      async (tx) => {
        const workspace = await this.authorize(tx, p, "experience:read");
        const range = weekRange(weekStart, workspace.timezone);
        const day = sql<string>`(${s.experienceVersions.occurredAt} at time zone ${workspace.timezone})::date::text`;
        const where = and(
          eq(s.experiences.workspaceId, p.workspaceId),
          gte(s.experienceVersions.occurredAt, range.start),
          lt(s.experienceVersions.occurredAt, range.end),
        );
        const days = await tx
          .select({
            date: day,
            count: sql<number>`count(*)`.mapWith(Number),
            unknown:
              sql<number>`count(*) filter (where ${s.experienceVersions.data}->>'durationMinutes' is null)`.mapWith(
                Number,
              ),
            knownMinutes:
              sql<number>`coalesce(sum((${s.experienceVersions.data}->>'durationMinutes')::int),0)`.mapWith(
                Number,
              ),
          })
          .from(s.experiences)
          .innerJoin(
            s.experienceVersions,
            eq(s.experiences.currentVersionId, s.experienceVersions.id),
          )
          .where(where)
          .groupBy(sql`1`)
          .orderBy(sql`1`);
        const topics = await tx.execute<{ tag: string; count: string }>(
          sql`select topics.tag, count(distinct ${s.experiences.id})::text as count from ${s.experiences} join ${s.experienceVersions} on ${s.experiences.currentVersionId}=${s.experienceVersions.id} cross join lateral jsonb_array_elements_text(${s.experienceVersions.data}->'tags') as topics(tag) where ${where} group by topics.tag order by count(distinct ${s.experiences.id}) desc, topics.tag limit 20`,
        );
        return {
          weekStart,
          timezone: workspace.timezone,
          ...range,
          days,
          total: days.reduce((n, d) => n + d.count, 0),
          activeDays: days.length,
          unknown: days.reduce((n, d) => n + d.unknown, 0),
          knownMinutes: days.reduce((n, d) => n + d.knownMinutes, 0),
          topics: topics.rows.map((t) => ({ ...t, count: Number(t.count) })),
        };
      },
      { isolationLevel: "repeatable read" },
    );
  }

  /** 由网页主人更新时区；后续日期统计和新建周快照按新时区计算。 */
  async setTimezone(p: Principal, raw: unknown) {
    if (p.connectionId) fail("FORBIDDEN", "请在网页设置时区。", 403);
    const input = z
      .object({
        timezone: z.string().min(1).max(80),
        submissionId: z.string().min(1).max(160),
      })
      .strict()
      .parse(raw);
    weekRange("2026-11-23", input.timezone);
    return this.write(
      p,
      "timezone",
      input.submissionId,
      input,
      "experience:write",
      async (tx) => {
        await tx
          .update(s.workspaces)
          .set({ timezone: input.timezone })
          .where(eq(s.workspaces.id, p.workspaceId));
        return { timezone: input.timezone };
      },
    );
  }

  /** 读取当前空间设置、逻辑接入和项目，供网页展示及确认主人时区。 */
  async settings(p: Principal) {
    return this.db.transaction(async (tx) => {
      await this.authorize(tx, p, "experience:read");
      const [space] = await tx
        .select()
        .from(s.workspaces)
        .where(eq(s.workspaces.id, p.workspaceId));
      return {
        space,
        connections: await tx
          .select()
          .from(s.connections)
          .where(eq(s.connections.workspaceId, p.workspaceId))
          .orderBy(asc(s.connections.createdAt)),
        projects: await tx
          .select()
          .from(s.projects)
          .where(eq(s.projects.workspaceId, p.workspaceId))
          .orderBy(asc(s.projects.name)),
      };
    });
  }

  /** 由网页主人配置 OAuth 客户端的业务权限；已有或停用的接入不能重复创建。 */
  async provisionConnection(p: Principal, raw: unknown) {
    if (p.connectionId) fail("FORBIDDEN", "请在网页登录后管理连接。", 403);
    const input = z
      .object({
        issuer: z.url(),
        clientId: z.string().trim().min(1).max(2048),
        name: z.string().trim().min(1).max(100),
        permissions: z.array(z.enum(permissions)).min(1).max(3),
      })
      .strict()
      .parse(raw);
    return this.db.transaction(async (tx) => {
      await this.authorize(tx, p, "experience:write");
      const [existing] = await tx
        .select()
        .from(s.connections)
        .where(
          and(
            eq(s.connections.workspaceId, p.workspaceId),
            eq(s.connections.issuer, input.issuer),
            eq(s.connections.subject, p.subject),
            eq(s.connections.clientId, input.clientId),
          ),
        );
      if (existing)
        fail(
          "CONNECTION_EXISTS",
          "逻辑接入已存在；停用后不会自动恢复，请使用新的 OAuth 客户端接入。",
          409,
        );
      const [connection] = await tx
        .insert(s.connections)
        .values({ ...input, workspaceId: p.workspaceId, subject: p.subject })
        .returning();
      return { connectionId: connection.id };
    });
  }

  /** 停用指定接入；更新锁会等待使用该连接的事务完成，后续调用将被拒绝。 */
  async revoke(p: Principal, connectionId: string) {
    z.uuid().parse(connectionId);
    if (p.connectionId) fail("FORBIDDEN", "请在网页管理连接。", 403);
    return this.db.transaction(async (tx) => {
      await this.authorize(tx, p, "experience:write");
      const rows = await tx
        .update(s.connections)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(s.connections.id, connectionId),
            eq(s.connections.workspaceId, p.workspaceId),
          ),
        )
        .returning();
      if (!rows.length) fail("NOT_FOUND", "连接不存在。", 404);
      return { revoked: true };
    });
  }
}
