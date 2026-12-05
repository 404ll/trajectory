// 仅测试副本的身份适配器。不会被正式应用导入；禁止在正式代码添加测试登录开关。
import {
  cp,
  mkdtemp,
  readFile,
  writeFile,
  symlink,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { testDatabase, migrateTest, seed, data, week } from "./database";
const { db, pool } = testDatabase();
await migrateTest(db);
const ctx = await seed(db);
const first = await ctx.service.record(ctx.agent, {
  submissionId: "ui-first",
  data: { ...data, tags: ["数据库事务"] },
});
await ctx.service.record(ctx.agent, {
  submissionId: "ui-question",
  data: { ...data, title: "再次验证事务边界", occurredAt: "2026-11-24T10:00:00+08:00", stage: "questioning", tags: ["数据库事务"] },
});
await ctx.service.record(ctx.agent, {
  submissionId: "ui-work",
  data: { ...data, title: "补齐发布验证", occurredAt: "2026-11-26T10:00:00+08:00", type: "work", tags: ["工程质量"], durationMinutes: 10 },
});
await ctx.service.createProject(ctx.web, {
  name: "测试项目",
  submissionId: "ui-project",
});
const snapshot = await ctx.service.listMaterials(ctx.agent, week);
await ctx.service.saveReport(ctx.agent, {
  submissionId: "ui-report",
  snapshotId: snapshot.snapshotId,
  inputVersionIds: snapshot.items.map((i) => i.versionId),
  markdown:
    "# 本周回看\n\n验证经历与证据保存。\n\n<script>alert(1)</script>\n\n[不安全](javascript:alert%281%29)\n\n[公开资料](https://example.com)",
  citations: [
    {
      versionId: String(first.versionId),
      evidenceId: snapshot.items.find(item => item.versionId === first.versionId)!.evidence[0].id,
      label: "事务验证证据",
    },
  ],
  rulesVersion: "trajectory-v1",
});
await pool.end();
const dir = await mkdtemp(join(tmpdir(), "trajectory-ui-test-"));
for (const name of ["src", "public"])
  await cp(name, join(dir, name), { recursive: true });
await rm(join(dir, "src/proxy.ts"), { force: true }); // 仅身份测试副本不执行真实 OAuth middleware
for (const name of [
  "package.json",
  "tsconfig.json",
  "next.config.ts",
  "next-env.d.ts",
])
  await cp(name, join(dir, name));
await symlink(join(process.cwd(), "node_modules"), join(dir, "node_modules"));
// 用真实 PostgreSQL 和实际页面运行，仅在临时测试副本替换认证模块。
await writeFile(
  join(dir, "src/lib/auth.ts"),
  `import { cookies } from 'next/headers';\nimport { fail } from './errors';\nimport { getDb } from './db';\nimport { ownerPrincipal } from './identity';\nexport function getAuth(): never { throw new Error('UI fixture has no real OAuth'); }\nexport async function webPrincipal() { if(process.env.TRAJECTORY_UI_FIXTURE !== 'isolated' || process.env.VERCEL) throw new Error('test only'); const identity=(await cookies()).get('fixture-identity')?.value; if(!identity)fail('UNAUTHORIZED','测试：未登录',401); return ownerPrincipal(getDb(),identity); }\n`,
);
await writeFile(
  join(dir, "src/app/api/auth/[...path]/route.ts"),
  "export function GET(){return new Response(null,{status:403});} export const POST=GET;",
);
await writeFile(
  join(dir, ".env.local"),
  `DATABASE_URL=${process.env.TEST_DATABASE_URL}\nNEON_AUTH_BASE_URL=https://auth.example/auth\nNEON_AUTH_COOKIE_SECRET=synthetic-test-cookie-secret-32-characters\nOWNER_USER_ID=owner\nAPP_URL=http://127.0.0.1:3042\nTRAJECTORY_UI_FIXTURE=isolated\n`,
);
await writeFile("/private/tmp/trajectory-ui-fixture-path", dir);
console.log(`临时测试副本已就绪：${dir}`);
