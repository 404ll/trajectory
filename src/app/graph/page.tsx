import { page } from "@/lib/pages";
export const dynamic = "force-dynamic";
export default function Graph() {
  return page(async () => (
    <section className="empty">
      <h1>能力图谱</h1>
      <p>规划中。真实关系、规则来源与历史快照尚未接入。</p>
    </section>
  ));
}
