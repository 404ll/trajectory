import { createNeonAuth } from "@neon/auth/next/server";
import { env, issuer } from "./config";
import { getDb } from "./db";
import { fail } from "./errors";
import { ownerPrincipal } from "./identity";

let instance: ReturnType<typeof createNeonAuth> | undefined;

/** 按需创建并复用 Neon Auth SDK 实例，负责网页登录会话的读取与验证。 */
export function getAuth() {
  return (instance ??= createNeonAuth({
    baseUrl: issuer(),
    cookies: { secret: env("NEON_AUTH_COOKIE_SECRET"), sessionDataTtl: 60 },
    logLevel: "silent",
  }));
}

/** 校验网页会话、固定主人和 Google 账号绑定，返回业务服务使用的身份。 */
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
