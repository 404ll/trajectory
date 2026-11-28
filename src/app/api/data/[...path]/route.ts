import { webPrincipal } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { TrajectoryService } from "@/lib/service";
import { api, checkOrigin, jsonBody } from "@/lib/http";
import { fail } from "@/lib/errors";
import { issuer } from "@/lib/config";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };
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
      case "connections":
        return service.provisionConnection(p, { ...body, issuer: issuer() });
      case "revoke":
        return service.revoke(p, body.connectionId);
      default:
        fail("NOT_FOUND", "接口不存在。", 404);
    }
  });
}
