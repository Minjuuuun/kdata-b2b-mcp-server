import { spawn } from "node:child_process";

const child = spawn("node", ["index.js"], { stdio: ["pipe", "pipe", "pipe"] });
let buf = "";
const responses = [];

child.stdout.on("data", (chunk) => {
  buf += chunk.toString();
  const lines = buf.split("\n");
  buf = lines.pop() || "";
  for (const line of lines) {
    if (!line.trim()) continue;
    responses.push(JSON.parse(line));
  }
});

child.stderr.on("data", (d) => process.stderr.write(d));

function send(msg) {
  child.stdin.write(JSON.stringify(msg) + "\n");
}

send({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "smoke-test", version: "1.0.0" },
  },
});

setTimeout(() => {
  send({ jsonrpc: "2.0", method: "notifications/initialized" });
  send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  send({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "list_kdata_catalog", arguments: {} },
  });
}, 300);

setTimeout(() => {
  child.kill();
  const initRes = responses.find((r) => r.id === 1);
  const listRes = responses.find((r) => r.id === 2);
  const callRes = responses.find((r) => r.id === 3);
  if (!initRes?.result?.serverInfo?.name) throw new Error("Initialize failed");
  const tools = listRes?.result?.tools || [];
  if (tools.length < 12) throw new Error(`Expected >=12 tools, got ${tools.length}`);
  const catalog = JSON.parse(callRes?.result?.content?.[0]?.text || "{}");
  if ((catalog.tools || []).length !== 11) throw new Error("Catalog mismatch");
  console.log(`SMOKE PASS: ${initRes.result.serverInfo.name} v${initRes.result.serverInfo.version} | tools=${tools.length}`);
  process.exit(0);
}, 1200);
