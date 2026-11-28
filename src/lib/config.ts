import { fail } from "./errors";
export const requiredConfig = [
  "DATABASE_URL",
  "NEON_AUTH_BASE_URL",
  "NEON_AUTH_COOKIE_SECRET",
  "OWNER_USER_ID",
  "APP_URL",
] as const;
export function missingConfig() {
  return requiredConfig.filter((key) => !process.env[key]?.trim());
}
export function env(key: string) {
  const value = process.env[key]?.trim();
  if (!value) fail("CONFIG_REQUIRED", `缺少配置：${key}`, 503);
  return value;
}
export function appUrl() {
  const url = new URL(env("APP_URL"));
  if (
    url.protocol !== "https:" &&
    !(
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    )
  )
    fail("CONFIG_INVALID", "APP_URL 必须使用 HTTPS（本机开发除外）。", 503);
  if (
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  )
    fail("CONFIG_INVALID", "APP_URL 必须是应用源地址。", 503);
  return url.origin;
}
export function issuer() {
  const url = new URL(env("NEON_AUTH_BASE_URL"));
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    fail("CONFIG_INVALID", "Neon Auth 地址必须是有效 HTTPS 地址。", 503);
  return url.href.replace(/\/$/, "");
}
export function resource() {
  return `${appUrl()}/mcp`;
}
