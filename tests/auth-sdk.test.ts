import { afterEach, expect, it, vi } from "vitest";
import { getAuth } from "../src/lib/auth";
afterEach(() => vi.unstubAllEnvs());
it("真实安装的 Neon Auth SDK 接受配置并提供 OAuth 和会话方法（不连接真实服务）", () => {
  vi.stubEnv("NEON_AUTH_BASE_URL", "https://auth.example/auth");
  vi.stubEnv(
    "NEON_AUTH_COOKIE_SECRET",
    "synthetic-cookie-secret-more-than-32-characters",
  );
  expect(() => getAuth()).not.toThrow();
  expect(typeof getAuth().getSession).toBe("function");
  expect(typeof getAuth().middleware).toBe("function");
  expect(typeof getAuth().oauth2.consent).toBe("function");
});
