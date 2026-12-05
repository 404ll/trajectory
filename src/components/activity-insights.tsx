import Link from "next/link";
import type { ActivitySummary, ActivityFilters } from "@/lib/activity";
import { activityHref } from "@/lib/calendar";

export function ActivityInsights({ summary, filters }: { summary: ActivitySummary; filters: ActivityFilters }) {
  const maximum = Math.max(1, ...summary.topics.map(topic => topic.count));
  const evidenceHref = (id: string, version: string) => activityHref("/experiences", filters, { detail: id, version });
  return <aside className="journey-insights" aria-label="当前筛选的成长洞察">
    <section className="panel"><div className="insight-heading"><h2>实践重心</h2><small>{summary.total} 条依据</small></div><div className="focus-bars">{summary.topics.map(topic => <Link key={topic.tag} aria-current={filters.tag === topic.tag ? "true" : undefined} href={activityHref("/experiences", filters, { tag: filters.tag === topic.tag ? undefined : topic.tag })}><span>{topic.tag}</span><i aria-hidden="true"><b style={{ width: `${topic.count / maximum * 100}%` }}/></i><strong>{topic.count}</strong></Link>)}</div>{!summary.topics.length ? <p className="insight-empty">当前筛选暂无主题标签。</p> : null}<p className="insight-note">按关联经历计数，同一经历可关联多个主题；不是能力评分。最多展示 20 个主题。</p></section>
    <section className="panel"><div className="insight-heading"><h2>知识重现</h2></div>{summary.recurrences.length ? summary.recurrences.map(group => <div className="recurrence-group" key={group.tag}><div><b>{group.tag}</b><small>{group.count} 条 · {group.days} 天</small></div>{group.items.map(item => <Link key={item.id} href={evidenceHref(item.id, item.versionId)}><time dateTime={item.date}>{item.date.slice(5).replace("-", ".")}</time><span>{item.title}</span></Link>)}</div>) : <p className="insight-empty">当前范围内，暂无跨日重现的主题。</p>}<p className="insight-note">同一标签在不同日期再次出现，不代表已掌握。</p></section>
    <section className="panel"><div className="insight-heading"><h2>待探索</h2></div>{summary.questions.length ? summary.questions.map(item => <Link className="question-evidence" key={item.id} href={evidenceHref(item.id, item.versionId)}>{item.title}</Link>) : <p className="insight-empty">当前范围内暂无追问阶段的经历。</p>}<p className="insight-note">来自记录中的“追问”阶段。</p></section>
  </aside>;
}
