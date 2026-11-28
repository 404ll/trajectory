import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;
import { requiredConfig } from "../src/lib/config";
loadEnvConfig(process.cwd());
for (const key of [...requiredConfig, "DIRECT_DATABASE_URL", "TEST_DATABASE_URL"])
  console.log(`${key}: ${process.env[key]?.trim() ? "存在" : "缺失"}`);
