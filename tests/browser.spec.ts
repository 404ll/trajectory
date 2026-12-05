import { test, expect } from "@playwright/test";
const base = "http://127.0.0.1:3042";
test("主题切换保留原型的 480ms 圆形扩散，减少动态效果时直接切换", async ({ page }) => {
  await page.goto(base);
  await expect(page.locator(".theme-toggle")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  for (const theme of ["dark", "light"]) {
    await page.getByRole("button", { name: "切换主题" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const animation = await page.evaluate(async () => {
      for (let frame = 0; frame < 30; frame++) {
        await new Promise(requestAnimationFrame);
        const transition = document.getAnimations().find(item =>
          (item.effect as KeyframeEffect).getKeyframes().some(keyframe => String(keyframe.clipPath).startsWith("circle(")),
        );
        if (transition) return {
          duration: transition.effect!.getTiming().duration,
          from: (transition.effect as KeyframeEffect).getKeyframes()[0].clipPath,
          oldAnimation: getComputedStyle(document.documentElement, "::view-transition-old(root)").animationName,
          newAnimation: getComputedStyle(document.documentElement, "::view-transition-new(root)").animationName,
          blend: getComputedStyle(document.documentElement, "::view-transition-new(root)").mixBlendMode,
        };
      }
      throw new Error("没有出现圆形扩散动画");
    });
    expect(animation).toMatchObject({ duration: 480, oldAnimation: "none", newAnimation: "none", blend: "normal" });
    expect(animation.from).toMatch(/^circle\(0% at /);
    await expect(page.locator("html")).not.toHaveAttribute("data-magicui-theme-vt", "active");
    await page.waitForFunction(() => !document.getAnimations().some(item =>
      (item.effect as KeyframeEffect).getKeyframes().some(keyframe => String(keyframe.clipPath).startsWith("circle(")),
    ));
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "切换主题" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).not.toHaveAttribute("data-magicui-theme-vt", "active");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
test("正式日历与紧凑轨迹：真实筛选、洞察、空态、年月与旧入口", async ({ page, context }) => {
  await context.addCookies([{ name: "fixture-identity", value: "owner", url: base }]);
  await page.goto(base + "/?from=2026-11-01&to=2026-11-28");
  await expect(page.getByRole("heading", { name: "成长日历" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "主导航" }).getByRole("link")).toHaveCount(5);
  const day = page.getByRole("link", { name: "2026-11-25，1 条记录", exact: true });
  await day.hover();
  await expect(page.getByRole("tooltip")).toContainText("验证数据库事务");
  await day.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("link", { name: "2026-11-24，1 条记录", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await page.screenshot({ path: "/private/tmp/trajectory-formal-calendar.png", fullPage: true });
  await day.click();
  await expect(page).toHaveURL(/date=2026-11-25/);
  await expect(page.locator(".experience-entry")).toHaveCount(1);
  await expect(page.locator(".insight-heading small")).toHaveText("1 条依据");
  await expect(page.locator(".recurrence-group")).toHaveCount(0);
  await page.goto(base + "/experiences");
  await expect(page.locator(".experience-entry")).toHaveCount(3);
  expect(await page.locator(".experience-entry").first().evaluate(element => element.getBoundingClientRect().height)).toBeLessThan(115);
  await expect(page.locator(".recurrence-group")).toHaveCount(1);
  await expect(page.locator(".question-evidence")).toHaveText("再次验证事务边界");
  await page.locator(".focus-bars a").filter({ hasText: "数据库事务" }).click();
  await expect(page.locator(".experience-entry")).toHaveCount(2);
  await expect(page.locator(".insight-heading small")).toHaveText("2 条依据");
  await page.getByRole("navigation", { name: "经历分类" }).getByRole("link", { name: /工作/ }).click();
  await expect(page.getByRole("heading", { name: "暂无经历" })).toBeVisible();
  await expect(page.locator(".insight-heading small")).toHaveText("0 条依据");
  await expect(page.locator(".question-evidence")).toHaveCount(0);
  await page.getByRole("link", { name: "清除筛选", exact: true }).click();
  await page.getByLabel("搜索", { exact: true }).fill("不存在的关键词");
  await page.getByRole("button", { name: "筛选", exact: true }).click();
  await expect(page.locator(".experience-entry")).toHaveCount(0);
  await page.getByRole("link", { name: "清除筛选", exact: true }).click();
  await page.getByRole("button", { name: "洞察", exact: true }).click();
  await expect(page.getByRole("complementary", { name: "当前筛选的成长洞察" })).toHaveCount(0);
  await page.getByRole("button", { name: "洞察", exact: true }).click();
  await expect(page.getByRole("complementary", { name: "当前筛选的成长洞察" })).toBeVisible();
  await page.goto(base + "/insights?type=learning");
  await expect(page).toHaveURL(/\/experiences\?type=learning/);
  await expect(page.locator(".experience-entry")).toHaveCount(2);
  await page.goto(base + "/?month=2024-02");
  await expect(page.locator(".calendar-month-grid a")).toHaveCount(29);
  await expect(page.getByRole("link", { name: "2024-02-29，0 条记录", exact: true })).toBeVisible();
  await page.goto(base + "/?month=2026-01");
  await page.getByRole("link", { name: "上个月", exact: true }).click();
  await expect(page.locator(".month-picker summary")).toContainText("2025 年 12 月");
  await page.getByRole("link", { name: "下个月", exact: true }).click();
  await expect(page.locator(".month-picker summary")).toContainText("2026 年 1 月");
  await page.goto(base + "/experiences");
  await page.getByRole("button", { name: "切换主题" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).not.toHaveAttribute("data-magicui-theme-vt", "active");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1000, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "/private/tmp/trajectory-formal-journey.png", fullPage: true });
});
test("隔离身份适配器 + 实际页面 + PostgreSQL：刷新、补充、更正、引用、导出、停用", async ({
  page,
  context,
}) => {
  await context.addCookies([
    { name: "fixture-identity", value: "owner", url: base },
  ]);
  await page.goto(base + "/?from=2026-11-01&to=2026-11-28");
  await expect(page.getByRole("heading", { name: "成长日历" })).toBeVisible();
  await page.getByRole("link", { name: "2026-11-25，1 条记录", exact: true }).click();
  await expect(page).toHaveURL(/date=2026-11-25/);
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
