import { NextResponse } from "next/server";
import { getAuth } from "./lib/auth";
// 官方 middleware 负责 OAuth verifier 交换；业务入口仍各自校验主人。
// 缺身份配置时交由页面/API 返回明确配置错误，不能在此建立匿名业务身份。
const configured = [
  "NEON_AUTH_BASE_URL",
  "NEON_AUTH_COOKIE_SECRET",
  "APP_URL",
].every((key) => !!process.env[key]?.trim());
export default configured
  ? getAuth().middleware({
      loginUrl: "/auth/sign-in",
      publicRoutes: [
        "/api/data",
        "/mcp",
        "/.well-known/oauth-protected-resource",
      ],
    })
  : () => NextResponse.next();
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|logo.png|MAGIC_UI_LICENSE).*)",
  ],
};
