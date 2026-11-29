import { test, expect } from "@playwright/test";
const base = "http://127.0.0.1:3042";
test("隔离身份适配器 + 实际页面 + PostgreSQL：刷新、补充、更正、引用、导出、停用", async ({
  page,
  context,
}) => {
  await context.addCookies([
    { name: "fixture-identity", value: "owner", url: base },
  ]);
  await page.goto(base);
  await expect(page.getByText("每日记录", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "2026-11-25", exact: true }).click();
  await expect(page.getByLabel("日期", { exact: true })).toHaveValue(
    "2026-11-25",
  );
  await page.goto(base + "/experiences");
  await expect(
    page.getByRole("link", { name: "验证数据库事务", exact: true }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("link", { name: "验证数据库事务", exact: true }).click();
  await expect(page.getByRole("heading", { name: "来源证据" })).toBeVisible();
  await page
    .getByLabel("用户补充", { exact: true })
    .fill("浏览器验收补充：确认刷新后仍然可读。");
  await page.getByRole("button", { name: "保存补充" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "已保存" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("浏览器验收补充：确认刷新后仍然可读。", { exact: true }),
  ).toBeVisible();
  const stalePage = await context.newPage();
  await stalePage.goto(page.url());
  await stalePage.getByText("更正当前经历", { exact: true }).click();
  await page.getByText("更正当前经历", { exact: true }).click();
  await page.getByLabel("标题", { exact: true }).fill("浏览器更正后的经历");
  await page.getByRole("button", { name: "保存为新版本" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "已保存" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page
      .getByRole("complementary", { name: "经历详情" })
      .getByRole("heading", { name: "浏览器更正后的经历" }),
  ).toBeVisible();
  await stalePage.getByLabel("标题", { exact: true }).fill("旧版本覆盖尝试");
  await stalePage.getByRole("button", { name: "保存为新版本" }).click();
  await expect(
    stalePage.getByText("VERSION_CONFLICT", { exact: false }),
  ).toBeVisible();
  await stalePage.close();
  await page.getByRole("link", { name: "v1", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "验证数据库事务", exact: true }),
  ).toBeVisible();
  await page.goto(base + "/reports");
  await page.getByRole("link", { name: "阅读周报" }).click();
  await expect(
    page.getByText("输入材料已变化。", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "本周回看", exact: true }),
  ).toBeVisible();
  expect(await page.locator('a[href^="javascript:"]').count()).toBe(0);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "导出 Markdown" }).click();
  expect((await download).suggestedFilename()).toBe(
    "trajectory-2026-11-23-v1.md",
  );
  await page.getByRole("link", { name: "事务验证证据" }).click();
  await expect(
    page.getByRole("heading", { name: "验证数据库事务", exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(/#evidence-/);
  await expect(page.locator(".evidence[data-cited=true]")).toBeVisible();
  await page.goto(base + "/settings");
  await page.getByLabel("接入名称", { exact: true }).fill("浏览器连接验收");
  await page
    .getByLabel("OAuth client_id", { exact: true })
    .fill("browser-acceptance-client");
  await page.getByRole("button", { name: "启用逻辑接入" }).click();
  const browserConnection = page.locator("article").filter({
    has: page.getByRole("heading", { name: "浏览器连接验收", exact: true }),
  });
  await expect(browserConnection).toBeVisible();
  await page.reload();
  await expect(browserConnection).toBeVisible();
  await browserConnection.getByRole("button", { name: "停用连接" }).click();
  await expect(
    browserConnection.getByText("已停用", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "停用连接" }).click();
  await expect(page.getByText("已停用", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "收起侧栏" }).focus();
  await page.keyboard.press("Enter");
  await page.reload();
  await expect(page.getByRole("button", { name: "展开侧栏" })).toBeVisible();
  await page.getByRole("button", { name: "切换主题" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(base + "/experiences");
  expect(
    await page
      .locator("main")
      .evaluate((e) => getComputedStyle(e).animationName),
  ).toBe("none");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.keyboard.press("Tab");
  await page.screenshot({
    path: "/private/tmp/trajectory-ui-verified.png",
    fullPage: true,
  });
  await context.clearCookies();
  await page.goto(base + "/experiences");
  await expect(
    page.getByRole("heading", { name: "登录你的轨迹" }),
  ).toBeVisible();
  await context.addCookies([
    { name: "fixture-identity", value: "other", url: base },
  ]);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "没有访问权限" }),
  ).toBeVisible();
  const denied = await page.request.get(
    base + "/reports/00000000-0000-4000-8000-000000000001/export",
  );
  expect(denied.status()).toBe(403);
});
