import Link from "next/link";
import { z } from "zod";
import { page } from "@/lib/pages";
import { weekRange } from "@/lib/rules";
import { fail } from "@/lib/errors";
import { addDays, monthRange, todayAt } from "@/lib/calendar";
import { ActivityCalendar } from "@/components/activity-calendar";
import { DateRangePicker } from "@/components/date-range-picker";
export const dynamic = "force-dynamic";
export default async function Home({ searchParams }: {
  searchParams: Promise<{ weekStart?: string; month?: string; from?: string; to?: string }>;
}) {
  const query = await searchParams;
  return page(async (p, service) => {
    const settings = await service.settings(p);
    const timezone = settings.space.timezone, today = todayAt(timezone);
    let from = query.from || today.slice(0, 7) + "-01", to = query.to || today;
    if (query.month && !query.from && !query.to) {
      const month = z.string().regex(/^[0-9]{4}-(0[1-9]|1[0-2])$/).parse(query.month);
      if (month < "0001-01" || month > today.slice(0, 7)) fail("INVALID_DATE", "请选择已到来的月份。");
      const range = monthRange(month);
      from = range.from; to = range.to > today ? today : range.to;
    } else if (query.weekStart && !query.from && !query.to) {
      const range = weekRange(query.weekStart, timezone);
      from = query.weekStart; to = addDays(range.endDate, -1);
      if (to > today) to = today;
    }
    const monthStart = to.slice(0, 7) + "-01";
    const [recent, reports, stats, days] = await Promise.all([
      service.browse(p, { from, to }), service.reportList(p),
      service.activity(p, { from, to }),
      service.calendar(p, { from: from > monthStart ? from : monthStart, to }),
    ]);
    return <>
      <div className="heading"><h1>成长总览</h1><DateRangePicker path="/" values={{}} from={from} to={to} today={today}/></div>
      <div className="stats overview-stats">{[[stats.total, "经历"], [stats.activeDays, "活跃日"], [stats.knownMinutes, "已知时长 / 分钟"], [stats.unknown, "时长未知的经历"]].map(([value, label]) => <section className="panel metric" key={label}><strong>{value}</strong><p>{label}</p></section>)}</div>
      <div className="overview-calendar-grid">
        <ActivityCalendar days={days} from={from} to={to} today={today} timezone={timezone}/>
        <section className="panel overview-topics"><h2>主题覆盖</h2>{stats.topics.length ? stats.topics.map(topic => <div className="row spread" key={topic.tag}><Link href={`/experiences?${new URLSearchParams({ from, to, tag: topic.tag })}`}>{topic.tag}</Link><span className="tag">{topic.count} 段经历</span></div>) : <p className="muted">当前范围暂无主题标签。</p>}<p className="insight-note">按关联经历计数，最多显示 20 个主题；不是能力评分。</p></section>
      </div>
      <div className="split section-gap">
        <section className="panel stack"><h2>近期经历</h2>{recent.items.length ? recent.items.slice(0, 6).map(item => <Link key={item.experience.id} href={`/experiences?detail=${item.experience.id}`}>{item.version.data.title}</Link>) : <p>当前范围还没有记录。</p>}<Link href={`/experiences?${new URLSearchParams({ from, to })}`}>查看成长轨迹 →</Link></section>
        <section className="panel stack"><h2>最近周报</h2>{reports.length ? reports.slice(0, 3).map(item => <Link key={item.report.id} href={`/reports/${item.report.id}`}>{item.report.weekStart} · 第 {item.version.number} 版</Link>) : <p>由 Agent 读取完整周期材料、整理并保存后，周报将出现在这里。</p>}<Link href="/reports">查看周报档案 →</Link></section>
      </div>
    </>;
  });
}
