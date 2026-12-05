import { createHash } from "node:crypto";
import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";
import { fail } from "./errors";
export const id = z.uuid();

/** 规范化不含账号密码的 HTTP(S) 链接，无效或不允许的链接返回 undefined。 */
export function safeUrl(value: string | undefined | null) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

const link = z
  .string()
  .max(2048)
  .refine((value) => !!safeUrl(value), "只允许 HTTP/HTTPS 链接");
export const experienceData = z
  .object({
    title: z.string().trim().min(1).max(160),
    summary: z.string().trim().min(1).max(12000),
    type: z.enum(["work", "learning", "reflection"]),
    occurredAt: z.iso.datetime({ offset: true }),
    projectId: id.nullable().default(null),
    durationMinutes: z
      .number()
      .int()
      .min(0)
      .max(100000)
      .nullable()
      .default(null),
    tags: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
    stage: z.enum(["exposure", "questioning", "application", "mastery"]),
    participation: z
      .object({
        user: z.string().trim().min(1).max(2000),
        agent: z.string().trim().min(1).max(2000),
      })
      .strict(),
    source: z
      .object({
        client: z.string().trim().min(1).max(100),
        eventId: z.string().trim().min(1).max(200),
        url: link.optional(),
      })
      .strict(),
    evidence: z
      .array(
        z
          .object({
            excerpt: z.string().trim().min(1).max(4000),
            url: link.optional(),
          })
          .strict(),
      )
      .max(20)
      .default([]),
  })
  .strict();
export type ExperienceData = z.infer<typeof experienceData>;
export const recordInput = z
  .object({
    submissionId: z.string().min(1).max(160),
    experienceId: id.optional(),
    knownVersionId: id.optional(),
    data: experienceData,
  })
  .strict()
  .refine(
    (x) => !!x.experienceId === !!x.knownVersionId,
    "更新时需要经历与已知版本",
  );
export const listInput = z
  .object({
    weekStart: z.iso.date(),
    timezone: z.string().min(1).max(80),
    snapshotId: id.optional(),
    offset: z.number().int().min(0).max(10000).default(0),
    limit: z.number().int().min(1).max(50).default(25),
  })
  .strict();
export const citation = z
  .object({
    versionId: id,
    evidenceId: id.optional(),
    annotationId: id.optional(),
    label: z.string().trim().min(1).max(160),
  })
  .strict();
export const reportInput = z
  .object({
    submissionId: z.string().min(1).max(160),
    snapshotId: id,
    inputVersionIds: z.array(id).max(10000),
    knownReportVersionId: id.optional(),
    markdown: z.string().trim().min(1).max(120000),
    citations: z.array(citation).max(500),
    rulesVersion: z.string().trim().min(1).max(100),
  })
  .strict();
export type Manifest = {
  experienceId: string;
  versionId: string;
  annotationIds: string[];
}[];

/** 按当地周一计算含起点、不含终点的整周范围，兼容夏令时导致的周时长变化。 */
export function weekRange(weekStart: string, timezone: string) {
  try {
    const day = Temporal.PlainDate.from(weekStart);
    if (day.dayOfWeek !== 1) fail("INVALID_WEEK", "周期必须从当地周一开始。");
    const start = day.toZonedDateTime({
      timeZone: timezone,
      plainTime: "00:00",
    });
    const end = day
      .add({ days: 7 })
      .toZonedDateTime({ timeZone: timezone, plainTime: "00:00" });
    return {
      start: new Date(start.epochMilliseconds),
      end: new Date(end.epochMilliseconds),
      endDate: day.add({ days: 7 }).toString(),
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AppError") throw error;
    fail("INVALID_WEEK", "请使用有效的周一日期和 IANA 时区。");
  }
}

/** 将当前时刻换算到主人时区，取得该周周一的当地日期。 */
export function currentMonday(timezone: string, now = Temporal.Now.instant()) {
  const day = now.toZonedDateTimeISO(timezone).toPlainDate();
  return day.subtract({ days: day.dayOfWeek - 1 }).toString();
}

/** 递归排序对象键并保留数组顺序，使键顺序不同的等价参数得到相同序列。 */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value !== null && typeof value === "object")
    return `{${Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`)
      .join(",")}}`;
  return JSON.stringify(value);
}

/** 对规范化数据计算摘要，用于识别提交内容和比较材料清单是否变化。 */
export function hash(value: unknown) {
  return createHash("sha256").update(canonical(value)).digest("hex");
}

/** 限制业务层收到的序列化输入大小，直接调用服务时也执行同样的大小校验。 */
export function limitInput(value: unknown) {
  if (Buffer.byteLength(JSON.stringify(value)) > 256 * 1024)
    fail("INPUT_TOO_LARGE", "请求不得超过 256 KiB。", 413);
}

/** 按主人时区计算一个自然日的起止时刻，终点为下一天零点。 */
export function dayRange(date: string, timezone: string) {
  try {
    const day = Temporal.PlainDate.from(date);
    return {
      start: new Date(
        day.toZonedDateTime({ timeZone: timezone, plainTime: "00:00" })
          .epochMilliseconds,
      ),
      end: new Date(
        day
          .add({ days: 1 })
          .toZonedDateTime({ timeZone: timezone, plainTime: "00:00" })
          .epochMilliseconds,
      ),
    };
  } catch {
    fail("INVALID_DATE", "请使用有效日期和 IANA 时区。");
  }
}
