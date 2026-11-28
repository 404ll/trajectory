import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase } from "../src/lib/db";
loadEnvConfig(process.cwd());
const migrationUrl = process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL;
if (!migrationUrl)
  throw new Error("缺少 DIRECT_DATABASE_URL / DATABASE_URL；不会创建数据库或自动降级。");
const { db, pool } = createDatabase(migrationUrl);
try {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("迁移完成");
} finally {
  await pool.end();
}
