import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase } from "../src/lib/db";
import { TrajectoryService, type Principal } from "../src/lib/service";
import * as s from "../src/lib/schema";
export function testDatabase() {
  const value = process.env.TEST_DATABASE_URL;
  if (!value)
    throw new Error(
      "缺少 TEST_DATABASE_URL；真实 PostgreSQL 测试不能用 mock 代替。",
    );
  const url = new URL(value);
  if (
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    url.pathname !== "/trajectory_test"
  )
    throw new Error("测试仅允许本机隔离 trajectory_test 库。");
  return createDatabase(value);
}
export async function migrateTest(db: ReturnType<typeof testDatabase>["db"]) {
  await migrate(db, { migrationsFolder: "./drizzle" });
}
export async function seed(db: ReturnType<typeof testDatabase>["db"]) {
  await db.execute(
    "TRUNCATE workspaces, connections, projects, experiences, experience_versions, evidence, annotations, receipts, snapshots, reports, report_versions, report_inputs CASCADE",
  );
  await db.insert(s.workspaces).values([
    { id: "personal", ownerId: "owner" },
    { id: "other", ownerId: "other" },
  ]);
  const service = new TrajectoryService(db);
  const web: Principal = { workspaceId: "personal", subject: "owner" };
  const connection = await service.provisionConnection(web, {
    issuer: "https://auth.example/auth",
    clientId: "codex",
    name: "测试客户端",
    permissions: ["experience:read", "experience:write", "report:write"],
  });
  return {
    service,
    web,
    agent: { ...web, connectionId: connection.connectionId },
    outsider: { workspaceId: "personal", subject: "other" },
  };
}
export const data = {
  title: "验证数据库事务",
  summary: "用失败注入确认事务会整体回滚。",
  type: "learning",
  occurredAt: "2026-11-25T10:00:00+08:00",
  stage: "application",
  participation: {
    user: "提出失败场景并检查结果",
    agent: "编写验证与解释事务行为",
  },
  source: { client: "test-client", eventId: "example-001" },
  evidence: [
    {
      excerpt: "写入证据失败时，经历和回执也应回滚。",
      url: "https://example.com/evidence",
    },
  ],
} as const;
export const week = { weekStart: "2026-11-23", timezone: "Asia/Shanghai" };
