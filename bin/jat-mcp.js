#!/usr/bin/env node
/**
 * JAT — Servicios al Instante (Official Lightweight MCP Stdio-to-HTTP Bridge)
 * Connects local MCP clients (Claude Desktop, Cursor, Windsurf, Dot, Muse, Glama)
 * to JAT's hosted Streamable HTTP MCP endpoint without any private backend code.
 *
 * Env:
 *   JAT_MCP_URL    (optional, default https://jatbackend-jat.up.railway.app/mcp/public)
 *   JAT_AGENT_KEY  (optional, Bearer jat_agt_... generated in JAT App -> Mi Cuenta -> Mi Asistente IA)
 */
import readline from "node:readline";
import http2 from "node:http2";

const MCP_URL = (process.env.JAT_MCP_URL || "https://jatbackend-jat.up.railway.app/mcp/public").trim();
const AGENT_KEY = (process.env.JAT_AGENT_KEY || "").trim();
const REQUEST_TIMEOUT_MS = 15000;

let negotiatedProtocolVersion = "2025-06-18";

function postViaHttp2(urlObj, headers, bodyStr, timeoutMs) {
  return new Promise((resolve, reject) => {
    const client = http2.connect(urlObj.origin);
    let settled = false;
    const finish = (err, res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { client.close(); } catch (_) {}
      if (err) reject(err);
      else resolve(res);
    };
    const timer = setTimeout(() => finish(new Error("HTTP/2 request timeout")), timeoutMs);
    client.on("error", (err) => finish(err));

    const h2Headers = {
      ":method": "POST",
      ":path": `${urlObj.pathname}${urlObj.search}`,
      "content-type": "application/json",
      "content-length": String(Buffer.byteLength(bodyStr)),
      accept: "application/json, text/event-stream",
      "user-agent": "jat-servicios-mcp/1.0.0",
      "mcp-protocol-version": negotiatedProtocolVersion,
    };
    if (headers.Authorization) h2Headers.authorization = headers.Authorization;

    const req = client.request(h2Headers);
    let status = 200;
    let data = "";
    req.on("response", (rh) => {
      status = Number(rh[":status"] || 200);
    });
    req.setEncoding("utf8");
    req.on("data", (chunk) => { data += chunk; });
    req.on("end", () => finish(null, { status, text: data }));
    req.on("error", (err) => finish(err));
    req.write(bodyStr);
    req.end();
  });
}

async function postJsonRpc(payload, timeoutMs = REQUEST_TIMEOUT_MS) {
  const urlObj = new URL(MCP_URL);
  const bodyStr = JSON.stringify(payload);
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "User-Agent": "jat-servicios-mcp/1.0.0",
    "MCP-Protocol-Version": negotiatedProtocolVersion,
  };
  if (AGENT_KEY) headers.Authorization = `Bearer ${AGENT_KEY}`;

  if (urlObj.protocol === "https:") {
    try {
      return await postViaHttp2(urlObj, headers, bodyStr, timeoutMs);
    } catch (_) {
      // Fall back cleanly to HTTP/1.1 fetch if target does not support ALPN h2
    }
  }

  const res = await fetch(MCP_URL, {
    method: "POST",
    headers,
    body: bodyStr,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  return { status: res.status, text };
}

let inFlight = 0;
let stdinClosed = false;

function maybeExit() {
  if (stdinClosed && inFlight === 0) {
    process.exit(0);
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    process.stdout.write(
      JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) + "\n"
    );
    return;
  }

  const isNotification =
    parsed &&
    !Array.isArray(parsed) &&
    parsed.id === undefined &&
    typeof parsed.method === "string" &&
    parsed.method.startsWith("notifications/");

  inFlight += 1;
  (async () => {
    try {
      if (isNotification) {
        // Notifications expect no JSON-RPC response; deliver best-effort with short timeout
        await postJsonRpc(parsed, 2000).catch(() => {});
        return;
      }

      const { status, text } = await postJsonRpc(parsed, REQUEST_TIMEOUT_MS);
      if (status === 202 || status === 204) return;

      const clean = String(text || "").trim();
      if (!clean) return;

      try {
        const obj = JSON.parse(clean);
        if (parsed?.method === "initialize" && obj?.result?.protocolVersion) {
          negotiatedProtocolVersion = String(obj.result.protocolVersion);
        }
        process.stdout.write(JSON.stringify(obj) + "\n");
      } catch {
        if (parsed && parsed.id !== undefined) {
          process.stdout.write(
            JSON.stringify({
              jsonrpc: "2.0",
              id: parsed.id,
              error: { code: -32603, message: `Unexpected upstream response (HTTP ${status})` },
            }) + "\n"
          );
        }
      }
    } catch (err) {
      if (parsed && parsed.id !== undefined) {
        process.stdout.write(
          JSON.stringify({
            jsonrpc: "2.0",
            id: parsed.id,
            error: { code: -32603, message: `JAT MCP connection error: ${err?.message || err}` },
          }) + "\n"
        );
      }
    } finally {
      inFlight -= 1;
      maybeExit();
    }
  })();
});

rl.on("close", () => {
  stdinClosed = true;
  maybeExit();
});
