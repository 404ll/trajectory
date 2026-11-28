import { publicError, fail } from "./errors";
import { appUrl } from "./config";
export async function jsonBody(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json"))
    fail("INVALID_CONTENT_TYPE", "需要 JSON 请求。", 415);
  const reader = request.body?.getReader();
  if (!reader) fail("INVALID_INPUT", "缺少请求正文。");
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 256 * 1024) {
      await reader.cancel();
      fail("INPUT_TOO_LARGE", "请求不得超过 256 KiB。", 413);
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    fail("INVALID_JSON", "JSON 格式无效。");
  }
}
export function checkOrigin(request: Request) {
  if (request.headers.get("origin") !== appUrl())
    fail("ORIGIN_DENIED", "请求来源无效。", 403);
}
export async function api(fn: () => Promise<unknown>) {
  try {
    return Response.json(await fn(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const e = publicError(error);
    return Response.json(
      { error: { code: e.code, message: e.message } },
      { status: e.status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
