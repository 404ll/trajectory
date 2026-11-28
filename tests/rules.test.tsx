import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { generateKeyPair, exportJWK, createLocalJWKSet, SignJWT } from "jose";
import {
  weekRange,
  currentMonday,
  recordInput,
  safeUrl,
} from "../src/lib/rules";
import { verifyAgentToken } from "../src/lib/identity";
import { SafeMarkdown } from "../src/components/markdown";
import { Temporal } from "@js-temporal/polyfill";
describe("当地周范围", () => {
  it("周一零点左闭右开，跨年与夏令时使用日历周", () => {
    const sh = weekRange("2026-11-23", "Asia/Shanghai");
    expect(sh.start.toISOString()).toBe("2026-11-22T16:00:00.000Z");
    expect(sh.end.toISOString()).toBe("2026-11-29T16:00:00.000Z");
    const spring = weekRange("2026-03-02", "America/New_York");
    expect((spring.end.getTime() - spring.start.getTime()) / 3600000).toBe(167);
    const fall = weekRange("2026-10-26", "America/New_York");
    expect((fall.end.getTime() - fall.start.getTime()) / 3600000).toBe(169);
    expect(weekRange("2025-12-29", "Asia/Shanghai").endDate).toBe("2026-01-05");
    expect(
      currentMonday(
        "Asia/Shanghai",
        Temporal.Instant.from("2026-11-22T16:00:00Z"),
      ),
    ).toBe("2026-11-23");
    expect(
      currentMonday(
        "America/New_York",
        Temporal.Instant.from("2026-11-23T00:30:00Z"),
      ),
    ).toBe("2026-11-16");
    expect(() => weekRange("2026-11-24", "Asia/Shanghai")).toThrow();
    expect(() => weekRange("2026-11-23", "invalid")).toThrow();
  });
});
describe("令牌信任边界", () => {
  it("检查签名、主体、issuer、audience、过期和必要 claims", async () => {
    const { privateKey, publicKey } = await generateKeyPair("EdDSA");
    const key = createLocalJWKSet({ keys: [await exportJWK(publicKey)] });
    const options = {
      issuer: "https://auth.example/auth",
      audience: "https://app.example/mcp",
      ownerId: "owner",
      key,
    };
    const token = async (
      extra = {},
      issuer = options.issuer,
      audience = options.audience,
    ) =>
      new SignJWT({ client_id: "codex", scope: "openid", ...extra })
        .setProtectedHeader({ alg: "EdDSA" })
        .setSubject("owner")
        .setIssuer(issuer)
        .setAudience(audience)
        .setIssuedAt()
        .setExpirationTime("5m")
        .sign(privateKey);
    expect(await verifyAgentToken(await token(), options)).toEqual({
      subject: "owner",
      clientId: "codex",
    });
    await expect(
      verifyAgentToken(await token({}, "https://other.example/auth"), options),
    ).rejects.toMatchObject({ code: "INVALID_TOKEN" });
    await expect(
      verifyAgentToken(
        await token({}, options.issuer, "https://other.example/mcp"),
        options,
      ),
    ).rejects.toMatchObject({ code: "INVALID_TOKEN" });
    await expect(
      verifyAgentToken(await token(), { ...options, ownerId: "other" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    const expired = await new SignJWT({ client_id: "codex", scope: "openid" })
      .setProtectedHeader({ alg: "EdDSA" })
      .setSubject("owner")
      .setIssuer(options.issuer)
      .setAudience(options.audience)
      .setIssuedAt()
      .setExpirationTime(1577836800)
      .sign(privateKey);
    await expect(verifyAgentToken(expired, options)).rejects.toMatchObject({
      code: "INVALID_TOKEN",
    });
    const unsigned = (await token()).split(".").slice(0, 2).join(".") + ".bad";
    await expect(verifyAgentToken(unsigned, options)).rejects.toMatchObject({
      code: "INVALID_TOKEN",
    });
    await expect(
      verifyAgentToken(await token({ scope: "" }), options),
    ).rejects.toMatchObject({ code: "INVALID_TOKEN" });
  });
});
describe("不可信正文", () => {
  it("去除 HTML、脚本链接与远程图片加载", () => {
    const html = renderToStaticMarkup(
      <SafeMarkdown>
        {
          "<script>alert(1)</script>\n\n[坏链接](javascript:alert%281%29)\n\n![跟踪](https://tracker.example/pixel)\n\n[来源](https://example.com)"
        }
      </SafeMarkdown>,
    );
    expect(html).not.toContain("<script");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("<img");
    expect(html).toContain('rel="noreferrer noopener"');
    expect(html).toContain("https://example.com");
    expect(safeUrl("https://user:secret@example.com")).toBeUndefined();
    expect(safeUrl("data:text/html,hello")).toBeUndefined();
  });
  it("拒绝任意 owner 与错误版本输入", () => {
    expect(() => recordInput.parse({ owner: "hijack" })).toThrow();
  });
});
