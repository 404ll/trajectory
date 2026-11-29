# 配置、运行与客户端验收

首版是一个主人独享的 Next.js 应用。数据库采用 PostgreSQL / Drizzle，目标托管 Neon，目标应用平台 Vercel；本轮未创建云资源、未推送、未部署。不能用原型的演示数据验收正式能力。

## 环境配置（只在本机填写）

Node.js 22.12+。运行 `npm ci`，复制 `.env.example` 为 `.env.local`，编辑真实值。不要把密钥贴到聊天里，不要提交 `.env.local`。`npm run config:check` 只报告名称和是否存在。

| 变量 | 用途与取得步骤 |
| --- | --- |
| DATABASE_URL | 仅属于本项目的开发 PostgreSQL 连接。在已有 Trajectory Neon 项目的开发分支 Console → Connect 复制；运行时优先 pooled URL、保留 SSL 校验。若尚无资源，维护者自行决定创建，不代表本任务授权代理创建。 |
| DIRECT_DATABASE_URL | Neon 非池化直连，用于 Drizzle 迁移；从同一项目、同一分支的 Connect 获取，关闭 connection pooling。迁移优先使用该值；本地 PostgreSQL 可省略并复用 DATABASE_URL。 |
| NEON_AUTH_BASE_URL | 同一开发分支启用 Managed Better Auth，在 Settings → Better Auth → Project Info 复制完整 Auth URL（含路径）。它也是 MCP 的精确 issuer；不可改用其他分支。 |
| NEON_AUTH_COOKIE_SECRET | 本机运行 `openssl rand -base64 32`，将结果直接写入本地环境文件或密钥管理器；至少 32 字符。不要写入命令参数、聊天或日志。 |
| OWNER_USER_ID | 事先由维护者确认的 Neon Auth 用户 ID；不是邮箱或 Google OAuth client_id。按下方步骤人工绑定，没有“首位访问者成为主人”。 |
| APP_URL | 应用精确源地址，如 `http://localhost:3000`；除 loopback 外必须 HTTPS。MCP audience 固定为 `APP_URL/mcp`。修改域名后需同步授权服务的资源和可信域。 |
| TEST_DATABASE_URL | 仅用于破坏性测试；测试强制要求 loopback 上名为 trajectory_test 的隔离库。不能使用开发个人数据或生产库。 |

应用不需要模型 API key、Gmail 权限、Neon 控制面 API key、Google client secret 或自签 MCP 密钥。Google OAuth 应用凭据配置在 Neon Auth 控制台，不能放进前端。MCP 的签名由 Neon Auth 管理，服务使用该分支的 JWKS 验签。

## Google 身份与固定主人

1. 在该分支的 Neon Auth 配置 Google social sign-in。正式凭据由 Google Cloud Console 的 OAuth Web 应用获得；授权回调使用 Neon 提供的 `{NEON_AUTH_BASE_URL}/callback/google`。只用基础 `openid / email / profile`，不申请 Gmail scope。开发验证可使用 Neon 的共享 Google provider，生产须使用自己的 Google OAuth 应用。应用代理拒绝邮箱密码和注册入口；Neon 新实例可能默认启用邮箱密码，上游关闭应在 Google 登录实际验证后、经维护者明确授权执行。
2. 将 APP_URL 加到 Neon Auth 的 trusted domains；本机需允许 localhost。Neon 配置需与实际使用的 localhost / 127.0.0.1 精确一致。
3. 已有主人 Google 用户时，在 Auth Users 中人工核对并复制其 Neon 用户 ID 到 OWNER_USER_ID。
4. 尚无用户时，可暂不设置 OWNER_USER_ID，启动应用后只打开 `/auth/sign-in`，用主人 Google 账号完成登录。这一步仍不能访问业务数据；在 Neon Auth Users 中核对该 Google 身份，人工写入其 ID，重启应用。绝不能自动取首位访客的 ID。不要将其他访客设为主人。
5. 应用每次受保护读取/写入检查服务端会话、到期时间、固定主人 ID 和 Google 账号绑定。会话 Cookie 缓存 TTL 为 60 秒，业务访问同时向身份服务核对 Google 账号会话；OAuth verifier 交换和续接由官方 SDK middleware / client 完成。其他身份即使在身份服务中注册，也无权访问 Trajectory。

Neon Auth SDK 0.8.2 已完成类型与构建验证；2026-11-29 已配置独立真实开发资源并验证 Google 登录初始化；用户 Google 登录、回调、主人绑定和刷新恢复也已通过，退出与重新登录仍待单独验收。不要把测试身份适配器验收写成 Google 登录已通过。

## 迁移与启动

```sh
npm ci
npm run config:check
npm run db:migrate
npm run dev
```

浏览器打开 `http://localhost:3000`。构建与运行生产包：

```sh
npm run build
npm run start
```

只在你确认 URL 属于本项目开发库后执行迁移。应用启动不会自动迁移。缺少配置、迁移失败或身份服务不可用时明确报错，受保护操作拒绝执行，不会切换为匿名演示模式。

保留原型：

```sh
npm --prefix prototype ci
npm run dev:prototype -- --port 4173
npm run build:prototype
npm run export:prototype
```

原型仍使用静态示例与浏览器偏好，不能通过它检验持久化。

## 隔离本地 PostgreSQL

若有 Docker，可由维护者运行：

```sh
docker run --name trajectory-test-pg --rm -d -e POSTGRES_USER=trajectory -e POSTGRES_PASSWORD=local_test_only -e POSTGRES_DB=trajectory_test -p 127.0.0.1:55438:5432 postgres:17
```

仅测试使用 `postgresql://trajectory:local_test_only@127.0.0.1:55438/trajectory_test`；这是公开的本机示例密码，不能用于部署。测试会清空此库 public 业务表。完成后 `docker stop trajectory-test-pg`。

本轮 Docker 未启动，复用了本机已安装 PostgreSQL 14.20，在 `/private/tmp/trajectory-pg/data` 初始化全新实例，监听 `127.0.0.1:55438`，不读取其他项目数据库。它只用于本轮合成数据测试；状态文档记录是否仍运行。不要让正式应用指向验收测试库保存个人数据。

## 远程 MCP / Neon OAuth

官方方案：Neon Managed Better Auth 的 OAuth Provider（beta）；普通 Web session token 不能代替 MCP resource access token。没有本地自签令牌或匿名退路。

1. Neon Auth → OAuth Provider 中启用 OAuth server：login page 为 `APP_URL/auth/sign-in`，consent page 为 `APP_URL/auth/consent`，**MCP Server URL** 为 `APP_URL/mcp`。不要把它填到其他 API resource list 中。两页面必须在 trusted domains。
2. 默认使用 CIMD，或为已知客户端人工注册 public OAuth client，PKCE S256、精确 callback URI。不要使用 skip-consent，不默认开启 DCR。具体客户端需要 DCR 时，先记录兼容问题再由维护者选择，不默默放宽。
3. 在 Trajectory 设置中添加该 OAuth client_id 的逻辑接入，选择经历读、经历写、周报保存权限。仅填写 ID，无需秘密。标识来自注册结果或 CIMD，不按显示名合并。
4. 客户端授权必须在 authorize 和 token 请求带 `resource=APP_URL/mcp`，否则 Neon 可能签发不能验签的 opaque token。请求 scope 至少 `openid`；需要刷新时追加 `offline_access`。
5. 客户端通过受保护资源元数据发现 issuer，再经过 Google 登录与 consent。界面显示的客户端信息由 Neon SDK `oauth2.publicClient` 获取；签名授权 query 由 SDK 转发，不自行拼装。
6. API 校验 EdDSA 签名、精确 issuer、audience、sub、exp、iat、client_id、openid，以及本地连接状态/权限。Neon OAuth scope 固定，业务最小权限来自数据库连接许可，不能把 openid 说成经历写 scope。
7. 停用连接使该客户端后续请求（包括幂等重放）被服务端拒绝，其他接入不受影响。已开始的事务通过行锁与停用串行化，停用完成后不会再开始写入。网页登录退出单独结束会话，不撤销 Agent。

逻辑接入按 `issuer + subject + client_id` 稳定映射；令牌刷新/轮换不变 ID。已停用接入不自动恢复；若需重新接入，使用新的 OAuth client 身份。身份服务中删除客户端不能自动证明旧 JWT 已失效，本地停用才是本应用访问拒绝依据。

### 先验 Codex

本机已通过 `codex mcp add --help` / `login --help` 确认支持 HTTP、OAuth resource 与 client ID 参数。2026-11-29 已添加仅名为 trajectory、指向本机应用的接入，并通过真实 CLI 0.167.0 完整链路；没有读取其他接入或私人历史。

准备好 Auth 后由维护者执行（URL、ID 使用实际项目值）：

```sh
codex mcp add trajectory --url http://localhost:3000/mcp --oauth-resource http://localhost:3000/mcp --oauth-client-id YOUR_PUBLIC_CLIENT_ID
codex mcp login trajectory --scopes openid,offline_access
```

若使用 CIMD，省略预注册 client ID，并按客户端实际注册策略核对。用 Codex 提交一条虚构验收经历，重放同一提交，网页刷新后查看，再读取整周、保存周报、导出、回溯证据。最后停用接入，确认 Codex 再次调用被拒绝。只有这套流程实际通过才能勾选“真实 Codex”。

### 再验 ChatGPT

只有账户可创建自定义 MCP app 且已获允许使用时再做。ChatGPT 云端必须能访问 MCP、登录和 consent 页的 HTTPS 地址，本机 localhost 不能直接供云端访问。本任务不授权部署或开隧道；没有已授权的可达地址时应保持未验证。

在当前 ChatGPT 的自定义 app / developer mode 工作流中选择 OAuth，填写该 HTTPS MCP 地址，核对其注册方式（CIMD、预注册或 DCR）、resource、callback 与 PKCE，再执行同一条保存 → 整周材料 → 周报 → 回溯路径。不能用 HTTP SDK 或 Codex 的通过替代 ChatGPT 通过。不兼容时记录失败阶段、客户端版本/账户能力和脱敏错误，不关闭鉴权。

## 检查命令与边界

```sh
npm run typecheck
npm test
# 将 TEST_DATABASE_URL 放本机 shell 环境，以下测试会清空隔离库
npm run test:integration
npm run build
npm run build:prototype
npm run test:browser
```

集成测试和浏览器测试从 shell 读取 TEST_DATABASE_URL，不自动使用应用 DATABASE_URL。浏览器测试使用本机 Google Chrome；端口 3042 必须空闲，完成会关闭并移除临时副本。`tests/ui-fixture.ts` 复制正式源码至系统临时目录，**只在副本替换身份模块**，真实 PostgreSQL、业务、页面和表单保持相同。仓库中的正式身份模块始终使用 Neon Auth。测试不得部署，不验证真实 Google、OAuth server 或真实客户端。

验收矩阵见 [实施状态](IMPLEMENTATION_STATUS.md)。

## 官方资料（2026-11-28 核对）

- [Neon Auth Next.js API](https://neon.com/docs/auth/quick-start/nextjs-api-only)
- [Neon OAuth Provider](https://neon.com/docs/auth/guides/plugins/oauth-provider)
- [MCP HTTP Authorization](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization)
- [Codex MCP](https://developers.openai.com/codex/mcp)
- [ChatGPT 自定义 MCP](https://developers.openai.com/api/docs/guides/custom-mcp-server)
