import { agentPrincipal } from "@/lib/identity";
import { getDb } from "@/lib/db";
import { TrajectoryService } from "@/lib/service";
import { handleMcp } from "@/lib/mcp";
import { jsonBody } from "@/lib/http";
import { publicError, fail } from "@/lib/errors";
import { appUrl } from "@/lib/config";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Agent 的 HTTP 入口：验证来源和 Bearer 身份，再交给 MCP SDK 分发工具调用。 */
export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== appUrl())
      fail("ORIGIN_DENIED", "请求来源无效。", 403);
    const p = await agentPrincipal(
      getDb(),
      request.headers.get("authorization"),
    );
    return await handleMcp(
      request,
      new TrajectoryService(getDb()),
      p,
      await jsonBody(request),
    );
  } catch (error) {
    const e = publicError(error);
    let challenge: Record<string, string> = {};
    if (e.status === 401) {
      try {
        challenge = {
          "WWW-Authenticate": `Bearer resource_metadata="${appUrl()}/.well-known/oauth-protected-resource/mcp", scope="openid"`,
        };
      } catch {
        /* 配置缺失时保持关闭 */
      }
    }
    return Response.json(
      { error: { code: e.code, message: e.message } },
      {
        status: e.status,
        headers: { "Cache-Control": "no-store", ...challenge },
      },
    );
  }
}

/** 当前 MCP 接入仅处理 POST，显式拒绝 GET 和复用此处理器的 DELETE 请求。 */
export function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}

export const DELETE = GET;
