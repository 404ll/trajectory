import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { and, eq } from "drizzle-orm";
import type { Database } from "./db";
import * as s from "./schema";
import { env, issuer, resource } from "./config";
import { fail } from "./errors";
import type { Principal } from "./service";

/** 仅为配置中的固定主人初始化或读取个人空间，返回服务端确认的业务身份。 */
export async function ownerPrincipal(
  db: Database,
  subject: string,
): Promise<Principal> {
  if (subject !== env("OWNER_USER_ID"))
    fail("FORBIDDEN", "仅实例主人可访问。", 403);
  // 固定身份来自维护者配置，不能让首位访问者抢占实例。
  await db
    .insert(s.workspaces)
    .values({ id: "personal", ownerId: subject })
    .onConflictDoNothing();
  const [space] = await db
    .select()
    .from(s.workspaces)
    .where(
      and(eq(s.workspaces.id, "personal"), eq(s.workspaces.ownerId, subject)),
    );
  if (!space)
    fail("OWNER_MISMATCH", "数据库主人与配置不一致，请检查实例。", 403);
  return { workspaceId: space.id, subject };
}

/** 验证 Agent JWT 的签名、签发方、目标资源和有效期，再核对主人与客户端身份。 */
export async function verifyAgentToken(
  token: string,
  options: {
    issuer: string;
    audience: string;
    ownerId: string;
    key: JWTVerifyGetKey;
  },
) {
  let payload;
  try {
    ({ payload } = await jwtVerify(token, options.key, {
      issuer: options.issuer,
      audience: options.audience,
      algorithms: ["EdDSA"],
      requiredClaims: ["sub", "exp", "iat", "client_id"],
      maxTokenAge: "65m",
      clockTolerance: 5,
    }));
  } catch {
    fail("INVALID_TOKEN", "Agent 令牌无效或过期。", 401);
  }
  if (payload.sub !== options.ownerId)
    fail("FORBIDDEN", "仅实例主人可访问。", 403);
  if (
    typeof payload.client_id !== "string" ||
    !payload.client_id ||
    typeof payload.scope !== "string" ||
    !payload.scope.split(" ").includes("openid")
  )
    fail("INVALID_TOKEN", "令牌缺少客户端身份或所需 scope。", 401);
  return { subject: payload.sub!, clientId: payload.client_id };
}

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;

/** 将 Bearer 令牌映射为主人和已启用接入；具体工具权限在业务事务内再次检查。 */
export async function agentPrincipal(
  db: Database,
  authorization: string | null,
) {
  if (!authorization?.startsWith("Bearer ") || authorization.length > 16384)
    fail("UNAUTHORIZED", "需要 Agent Bearer 令牌。", 401);
  const authIssuer = issuer();
  jwks ??= createRemoteJWKSet(new URL(`${authIssuer}/.well-known/jwks.json`), {
    timeoutDuration: 5000,
  });
  const identity = await verifyAgentToken(authorization.slice(7), {
    issuer: authIssuer,
    audience: resource(),
    ownerId: env("OWNER_USER_ID"),
    key: jwks,
  });
  const p = await ownerPrincipal(db, identity.subject);
  const [connection] = await db
    .select()
    .from(s.connections)
    .where(
      and(
        eq(s.connections.workspaceId, p.workspaceId),
        eq(s.connections.issuer, authIssuer),
        eq(s.connections.subject, p.subject),
        eq(s.connections.clientId, identity.clientId),
      ),
    );
  if (!connection || connection.revokedAt)
    fail(
      "CONNECTION_DENIED",
      "请先由主人在设置中启用该 OAuth 客户端；已停用连接不能使用。",
      403,
    );
  return { ...p, connectionId: connection.id };
}
