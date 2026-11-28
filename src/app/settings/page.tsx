import { page, dateTime } from "@/lib/pages";
import { ConnectionForm, MutationForm, RevokeButton } from "@/components/forms";
import { SignOutButton } from "@/components/sign-in";
import { resource } from "@/lib/config";
export const dynamic = "force-dynamic";
export default async function Settings() {
  return page(async (p, service) => {
    const settings = await service.settings(p);
    return (
      <>
        <div className="heading">
          <div>
            <h1>设置</h1>
            <p>管理项目、逻辑接入与访问权限。</p>
          </div>
          <SignOutButton />
        </div>
        <div className="split">
          <div className="stack">
            <section className="panel stack">
              <h2>Agent 接入</h2>
              <p>
                MCP 地址：<code>{resource()}</code>
              </p>
              <p>
                将客户端的 OAuth client_id 加入下方允许清单，再完成客户端 OAuth
                授权。退出网页登录不会撤销 Agent。
              </p>
              <ConnectionForm />
            </section>
            <section className="panel stack">
              <h2>项目</h2>
              {settings.projects.map((project) => (
                <p key={project.id}>
                  {project.name} <code>{project.id}</code>
                </p>
              ))}
              <MutationForm endpoint="projects" label="创建项目">
                <label>
                  项目名称
                  <input name="name" required maxLength={100} />
                </label>
              </MutationForm>
            </section>
          </div>
          <section className="panel stack">
            <h2>授权状态</h2>
            <p>主人时区：{settings.space.timezone}</p>
            <MutationForm endpoint="timezone" label="保存时区">
              <label>
                IANA 时区
                <input
                  name="timezone"
                  defaultValue={settings.space.timezone}
                  required
                  maxLength={80}
                />
              </label>
            </MutationForm>
            {settings.connections.length ? (
              settings.connections.map((connection) => (
                <article className="stack" key={connection.id}>
                  <h3>{connection.name}</h3>
                  <code>{connection.clientId}</code>
                  <p>{connection.permissions.join(" · ")}</p>
                  {connection.revokedAt ? (
                    <span className="tag">
                      已停用 · {dateTime(connection.revokedAt)}
                    </span>
                  ) : (
                    <>
                      <span className="tag">
                        本地访问许可已启用 · OAuth 联调需另行验证
                      </span>
                      <RevokeButton connectionId={connection.id} />
                    </>
                  )}
                </article>
              ))
            ) : (
              <p>尚未启用逻辑接入。</p>
            )}
            <p className="muted">
              停用后，服务端拒绝该接入的新请求；不自动恢复。已经执行中的事务完成后，停用操作才返回。
            </p>
          </section>
        </div>
      </>
    );
  });
}
