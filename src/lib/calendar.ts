import { Temporal } from "@js-temporal/polyfill";

export function todayAt(timezone: string, now = Temporal.Now.instant()) {
  return now.toZonedDateTimeISO(timezone).toPlainDate().toString();
}
export function addDays(date: string, days: number) {
  return Temporal.PlainDate.from(date).add({ days }).toString();
}
export function monthRange(month: string) {
  const first = Temporal.PlainYearMonth.from(month).toPlainDate({ day: 1 });
  return {
    from: first.toString(),
    to: first.with({ day: first.daysInMonth }).toString(),
  };
}
export function shiftMonth(month: string, amount: number) {
  return Temporal.PlainYearMonth.from(month).add({ months: amount }).toString();
}
export function calendarGrid(month: string) {
  const first = Temporal.PlainDate.from(monthRange(month).from);
  const start = first.subtract({ days: first.dayOfWeek - 1 });
  return Array.from({ length: 42 }, (_, index) => {
    const date = start.add({ days: index });
    return { date: date.toString(), day: date.day, inMonth: date.toString().startsWith(month) };
  });
}
export function dateShortcuts(today: string) {
  const date = Temporal.PlainDate.from(today);
  return [
    { label: "本周", from: date.subtract({ days: date.dayOfWeek - 1 }).toString(), to: today },
    { label: "本月", from: today.slice(0, 7) + "-01", to: today },
    { label: "上月", ...monthRange(shiftMonth(today.slice(0, 7), -1)) },
    { label: "近 30 天", from: addDays(today, -29), to: today },
  ];
}
export function activityHref(path: string, values: Record<string, string | undefined>, extra: Record<string, string | undefined> = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...values, ...extra })) {
    if (value) query.set(key, value);
  }
  return query.size ? `${path}?${query}` : path;
}
