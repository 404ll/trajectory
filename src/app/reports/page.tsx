import Link from "next/link";
import { FileText } from "lucide-react";
import { page, dateTime } from "@/lib/pages";
export const dynamic = "force-dynamic";
export default async function Reports() {
  return page(async (p, service) => {
    const reports = await service.reportList(p);
    return (
      <>
        <div className="heading">
          <div>
            <h1>周报档案</h1>
            <p>保存当时的理解，也保留它的证据。</p>
          </div>
        </div>
        {reports.length ? (
          <div className="report-grid">
            {reports.map(({ report, version }) => (
              <article className="report-card" key={report.id}>
                <span className="report-paper">
                  <FileText size={28} />
                </span>
                <h2>{report.weekStart}</h2>
                <span className="tag">
                  第 {version.number} 版 · {version.manifest.length} 段经历
                </span>
                <p>
                  {report.timezone}
                  <br />
                  {dateTime(version.createdAt, report.timezone)}
                </p>
                <Link
                  className="button secondary"
                  href={`/reports/${report.id}`}
                >
                  阅读周报
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <section className="empty">
            <h2>第一份周报，等待你的回看</h2>
            <p>
              在已连接的 Agent
              中读取本周材料，整理正文后保存。材料不足时可以明确保留空白。
            </p>
            <Link href="/settings">查看 Agent 接入</Link>
          </section>
        )}
      </>
    );
  });
}
