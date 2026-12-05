import Link from "next/link";
import { page, dateTime } from "@/lib/pages";
import { AnnotationForm, CorrectionForm } from "@/components/forms";
import { EvidenceFocus } from "@/components/evidence-focus";
import { safeUrl } from "@/lib/rules";
import { Temporal } from "@js-temporal/polyfill";
import { activityHref, todayAt } from "@/lib/calendar";
import { parseActivityQuery } from "@/lib/activity";
import { ActivityInsights } from "@/components/activity-insights";
import { DateRangePicker } from "@/components/date-range-picker";
import { JourneyLayout } from "@/components/journey-layout";
export const dynamic = "force-dynamic";
type Query = {
  projectId?: string;
  q?: string;
  detail?: string;
  version?: string;
  cursorTime?: string;
  cursorId?: string;
  date?: string;
  from?: string;
  to?: string;
  type?: string;
  tag?: string;
};
export default async function Experiences({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const query = await searchParams;
  return page(async (p, service) => {
    const filters = parseActivityQuery({ projectId: query.projectId, q: query.q, date: query.date, from: query.from, to: query.to, type: query.type, tag: query.tag });
    const [list, settings, detail, summary] = await Promise.all([
      service.browse(p, { ...filters, ...(query.cursorTime && query.cursorId ? { cursor: { occurredAt: query.cursorTime, id: query.cursorId } } : {}) }),
      service.settings(p),
      query.detail ? service.detail(p, query.detail, query.version) : null,
      service.activity(p, filters),
    ]);
    const today = todayAt(settings.space.timezone);
    const href = (extra: Record<string, string | undefined>) => activityHref("/experiences", { ...filters, cursorTime: query.cursorTime, cursorId: query.cursorId }, extra);
    const filterHref = (extra: Record<string, string | undefined>) => activityHref("/experiences", filters, extra);
    const typeLabels = { work: "工作", learning: "学习", reflection: "思考" };
    const sidebar = detail ? (
            <aside className="panel detail" aria-label="经历详情">
              <EvidenceFocus versionId={detail.version.id} />
              <div className="row spread">
                <span className="tag">第 {detail.version.number} 版</span>
                <Link href={href({})}>关闭详情</Link>
              </div>
              <h2>{detail.version.data.title}</h2>
              <p>{detail.version.data.summary}</p>
              <section>
                <h3>版本</h3>
                <div className="row">
                  {detail.versions.map((v) => (
                    <Link
                      key={v.id}
                      href={href({
                        detail: detail.experience.id,
                        version: v.id,
                      })}
                    >
                      v{v.number}
                    </Link>
                  ))}
                </div>
                <p>
                  发生：
                  {dateTime(detail.version.occurredAt, settings.space.timezone)}
                  <br />
                  接收：
                  {dateTime(
                    detail.experience.receivedAt,
                    settings.space.timezone,
                  )}
                  <br />
                  来源：{detail.version.data.source.client} ·{" "}
                  {detail.version.data.source.eventId}
                  <br />
                  阶段：
                  {
                    {
                      exposure: "接触",
                      questioning: "追问",
                      application: "应用",
                      mastery: "掌握",
                    }[detail.version.data.stage]
                  }
                </p>
                {safeUrl(detail.version.data.source.url) ? (
                  <a
                    href={detail.version.data.source.url}
                    rel="noreferrer noopener"
                  >
                    打开来源
                  </a>
                ) : null}
              </section>
              <section>
                <h3>参与</h3>
                <p>用户：{detail.version.data.participation.user}</p>
                <p>Agent：{detail.version.data.participation.agent}</p>
              </section>
              <section>
                <h3>来源证据</h3>
                {detail.evidence.length ? (
                  detail.evidence.map((e) => (
                    <blockquote
                      className="evidence"
                      id={`evidence-${e.id}`}
                      key={e.id}
                    >
                      {e.excerpt}
                      {safeUrl(e.url) ? (
                        <p>
                          <a href={e.url!} rel="noreferrer noopener">
                            打开证据来源
                          </a>
                        </p>
                      ) : null}
                    </blockquote>
                  ))
                ) : (
                  <p>未提供来源摘录。</p>
                )}
              </section>
              <section>
                <h3>用户补充（独立历史）</h3>
                {detail.annotations.map((a) => (
                  <div
                    className="evidence"
                    id={`annotation-${a.id}`}
                    key={a.id}
                  >
                    <p>{a.body}</p>
                    <small>
                      {dateTime(a.createdAt, settings.space.timezone)}
                    </small>
                  </div>
                ))}
                <AnnotationForm
                  experienceId={detail.experience.id}
                  knownVersionId={detail.experience.currentVersionId}
                />
              </section>
              <section>
                <details>
                  <summary>更正当前经历</summary>
                  <p>
                    更正保存为新版本，来源证据随该版本保留。用户补充独立保存。
                  </p>
                  {detail.version.id === detail.experience.currentVersionId ? (
                    <CorrectionForm
                      key={detail.experience.currentVersionId}
                      experienceId={detail.experience.id}
                      knownVersionId={detail.version.id}
                      data={{
                        ...detail.version.data,
                        evidence: detail.evidence.map((e) => ({
                          excerpt: e.excerpt,
                          ...(e.url ? { url: e.url } : {}),
                        })),
                      }}
                      projects={settings.projects}
                    />
                  ) : (
                    <p>请先选择最新版本。</p>
                  )}
                </details>
              </section>
            </aside>
    ) : <ActivityInsights summary={summary} filters={filters}/>;
    return <JourneyLayout detail={!!detail} sidebar={sidebar}
      controls={<DateRangePicker path="/experiences" values={filters} from={filters.date || filters.from} to={filters.date || filters.to} today={today} allowAll/>}
      filters={<div className="journey-toolbar"><nav className="journey-types" aria-label="经历分类">{[["", "全部"], ...Object.entries(typeLabels)].map(([type, label]) => <Link key={type} href={filterHref({ type: type || undefined })} aria-current={(filters.type || "") === type ? "page" : undefined}>{label}<small>{type ? summary.types.find(item => item.type === type)?.count || 0 : summary.types.reduce((sum, item) => sum + item.count, 0)}</small></Link>)}</nav>
        <form className="journey-search" action="/experiences">{Object.entries(filters).filter(([key]) => key !== "projectId" && key !== "q").map(([key, value]) => <input key={key} type="hidden" name={key} value={value}/>)}<label className="sr-only" htmlFor="project-filter">项目</label><select id="project-filter" name="projectId" defaultValue={filters.projectId || ""}><option value="">全部项目</option><option value="unassigned">未归类</option>{settings.projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select><label className="sr-only" htmlFor="experience-search">搜索</label><input id="experience-search" name="q" maxLength={200} placeholder="搜索经历、知识或关键词" defaultValue={filters.q}/><button className="button secondary">筛选</button></form>
      </div>}
      summary={<div className="journey-result-line"><span><b>{summary.total}</b> 条经历 · 活跃 <b>{summary.activeDays}</b> 天 · 覆盖 <b>{summary.topicCount}</b> 个主题{filters.tag ? <span className="tag">{filters.tag}</span> : null}</span><span>按发生日期倒序{Object.keys(filters).length || query.cursorId ? <Link href="/experiences">清除筛选</Link> : null}</span></div>}
    >
      <section className="journey-records" aria-label="经历列表"><div className="compact-experience-list">{list.items.map(item => {
        const data = item.version.data;
        const date = todayAt(settings.space.timezone, Temporal.Instant.from(item.version.occurredAt.toISOString()));
        return <article className="compact-experience" key={item.experience.id}><time dateTime={date}><b>{date.slice(5).replace("-", ".")}</b><span>{date.slice(0, 4)}</span></time><Link className="experience-entry" aria-label={data.title} href={href({ detail: item.experience.id })}><div className="experience-entry-heading"><span className={`experience-type ${data.type}`}>{typeLabels[data.type]}</span><h2>{data.title}</h2><span aria-hidden="true">↗</span></div><p>{data.summary}</p><div className="experience-entry-meta"><span className="experience-entry-tags">{data.tags.map(tag => <span className="tag" key={tag}>{tag}</span>)}</span><small>{data.source.client} · {data.durationMinutes === null ? "时长未知" : `${data.durationMinutes} 分钟`}</small></div></Link></article>;
      })}</div>{!list.items.length ? <div className="empty"><h2>暂无经历</h2><p>调整筛选，或让已授权的 Agent 保存一段真实经历。</p></div> : null}{list.nextCursor ? <Link className="button secondary journey-next" href={href({ cursorTime: list.nextCursor.occurredAt, cursorId: list.nextCursor.id })}>下一页</Link> : null}</section>
    </JourneyLayout>;
  });
}
