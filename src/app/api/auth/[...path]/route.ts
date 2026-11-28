import { NextRequest } from "next/server";
import { getAuth } from "@/lib/auth";
import { api, checkOrigin, jsonBody } from "@/lib/http";
import { fail } from "@/lib/errors";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };
async function handler(request: NextRequest, context: Context) {
  const path = (await context.params).path.join("/");
  // 不公开注册、密码、管理或任意身份提供方接口。
  const allowed = new Set([
    "sign-in/social",
    "callback/google",
    "get-session",
    "sign-out",
    "list-accounts",
    "oauth2/continue",
    "oauth2/public-client",
    "oauth2/consent",
  ]);
  if (!allowed.has(path))
    return Response.json(
      {
        error: {
          code: "FORBIDDEN",
          message: "仅支持 Google 登录和 Agent 授权。",
        },
      },
      { status: 403 },
    );
  try {
    if (request.method === "POST") {
      checkOrigin(request);
      if (path === "sign-in/social") {
        const body = await jsonBody(request.clone());
        if (
          body.provider !== "google" ||
          (body.scopes && JSON.stringify(body.scopes) !== "[]")
        )
          fail("FORBIDDEN", "仅允许基础 Google 登录。", 403);
      }
    }
    const handlers = getAuth().handler();
    return await handlers[request.method as keyof typeof handlers](
      request,
      context,
    );
  } catch (error) {
    return api(async () => {
      throw error;
    });
  }
}
export const GET = handler;
export const POST = handler;
