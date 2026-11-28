import { SignIn } from "@/components/sign-in";
import { missingConfig } from "@/lib/config";
export const dynamic = "force-dynamic";
export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const missing = missingConfig().filter(
    (key) => key !== "OWNER_USER_ID" && key !== "DATABASE_URL",
  );
  return (
    <section className="empty">
      <p className="eyebrow">WELCOME BACK</p>
      <h1>登录你的轨迹</h1>
      <p>仅限实例主人。使用 Google 基础身份，不申请 Gmail 权限。</p>
      {missing.length ? (
        <p role="alert">
          请先配置：<code>{missing.join(" · ")}</code>
        </p>
      ) : (
        <SignIn oauth={!!(params.oauth_query || params.client_id)} />
      )}
    </section>
  );
}
