import { describe, expect, it } from "vitest";
import { Temporal } from "@js-temporal/polyfill";
import { addDays, calendarGrid, dateShortcuts, monthRange, shiftMonth, todayAt } from "../src/lib/calendar";
import { activityInput } from "../src/lib/activity";

describe("真实日历与筛选契约", () => {
  it("周一开头的六行月历正确处理闰年和跨年", () => {
    const grid = calendarGrid("2024-02");
    expect(grid).toHaveLength(42);
    expect(grid[0].date).toBe("2024-01-29");
    expect(grid.filter(day => day.inMonth)).toHaveLength(29);
    expect(monthRange("2024-02").to).toBe("2024-02-29");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(calendarGrid("2026-11")[6].date).toBe("2026-11-01");
  });
  it("今天与快捷范围由主人时区决定，近 30 天包含今天", () => {
    const now = Temporal.Instant.from("2026-11-30T16:30:00Z");
    expect(todayAt("Asia/Shanghai", now)).toBe("2026-12-01");
    expect(todayAt("America/New_York", now)).toBe("2026-11-30");
    expect(dateShortcuts("2026-12-01")).toContainEqual({ label: "上月", from: "2026-11-01", to: "2026-11-30" });
    expect(dateShortcuts("2026-12-01")).toContainEqual({ label: "近 30 天", from: "2026-11-02", to: "2026-12-01" });
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
  });
  it("拒绝歧义日期、倒置范围和不受支持的分类", () => {
    expect(activityInput.safeParse({ date: "2026-11-25", from: "2026-11-01" }).success).toBe(false);
    expect(activityInput.safeParse({ from: "2026-11-26", to: "2026-11-25" }).success).toBe(false);
    expect(activityInput.safeParse({ type: "conversation" }).success).toBe(false);
    expect(activityInput.safeParse({ from: "2026-11-01", to: "2026-11-25", type: "learning", tag: "事务" }).success).toBe(true);
  });
});
