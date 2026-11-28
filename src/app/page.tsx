import Link from "next/link";
import { page } from "@/lib/pages";
import { currentMonday } from "@/lib/rules";
export const dynamic = "force-dynamic";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ weekStart?: string }>;
}) {
  const query = await searchParams;
  return page(async (p, service) => {
    const settings = await service.settings(p);
    const weekStart = query.weekStart || currentMonday(settings.space.timezone);
    const [recent, reports, stats] = await Promise.all([
      service.browse(p),
      service.reportList(p),
      service.statistics(p, weekStart),
    ]);
    return (
      <>
        <div className="heading">
          <div>
            <p className="eyebrow">YOUR TRAJECTORY</p>
            <h1>每一段经历，都有来处</h1>
            <p>从工作与学习中，回看自己的变化。</p>
          </div>
          <Link className="button secondary" href="/settings">
            Agent 接入
          </Link>
        </div>
        <form className="filters">
          <label>
            周一日期
            <input
              type="date"
              name="weekStart"
              defaultValue={weekStart}
              required
            />
          </label>
          <button className="button secondary">查看本周</button>
          <span className="muted">
            {stats.timezone} · {weekStart} 至 {stats.endDate}（不含）
          </span>
        </form>
        <div className="stats">
          {[
            [stats.total, "经历"],
            [stats.activeDays, "活跃日"],
            [stats.knownMinutes, "已知时长 / 分钟"],
            [stats.unknown, "时长未知的经历"],
          ].map(([value, label]) => (
            <section className="panel metric" key={label}>
              <strong>{value}</strong>
              <p>{label}</p>
            </section>
          ))}
        </div>
        <div className="split">
          <section className="panel stack">
            <h2>每日记录</h2>
            {stats.days.length ? (
              stats.days.map((day) => (
                <div className="row spread" key={day.date}>
                  <Link href={`/experiences?date=${day.date}`}>{day.date}</Link>
                  <span>{day.count} 段</span>
                </div>
              ))
            ) : (
              <p>本周还没有经历。</p>
            )}
            <p className="muted">仅按记录计数。未知时长不算作测量值。</p>
          </section>
          <section className="panel stack">
            <h2>主题覆盖</h2>
            {stats.topics.length ? (
              stats.topics.map((topic) => (
                <div className="row spread" key={topic.tag}>
                  <span>{topic.tag}</span>
                  <span className="tag">{topic.count} 段经历</span>
                </div>
              ))
            ) : (
              <p>暂无主题标签。</p>
            )}
            <p className="muted">
              按关联经历计数，最多显示 20 个主题；不是能力评分。
            </p>
          </section>
        </div>
        <div className="split section-gap">
          <section className="panel stack">
            <h2>近期经历</h2>
            {recent.items.length ? (
              recent.items.slice(0, 6).map((item) => (
                <Link
                  key={item.experience.id}
                  href={`/experiences?detail=${item.experience.id}`}
                >
                  {item.version.data.title}
                </Link>
              ))
            ) : (
              <p>还没有记录。连接 Agent 后，保存第一段经历。</p>
            )}
            <Link href="/experiences">查看成长轨迹 →</Link>
          </section>
          <section className="panel stack">
            <h2>最近周报</h2>
            {reports.length ? (
              reports.slice(0, 3).map((item) => (
                <Link key={item.report.id} href={`/reports/${item.report.id}`}>
                  {item.report.weekStart} · 第 {item.version.number} 版
                </Link>
              ))
            ) : (
              <p>由 Agent 读取完整周期材料、整理并保存后，周报将出现在这里。</p>
            )}
            <Link href="/reports">查看周报档案 →</Link>
          </section>
        </div>
      </>
    );
  });
}
