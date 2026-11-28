import { page } from "@/lib/pages";
export const dynamic = "force-dynamic";
export default function Insights() {
  return page(async () => (
    <section className="empty">
      <h1>成长洞察</h1>
      <p>规划中。当前不提供缺少证据的能力评分与自动结论。</p>
    </section>
  ));
}
