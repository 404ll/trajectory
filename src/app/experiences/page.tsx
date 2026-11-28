import Link from "next/link";
import { page, dateTime } from "@/lib/pages";
import { AnnotationForm, CorrectionForm } from "@/components/forms";
import { EvidenceFocus } from "@/components/evidence-focus";
import { safeUrl } from "@/lib/rules";
export const dynamic = "force-dynamic";
type Query = {
  projectId?: string;
  q?: string;
  detail?: string;
  version?: string;
  cursorTime?: string;
  cursorId?: string;
  date?: string;
};
export default async function Experiences({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const query = await searchParams;
  return page(async (p, service) => {
    const [list, settings, detail] = await Promise.all([
      service.browse(p, {
        projectId: query.projectId || undefined,
        q: query.q || undefined,
        date: query.date || undefined,
        cursor:
          query.cursorTime && query.cursorId
            ? { occurredAt: query.cursorTime, id: query.cursorId }
            : undefined,
      }),
      service.settings(p),
      query.detail ? service.detail(p, query.detail, query.version) : null,
    ]);
    const href = (extra: Record<string, string>) =>
      `/experiences?${new URLSearchParams({ ...(query.projectId ? { projectId: query.projectId } : {}), ...(query.q ? { q: query.q } : {}), ...(query.date ? { date: query.date } : {}), ...extra })}`;
    return (
      <>
        <div className="heading">
          <div>
            <h1>成长轨迹</h1>
            <p>经历、理解，以及你亲自留下的补充。</p>
          </div>
        </div>
        <form className="filters">
          <label>
            项目
            <select name="projectId" defaultValue={query.projectId ?? ""}>
              <option value="">全部项目</option>
              <option value="unassigned">未归类</option>
              {settings.projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            搜索
            <input
              name="q"
              defaultValue={query.q}
              maxLength={200}
              placeholder="标题或摘要"
            />
          </label>
          <label>
            日期
            <input type="date" name="date" defaultValue={query.date} />
          </label>
          <button className="button secondary">筛选</button>
          <Link href="/experiences">重置</Link>
        </form>
        <div className={detail ? "split" : ""}>
          <section className="panel">
            <ul className="experience-list">
              {list.items.map((item) => (
                <li key={item.experience.id}>
                  <div className="meta">
                    <span>
                      {dateTime(
                        item.version.occurredAt,
                        settings.space.timezone,
                      )}
                    </span>
                    <span>
                      {item.version.data.type === "work"
                        ? "工作"
                        : item.version.data.type === "learning"
                          ? "学习"
                          : "思考"}
                    </span>
                    <span>
                      {item.version.data.durationMinutes === null
                        ? "时长未知"
                        : `${item.version.data.durationMinutes} 分钟`}
                    </span>
                  </div>
                  <h2>
                    <Link href={href({ detail: item.experience.id })}>
                      {item.version.data.title}
                    </Link>
                  </h2>
                  <p>{item.version.data.summary}</p>
                  <div className="row">
                    {item.version.data.tags.map((tag) => (
                      <span className="tag" key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            {!list.items.length ? (
              <div className="empty">
                <h2>暂无经历</h2>
                <p>调整筛选，或让已授权的 Agent 保存一段真实经历。</p>
              </div>
            ) : null}
            {list.nextCursor ? (
              <Link
                className="button secondary"
                href={href({
                  cursorTime: list.nextCursor.occurredAt,
                  cursorId: list.nextCursor.id,
                })}
              >
                下一页
              </Link>
            ) : null}
          </section>
          {detail ? (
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
          ) : null}
        </div>
      </>
    );
  });
}
