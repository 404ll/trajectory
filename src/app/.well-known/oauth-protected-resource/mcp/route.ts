import { issuer, resource } from "@/lib/config";
import { api } from "@/lib/http";
export function GET() {
  return api(async () => ({
    resource: resource(),
    authorization_servers: [issuer()],
    scopes_supported: ["openid"],
    bearer_methods_supported: ["header"],
    resource_name: "Trajectory",
  }));
}
