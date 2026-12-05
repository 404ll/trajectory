import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";
import { env } from "./config";

/** 创建 PostgreSQL 连接池及 Drizzle 实例；调用方可通过 pool 关闭连接池。 */
export function createDatabase(url: string) {
  const pool = new Pool({
    connectionString: url,
    max: 5,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000,
  });
  return { db: drizzle(pool, { schema }), pool };
}

export type Database = ReturnType<typeof createDatabase>["db"];
let database: ReturnType<typeof createDatabase> | undefined;

/** 按需初始化并在当前进程内复用数据库连接池，供网页和 MCP 共用。 */
export function getDb() {
  return (database ??= createDatabase(env("DATABASE_URL"))).db;
}
