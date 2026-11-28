"use client";
import { createAuthClient } from "@neon/auth/next";
import { useEffect, useState } from "react";
const authClient = createAuthClient();
export function SignIn({ oauth = false }: { oauth?: boolean }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!oauth) return;
    let active = true;
    void (async () => {
      try {
        const { data } = await authClient.getSession();
        if (data?.user) {
          const { error } = await authClient.oauth2.continue({
            selected: true,
          });
          if (error && active)
            setMessage("授权链接已过期，请返回客户端重新连接。");
        }
      } catch {
        if (active) setMessage("登录服务连接失败，请重试。");
      }
    })();
    return () => {
      active = false;
    };
  }, [oauth]);
  return (
    <div className="stack">
      <button
        className="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMessage("");
          try {
            const { error } = await authClient.signIn.social({
              provider: "google",
              callbackURL: (() => {
                const callback = new URL(window.location.href);
                callback.pathname = "/auth/callback";
                if (!oauth) callback.search = "";
                callback.hash = "";
                return callback.href;
              })(),
            });
            if (error) setMessage("Google 登录失败，请检查实例的 Auth 配置。");
          } catch {
            setMessage("登录服务连接失败。");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "正在连接…" : "使用 Google 登录"}
      </button>
      <p role="status">{message}</p>
    </div>
  );
}
export function SignOutButton() {
  const [message, setMessage] = useState("");
  return (
    <div>
      <button
        className="button secondary"
        onClick={async () => {
          try {
            const { error } = await authClient.signOut();
            if (error) setMessage("退出失败，请重试。");
            else window.location.assign("/auth/sign-in");
          } catch {
            setMessage("连接失败，请重试。");
          }
        }}
      >
        退出网页登录
      </button>
      <p role="status">{message}</p>
    </div>
  );
}
export function Consent() {
  const [client, setClient] = useState<{
    client_name?: string;
    client_id?: string;
  } | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [request, setRequest] = useState({
    scope: "",
    resource: "",
    redirect_uri: "",
    client_id: "",
  });
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const data = {
      scope: params.get("scope") ?? "",
      resource: params.get("resource") ?? "",
      redirect_uri: params.get("redirect_uri") ?? "",
      client_id: params.get("client_id") ?? "",
    };
    setRequest(data);
    void authClient.oauth2
      .publicClient({ query: { client_id: data.client_id } })
      .then(({ data, error }) => {
        if (error) setMessage("无法验证客户端，请返回客户端重新发起授权。");
        else setClient(data);
      })
      .catch(() => setMessage("授权服务连接失败。"));
  }, []);
  return (
    <section className="panel stack">
      <h1>授权 Agent</h1>
      <p>客户端：{client?.client_name ?? "正在核对…"}</p>
      <code>{request.client_id}</code>
      <p>目标资源：{request.resource}</p>
      <p>请求 scope：{request.scope}</p>
      <p>返回地址：{request.redirect_uri || "由身份服务验证已注册地址"}</p>
      <p className="warning">
        如果返回地址在本机，请确认发起连接的是你正在使用的客户端。仅批准你信任的请求。
      </p>
      <p>
        批准 OAuth 后，还需要在设置中为相同 client_id
        启用本地访问许可。两者均完成才可调用工具。
      </p>
      <div className="row">
        {[true, false].map((accept) => (
          <button
            key={String(accept)}
            className={accept ? "button" : "button secondary"}
            disabled={busy || !client}
            onClick={async () => {
              setBusy(true);
              try {
                const { error } = await authClient.oauth2.consent({ accept });
                if (error) setMessage("授权失败或已过期，请从客户端重试。");
              } catch {
                setMessage("连接失败，请重试。");
              } finally {
                setBusy(false);
              }
            }}
          >
            {accept ? "批准 OAuth" : "拒绝"}
          </button>
        ))}
      </div>
      <p role="status">{message}</p>
    </section>
  );
}

export function AuthCallback() {
  const [message, setMessage] = useState("正在完成登录…");
  useEffect(() => {
    void (async () => {
      try {
        const { data, error } = await authClient.getSession();
        if (error || !data?.user) {
          setMessage("登录未完成，请返回登录页重试。");
          return;
        }
        const params = new URLSearchParams(window.location.search);
        if (params.has("oauth_query") || params.has("client_id")) {
          const { error } = await authClient.oauth2.continue({
            selected: true,
          });
          if (error) setMessage("授权链接已过期，请从客户端重新连接。");
        } else window.location.assign("/");
      } catch {
        setMessage("登录服务连接失败，请重试。");
      }
    })();
  }, []);
  return (
    <section className="empty">
      <h1>完成登录</h1>
      <p role="status">{message}</p>
      <a href="/auth/sign-in">返回登录页</a>
    </section>
  );
}
