import { beforeAll, afterAll, it, expect } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createServer, type IncomingMessage } from "node:http";
import { once } from "node:events";
import { generateKeyPair, exportJWK, createLocalJWKSet, SignJWT } from "jose";
import { testDatabase, migrateTest, seed, data, week } from "./database";
import { verifyAgentToken } from "../src/lib/identity";
import { handleMcp } from "../src/lib/mcp";
const { db, pool } = testDatabase();
beforeAll(() => migrateTest(db));
afterAll(() => pool.end());
it("官方 MCP HTTP Client → JWT 测试签发方 → 三工具 → PostgreSQL → 同业务网页读模型", async () => {
  const ctx = await seed(db),
    { privateKey, publicKey } = await generateKeyPair("EdDSA");
  const key = createLocalJWKSet({ keys: [await exportJWK(publicKey)] });
  const server = createServer(async (req: IncomingMessage, res) => {
    try {
      const token = req.headers.authorization?.slice(7) ?? "";
      await verifyAgentToken(token, {
        issuer: "https://auth.example/auth",
        audience: "http://localhost/mcp",
        ownerId: "owner",
        key,
      });
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks).toString();
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers))
        if (typeof v === "string") headers.set(k, v);
      const request = new Request("http://localhost/mcp", {
        method: req.method,
        headers,
        body: body || undefined,
      });
      const response = await handleMcp(
        request,
        ctx.service,
        ctx.agent,
        body ? JSON.parse(body) : undefined,
      );
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch {
      res.writeHead(401);
      res.end();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("missing test listener");
  const token = await new SignJWT({ client_id: "codex", scope: "openid" })
    .setProtectedHeader({ alg: "EdDSA" })
    .setIssuer("https://auth.example/auth")
    .setAudience("http://localhost/mcp")
    .setSubject("owner")
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(privateKey);
  const client = new Client({ name: "trajectory-integration", version: "1" });
  try {
    await client.connect(
      new StreamableHTTPClientTransport(
        new URL(`http://127.0.0.1:${address.port}/mcp`),
        { requestInit: { headers: { Authorization: `Bearer ${token}` } } },
      ),
    );
    expect((await client.listTools()).tools.map((t) => t.name)).toEqual([
      "record_experience",
      "list_experiences",
      "save_weekly_report",
    ]);
    const saved = await client.callTool({
      name: "record_experience",
      arguments: { submissionId: "protocol-1", data },
    });
    expect(saved.isError).not.toBe(true);
    const materials = await client.callTool({
      name: "list_experiences",
      arguments: week,
    });
    const result = JSON.parse(
      (materials.content as { text: string }[])[0].text,
    );
    expect(result.total).toBe(1);
    const report = await client.callTool({
      name: "save_weekly_report",
      arguments: {
        submissionId: "protocol-report",
        snapshotId: result.snapshotId,
        inputVersionIds: result.items.map(
          (i: { versionId: string }) => i.versionId,
        ),
        markdown: "# 实际协议测试周报",
        citations: [
          { versionId: result.items[0].versionId, label: "事务证据" },
        ],
        rulesVersion: "test-v1",
      },
    });
    expect(report.isError).not.toBe(true);
    expect((await ctx.service.browse(ctx.web)).items).toHaveLength(1);
    expect(
      (await ctx.service.reportList(ctx.web))[0].version.markdown,
    ).toContain("实际协议测试");
    await ctx.service.revoke(ctx.web, ctx.agent.connectionId);
    const denied = await client.callTool({
      name: "record_experience",
      arguments: { submissionId: "after-revoke", data },
    });
    expect(denied.isError).toBe(true);
  } finally {
    await client.close();
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
