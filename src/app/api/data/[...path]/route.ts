import { webPrincipal } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { TrajectoryService } from "@/lib/service";
import { api, checkOrigin, jsonBody } from "@/lib/http";
import { fail } from "@/lib/errors";
import { issuer } from "@/lib/config";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };

/** 网页写入入口：验证同源请求和主人会话，按路径调用与 MCP 共用的业务服务。 */
export async function POST(request: Request, context: Context) {
  return api(async () => {
    checkOrigin(request);
    const p = await webPrincipal();
    const body = await jsonBody(request);
    const service = new TrajectoryService(getDb());
    switch ((await context.params).path.join("/")) {
      case "annotations":
        return service.annotate(p, body);
      case "experiences":
        return service.record(p, body);
      case "timezone":
        return service.setTimezone(p, body);
      case "projects":
        return service.createProject(p, body);
      case "connections": {
        // 通用表单的重试标识不属于连接的权限配置。
        const { submissionId: _submissionId, ...connection } = body;
        return service.provisionConnection(p, {
          ...connection,
          issuer: issuer(),
        });
      }
      case "revoke":
        return service.revoke(p, body.connectionId);
      default:
        fail("NOT_FOUND", "接口不存在。", 404);
    }
  });
}
