import { spawn } from "node:child_process";
import { readFile, rm } from "node:fs/promises";
import { once } from "node:events";
import { resolve } from "node:path";
import { createServer } from "node:net";
const probe = createServer();
await new Promise((resolve, reject) => {
  probe.once("error", reject);
  probe.listen(3042, "127.0.0.1", () => probe.close(resolve));
});
async function run(command, args, options = {}) {
  const child = spawn(command, args, { stdio: "inherit", ...options });
  const [code] = await once(child, "exit");
  if (code !== 0) throw new Error(`测试步骤失败（${code}）`);
}
await run(process.execPath, ["--import", "tsx", "tests/ui-fixture.ts"]);
const dir = await readFile("/private/tmp/trajectory-ui-fixture-path", "utf8");
const server = spawn(
  process.execPath,
  [
    resolve("node_modules/next/dist/bin/next"),
    "dev",
    "--webpack",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3042",
  ],
  { cwd: dir, stdio: ["ignore", "pipe", "pipe"] },
);
server.stdout.on("data", (chunk) => {
  if (process.env.DEBUG_UI_TEST) process.stdout.write(chunk);
});
server.stderr.on("data", (chunk) => {
  if (process.env.DEBUG_UI_TEST) process.stderr.write(chunk);
});
try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    try {
      await fetch("http://127.0.0.1:3042");
      ready = true;
      break;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  if (!ready || server.exitCode !== null)
    throw new Error("浏览器测试副本启动超时");
  await run(process.execPath, [
    resolve("node_modules/@playwright/test/cli.js"),
    "test",
  ]);
} finally {
  if (server.exitCode === null) {
    server.kill("SIGTERM");
    await once(server, "exit");
  }
  await rm(dir, { recursive: true, force: true });
}
