import Link from "next/link";
import { page, dateTime } from "@/lib/pages";
import { SafeMarkdown } from "@/components/markdown";
export const dynamic = "force-dynamic";
export default async function Report({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ version?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return page(async (p, service) => {
    const { report, version, versions, materials, stale } =
      await service.reportDetail(p, id, query.version);
    return (
      <>
        <div className="heading">
          <div>
            <Link href="/reports">← 周报档案</Link>
            <h1>{report.weekStart} · 周报</h1>
            <p>
              {report.timezone} · 第 {version.number} 版 ·{" "}
              {dateTime(version.createdAt, report.timezone)}
            </p>
          </div>
          <a
            className="button secondary"
            href={`/reports/${id}/export?version=${version.id}`}
          >
            导出 Markdown
          </a>
        </div>
        <div className="row">
          {versions.map((v) => (
            <Link key={v.id} href={`/reports/${id}?version=${v.id}`}>
              v{v.number}
            </Link>
          ))}
        </div>
        {stale ? (
          <p className="warning">
            输入材料已变化。此版正文保持原样，可让 Agent
            重新读取完整周期并保存新版本。
          </p>
        ) : null}
        <article className="panel report-body">
          <SafeMarkdown>{version.markdown}</SafeMarkdown>
          <section className="stack">
            <h2>引用与输入</h2>
            <p className="muted">
              引用已校验属于本次材料；这不代表系统证明了正文结论。整理规则：
              {version.rulesVersion}
            </p>
            <ol>
              {version.citations.map((citation, i) => {
                const material = materials.find(
                  (m) => m.versionId === citation.versionId,
                )!;
                const suffix = citation.evidenceId
                  ? `#evidence-${citation.evidenceId}`
                  : citation.annotationId
                    ? `#annotation-${citation.annotationId}`
                    : "";
                return (
                  <li key={i}>
                    <Link
                      href={`/experiences?detail=${material.experienceId}&version=${material.versionId}${suffix}`}
                    >
                      {citation.label}
                    </Link>
                  </li>
                );
              })}
            </ol>
            <details>
              <summary>完整输入清单（{materials.length} 段经历）</summary>
              <ul>
                {materials.map((m) => (
                  <li key={m.versionId}>
                    <Link
                      href={`/experiences?detail=${m.experienceId}&version=${m.versionId}`}
                    >
                      {m.version.data.title} · v{m.version.number}
                    </Link>
                    {m.annotations.map((a) => (
                      <p key={a.id}>当时的用户补充：{a.body}</p>
                    ))}
                  </li>
                ))}
              </ul>
            </details>
          </section>
        </article>
      </>
    );
  });
}
