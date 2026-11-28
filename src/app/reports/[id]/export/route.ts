import { webPrincipal } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { TrajectoryService } from "@/lib/service";
import { api } from "@/lib/http";
export const dynamic = "force-dynamic";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const p = await webPrincipal();
    const { id } = await params;
    const detail = await new TrajectoryService(getDb()).reportDetail(
      p,
      id,
      new URL(request.url).searchParams.get("version") ?? undefined,
    );
    const { report, version, materials } = detail;
    const trace = materials
      .map(
        (m) =>
          `- experience=${m.experienceId} version=${m.versionId} annotations=${m.annotationIds.join(",") || "none"}`,
      )
      .join("\n");
    return new Response(
      `${version.markdown}\n\n---\n周期：${report.weekStart} / ${report.timezone}\n版本：${version.id}\n输入范围：[${version.periodStart.toISOString()}, ${version.periodEnd.toISOString()})\n整理规则：${version.rulesVersion}\n\n## 输入版本\n${trace}\n\n## 结构化引用\n\n${JSON.stringify(version.citations, null, 2)}\n`,
      {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `attachment; filename="trajectory-${report.weekStart}-v${version.number}.md"`,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return api(async () => {
      throw error;
    });
  }
}
