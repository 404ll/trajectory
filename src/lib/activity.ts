import { and, asc, desc, eq, gte, lt, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "./db";
import * as s from "./schema";
import { dayRange } from "./rules";

export const activityInput = z.object({
  projectId: z.union([z.uuid(), z.literal("unassigned")]).optional(),
  q: z.string().trim().max(200).optional(),
  type: z.enum(["work", "learning", "reflection"]).optional(),
  tag: z.string().trim().min(1).max(60).optional(),
  date: z.iso.date().optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
}).strict().refine(value => !(value.date && (value.from || value.to)), "单日与日期范围不能同时使用")
  .refine(value => !value.from || !value.to || value.from <= value.to, "结束日期不能早于开始日期");
export type ActivityFilters = z.infer<typeof activityInput>;
export type ActivityQuery = Partial<Record<keyof ActivityFilters, string>>;
export function parseActivityQuery(query: ActivityQuery) {
  return activityInput.parse(Object.fromEntries(
    Object.entries(query).filter(([key, value]) => key in activityInput.shape && value),
  ));
}
type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
export function activityWhere(workspaceId: string, timezone: string, input: ActivityFilters) {
  const start = input.date || input.from, end = input.date || input.to;
  const pattern = input.q ? `%${input.q.replace(/[\\%_]/g, "\\$&")}%` : undefined;
  return and(
    eq(s.experiences.workspaceId, workspaceId),
    start ? gte(s.experienceVersions.occurredAt, dayRange(start, timezone).start) : undefined,
    end ? lt(s.experienceVersions.occurredAt, dayRange(end, timezone).end) : undefined,
    input.projectId === "unassigned" ? sql`${s.experienceVersions.projectId} is null` : input.projectId ? eq(s.experienceVersions.projectId, input.projectId) : undefined,
    input.type ? sql`${s.experienceVersions.data}->>'type' = ${input.type}` : undefined,
    input.tag ? sql`${s.experienceVersions.data}->'tags' @> ${JSON.stringify([input.tag])}::jsonb` : undefined,
    pattern ? sql`(${s.experienceVersions.data}->>'title' ilike ${pattern} or ${s.experienceVersions.data}->>'summary' ilike ${pattern} or exists (select 1 from jsonb_array_elements_text(${s.experienceVersions.data}->'tags') as searched(tag) where searched.tag ilike ${pattern}))` : undefined,
  );
}
export async function readActivity(tx: Tx, workspaceId: string, timezone: string, input: ActivityFilters) {
  const where = activityWhere(workspaceId, timezone, input);
  const day = sql<string>`(${s.experienceVersions.occurredAt} at time zone ${timezone})::date::text`;
  const days = await tx.select({
    date: day,
    count: sql<number>`count(*)`.mapWith(Number),
    unknown: sql<number>`count(*) filter (where ${s.experienceVersions.data}->>'durationMinutes' is null)`.mapWith(Number),
    knownMinutes: sql<number>`coalesce(sum((${s.experienceVersions.data}->>'durationMinutes')::int),0)`.mapWith(Number),
  }).from(s.experiences).innerJoin(s.experienceVersions, eq(s.experiences.currentVersionId, s.experienceVersions.id)).where(where).groupBy(sql`1`).orderBy(sql`1`);
  const types = await tx.select({
    type: sql<string>`${s.experienceVersions.data}->>'type'`,
    count: sql<number>`count(*)`.mapWith(Number),
  }).from(s.experiences).innerJoin(s.experienceVersions, eq(s.experiences.currentVersionId, s.experienceVersions.id))
    .where(activityWhere(workspaceId, timezone, { ...input, type: undefined })).groupBy(sql`1`);
  const topicRows = await tx.execute<{ tag: string; count: string; days: string; total_topics: string }>(sql`
    select topics.tag, count(distinct ${s.experiences.id})::text as count,
      count(distinct ${day})::text as days, (count(*) over())::text as total_topics
    from ${s.experiences} join ${s.experienceVersions} on ${s.experiences.currentVersionId}=${s.experienceVersions.id}
    cross join lateral jsonb_array_elements_text(${s.experienceVersions.data}->'tags') as topics(tag)
    where ${where} group by topics.tag order by count(distinct ${s.experiences.id}) desc, topics.tag limit 20
  `);
  const topics = topicRows.rows.map(row => ({ tag: row.tag, count: Number(row.count), days: Number(row.days) }));
  const sample = { id: s.experiences.id, versionId: s.experienceVersions.id, title: sql<string>`${s.experienceVersions.data}->>'title'`, date: day };
  const recurrences = await Promise.all(topics.filter(topic => topic.days >= 2).slice(0, 3).map(async topic => {
    const sampleWhere = and(where, sql`${s.experienceVersions.data}->'tags' @> ${JSON.stringify([topic.tag])}::jsonb`);
    const [first, last] = await Promise.all([
      tx.select(sample).from(s.experiences).innerJoin(s.experienceVersions, eq(s.experiences.currentVersionId, s.experienceVersions.id)).where(sampleWhere).orderBy(asc(s.experienceVersions.occurredAt), asc(s.experiences.id)).limit(1),
      tx.select(sample).from(s.experiences).innerJoin(s.experienceVersions, eq(s.experiences.currentVersionId, s.experienceVersions.id)).where(sampleWhere).orderBy(desc(s.experienceVersions.occurredAt), desc(s.experiences.id)).limit(1),
    ]);
    return { ...topic, items: [...first, ...last] };
  }));
  const questions = await tx.select(sample).from(s.experiences).innerJoin(s.experienceVersions, eq(s.experiences.currentVersionId, s.experienceVersions.id))
    .where(and(where, sql`${s.experienceVersions.data}->>'stage' = 'questioning'`)).orderBy(desc(s.experienceVersions.occurredAt), desc(s.experiences.id)).limit(3);
  return {
    timezone, days, types, topics, recurrences, questions,
    total: days.reduce((sum, item) => sum + item.count, 0), activeDays: days.length,
    knownMinutes: days.reduce((sum, item) => sum + item.knownMinutes, 0), unknown: days.reduce((sum, item) => sum + item.unknown, 0),
    topicCount: Number(topicRows.rows[0]?.total_topics || 0),
  };
}
export type ActivitySummary = Awaited<ReturnType<typeof readActivity>>;
export type CalendarDay = { date: string; count: number; items: { id: string; title: string }[] };
export async function readCalendar(tx: Tx, workspaceId: string, timezone: string, input: ActivityFilters): Promise<CalendarDay[]> {
  const day = sql`(${s.experienceVersions.occurredAt} at time zone ${timezone})::date::text`;
  const result = await tx.execute<{ id: string; title: string; date: string; count: string }>(sql`
    with ranked as (
      select ${s.experiences.id} as id, ${s.experienceVersions.data}->>'title' as title, ${day} as date,
        count(*) over (partition by ${day})::text as count,
        row_number() over (partition by ${day} order by ${s.experienceVersions.occurredAt} desc, ${s.experiences.id} desc) as position
      from ${s.experiences} join ${s.experienceVersions} on ${s.experiences.currentVersionId}=${s.experienceVersions.id}
      where ${activityWhere(workspaceId, timezone, input)}
    ) select id, title, date, count from ranked where position <= 10 order by date, position
  `);
  const days = new Map<string, CalendarDay>();
  for (const row of result.rows) {
    if (!days.has(row.date)) days.set(row.date, { date: row.date, count: Number(row.count), items: [] });
    days.get(row.date)!.items.push({ id: row.id, title: row.title });
  }
  return [...days.values()];
}
