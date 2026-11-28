import { createNeonAuth } from "@neon/auth/next/server";
import { env, issuer } from "./config";
import { getDb } from "./db";
import { fail } from "./errors";
import { ownerPrincipal } from "./identity";
let instance: ReturnType<typeof createNeonAuth> | undefined;
export function getAuth() {
  return (instance ??= createNeonAuth({
    baseUrl: issuer(),
    cookies: { secret: env("NEON_AUTH_COOKIE_SECRET"), sessionDataTtl: 60 },
    logLevel: "silent",
  }));
}
export async function webPrincipal() {
  const { data: session, error } = await getAuth().getSession();
  if (error) fail("AUTH_UNAVAILABLE", "登录服务暂时不可用。", 503);
  if (!session?.user || new Date(session.session.expiresAt) <= new Date())
    fail("UNAUTHORIZED", "请先使用 Google 登录。", 401);
  const principal = await ownerPrincipal(getDb(), session.user.id);
  const { data: accounts, error: accountError } =
    await getAuth().listAccounts();
  if (accountError) fail("AUTH_UNAVAILABLE", "无法验证 Google 身份。", 503);
  if (!accounts?.some((a) => a.providerId === "google"))
    fail("GOOGLE_REQUIRED", "实例主人必须绑定 Google 身份。", 403);
  return principal;
}
