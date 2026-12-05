import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { recordInput, listInput, reportInput } from "./rules";
import { TrajectoryService, type Principal } from "./service";
import { publicError } from "./errors";

/** 为已验证身份注册三个 MCP 工具，将协议调用交给网页共用的业务服务。 */
export function createMcpServer(service: TrajectoryService, p: Principal) {
  const server = new McpServer(
    { name: "trajectory", version: "0.1.0" },
    {
      instructions:
        "先阅读项目公开的 docs/AGENT_GUIDE.md。只保存授权范围内的结构化经历和必要证据。周报需完整读取同一快照所有页。",
    },
  );

  // 将业务结果和可公开错误转换为 MCP 工具结果，避免暴露内部异常细节。
  const wrap =
    (fn: (args: unknown) => Promise<unknown>) => async (args: unknown) => {
      try {
        const result = await fn(args);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result) }],
        };
      } catch (error) {
        const e = publicError(error);
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({
                error: { code: e.code, message: e.message },
              }),
            },
          ],
        };
      }
    };

  server.registerTool(
    "record_experience",
    {
      description:
        "按可独立回看的事项创建或更正经历。一个对话可不记录或记录多条；多个事项分别调用并使用不同 submissionId，同一提交重试保持标识和参数不变。同一事项的更正沿用 experienceId 并带当前 knownVersionId。source.eventId 不用于自动去重。",
      inputSchema: recordInput,
      annotations: {
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    wrap((args) => service.record(p, args)),
  );
  server.registerTool(
    "list_experiences",
    {
      description:
        "按当地周一读取固定版本材料；续页必须复用 snapshotId、weekStart、timezone 和 nextOffset，直到 nextOffset=null。快照有效 24 小时。",
      inputSchema: listInput,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    wrap((args) => service.listMaterials(p, args)),
  );
  server.registerTool(
    "save_weekly_report",
    {
      description:
        "保存客户端已生成的 Markdown 周报。inputVersionIds 必须覆盖快照所有页。重新生成使用当前 knownReportVersionId；引用仅证明关联有效。",
      inputSchema: reportInput,
      annotations: {
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    wrap((args) => service.saveReport(p, args)),
  );
  return server;
}

/** 每个 HTTP 请求独立创建 MCP 服务和传输实例，处理完成后释放协议资源。 */
export async function handleMcp(
  request: Request,
  service: TrajectoryService,
  p: Principal,
  body: unknown,
) {
  const server = createMcpServer(service, p);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  try {
    await server.connect(transport);
    return await transport.handleRequest(request, { parsedBody: body });
  } finally {
    await server.close();
  }
}
