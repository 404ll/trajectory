import {
  pgTable,
  text,
  uuid,
  timestamp,
  jsonb,
  integer,
  uniqueIndex,
  index,
  date,
  foreignKey,
} from "drizzle-orm/pg-core";
import type { ExperienceData, Manifest } from "./rules";
import type { z } from "zod";
import type { citation } from "./rules";
const time = (name: string) =>
  timestamp(name, { withTimezone: true, mode: "date" });
export const workspaces = pgTable("workspaces", {
  id: text().primaryKey(),
  ownerId: text().notNull().unique(),
  timezone: text().notNull().default("Asia/Shanghai"),
});
export const connections = pgTable(
  "connections",
  {
    id: uuid().primaryKey().defaultRandom(),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id),
    issuer: text().notNull(),
    subject: text().notNull(),
    clientId: text().notNull(),
    name: text().notNull(),
    permissions: jsonb().$type<string[]>().notNull(),
    revokedAt: time("revoked_at"),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("connection_identity").on(
      t.workspaceId,
      t.issuer,
      t.subject,
      t.clientId,
    ),
  ],
);
export const projects = pgTable(
  "projects",
  {
    id: uuid().primaryKey().defaultRandom(),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id),
    name: text().notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("project_name").on(t.workspaceId, t.name)],
);
export const experiences = pgTable(
  "experiences",
  {
    id: uuid().primaryKey().defaultRandom(),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id),
    currentVersionId: uuid().notNull(),
    receivedAt: time("received_at").notNull().defaultNow(),
  },
  (t) => [index("experiences_workspace").on(t.workspaceId)],
);
export const experienceVersions = pgTable(
  "experience_versions",
  {
    id: uuid().primaryKey().defaultRandom(),
    experienceId: uuid()
      .notNull()
      .references(() => experiences.id),
    number: integer().notNull(),
    data: jsonb().$type<Omit<ExperienceData, "evidence">>().notNull(),
    occurredAt: time("occurred_at").notNull(),
    projectId: uuid().references(() => projects.id),
    actor: text().notNull(),
    connectionId: uuid().references(() => connections.id),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("experience_version_number").on(t.experienceId, t.number),
    uniqueIndex("experience_version_pair").on(t.experienceId, t.id),
  ],
);
export const evidence = pgTable("evidence", {
  id: uuid().primaryKey().defaultRandom(),
  versionId: uuid()
    .notNull()
    .references(() => experienceVersions.id),
  excerpt: text().notNull(),
  url: text(),
});
export const annotations = pgTable("annotations", {
  id: uuid().primaryKey().defaultRandom(),
  experienceId: uuid()
    .notNull()
    .references(() => experiences.id),
  body: text().notNull(),
  author: text().notNull(),
  createdAt: time("created_at").notNull().defaultNow(),
});
export const receipts = pgTable(
  "receipts",
  {
    id: uuid().primaryKey().defaultRandom(),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id),
    actorKey: text().notNull(),
    operation: text().notNull(),
    submissionId: text().notNull(),
    payloadHash: text().notNull(),
    result: jsonb().$type<Record<string, unknown>>().notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("receipt_submission").on(
      t.workspaceId,
      t.actorKey,
      t.operation,
      t.submissionId,
    ),
  ],
);
export const snapshots = pgTable("snapshots", {
  id: uuid().primaryKey().defaultRandom(),
  workspaceId: text()
    .notNull()
    .references(() => workspaces.id),
  weekStart: date().notNull(),
  timezone: text().notNull(),
  periodStart: time("period_start").notNull(),
  periodEnd: time("period_end").notNull(),
  manifest: jsonb().$type<Manifest>().notNull(),
  createdAt: time("created_at").notNull().defaultNow(),
  expiresAt: time("expires_at").notNull(),
});
export const reports = pgTable(
  "reports",
  {
    id: uuid().primaryKey().defaultRandom(),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id),
    weekStart: date().notNull(),
    timezone: text().notNull(),
    currentVersionId: uuid().notNull(),
  },
  (t) => [
    uniqueIndex("report_week").on(t.workspaceId, t.weekStart, t.timezone),
  ],
);
export const reportVersions = pgTable(
  "report_versions",
  {
    id: uuid().primaryKey().defaultRandom(),
    reportId: uuid()
      .notNull()
      .references(() => reports.id),
    number: integer().notNull(),
    markdown: text().notNull(),
    citations: jsonb().$type<z.infer<typeof citation>[]>().notNull(),
    manifest: jsonb().$type<Manifest>().notNull(),
    rulesVersion: text().notNull(),
    periodStart: time("period_start").notNull(),
    periodEnd: time("period_end").notNull(),
    actor: text().notNull(),
    connectionId: uuid().references(() => connections.id),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("report_version_number").on(t.reportId, t.number),
    uniqueIndex("report_version_pair").on(t.reportId, t.id),
  ],
);
export const reportInputs = pgTable(
  "report_inputs",
  {
    reportVersionId: uuid()
      .notNull()
      .references(() => reportVersions.id),
    experienceId: uuid().notNull(),
    versionId: uuid().notNull(),
  },
  (t) => [
    uniqueIndex("report_input_unique").on(t.reportVersionId, t.versionId),
    foreignKey({
      columns: [t.experienceId, t.versionId],
      foreignColumns: [experienceVersions.experienceId, experienceVersions.id],
    }),
  ],
);
