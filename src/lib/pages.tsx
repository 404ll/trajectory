import Link from "next/link";
import { webPrincipal } from "./auth";
import { getDb } from "./db";
import { TrajectoryService, type Principal } from "./service";
import { missingConfig } from "./config";
import { publicError } from "./errors";
export function Gate({
  title,
  message,
  keys,
}: {
  title: string;
  message: string;
  keys?: string[];
}) {
  return (
    <section className="empty" role="status">
      <p className="eyebrow">TRAJECTORY</p>
      <h1>{title}</h1>
      <p>{message}</p>
      {keys?.length ? (
        <p>
          <code>{keys.join(" · ")}</code>
        </p>
      ) : null}
      <Link className="button" href="/auth/sign-in">
        Google 登录
      </Link>
      <p>配置与启动步骤见仓库 docs/SETUP.md。</p>
    </section>
  );
}
export async function page(
  fn: (p: Principal, service: TrajectoryService) => Promise<React.ReactNode>,
) {
  const missing = missingConfig();
  if (missing.length)
    return (
      <Gate
        title="完成实例配置"
        message="受保护数据尚不可用。请在本机配置环境并执行迁移。"
        keys={missing}
      />
    );
  try {
    const p = await webPrincipal();
    return await fn(p, new TrajectoryService(getDb()));
  } catch (error) {
    const e = publicError(error);
    return (
      <Gate
        title={
          e.status === 401
            ? "登录你的轨迹"
            : e.status === 403
              ? "没有访问权限"
              : e.status === 404
                ? "内容不存在"
                : "暂时无法读取"
        }
        message={`${e.message}（${e.code}）`}
      />
    );
  }
}
export function dateTime(value: string | Date, timezone = "Asia/Shanghai") {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: timezone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
