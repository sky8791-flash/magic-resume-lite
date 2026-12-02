import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { exec } from "node:child_process";
import { Readable } from "node:stream";

/** 项目根目录由脚本自身位置推导，不依赖启动时的工作目录。 */
const scriptDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(scriptDir, "..");
const root = join(projectRoot, "dist");

const requestedPort = Number(process.env.PORT || 5178);
const port = Number.isInteger(requestedPort) && requestedPort >= 0 && requestedPort <= 65535
  ? requestedPort
  : 5178;
/** 只认 APP_HOST / HOST；不要用 HOSTNAME —— Linux/macOS 会把它设成机器名。 */
const host = (process.env.APP_HOST || process.env.HOST || "127.0.0.1").trim() || "127.0.0.1";
const autoOpen = !process.argv.includes("--no-open");

if (!existsSync(join(root, "index.html"))) {
  console.error(
    `[magic-resume-lite] 未找到 ${join(root, "index.html")}，请先在项目根目录运行 pnpm build`
  );
  process.exit(1);
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".pdf": "application/pdf"
};

function resolveFile(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
  const safe = normalize(decoded).replace(/^([/\\])+/, "");
  const candidate = join(root, safe);
  // 必须是 root 本身或 root 目录下的文件，避免前缀相同的外目录被放行
  if (candidate !== root && !candidate.startsWith(root + sep)) return null;
  if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  return null;
}

function send(res, file, status = 200) {
  const type = MIME[extname(file).toLowerCase()] ?? "application/octet-stream";
  const stat = statSync(file);
  const isHashedAsset = file.includes(`${join(root, "assets")}`);

  const headers = {
    "Content-Type": type,
    "Content-Length": stat.size,
    "Cache-Control": isHashedAsset
      ? "public, max-age=31536000, immutable"
      : "no-cache",
    // Resume fonts are consumed by canvas/iframe exports too.
    ...(file.includes(`${join(root, "fonts")}`)
      ? { "Access-Control-Allow-Origin": "*" }
      : {}),
    ...(isHashedAsset ? {} : { "Last-Modified": stat.mtime.toUTCString() })
  };

  res.writeHead(status, headers);

  if (res.req?.method === "HEAD") {
    res.end();
    return;
  }

  createReadStream(file).pipe(res);
}

/**
 * Same-origin relay for AI endpoints.
 *
 * Many local gateways (Ollama-like tools, agent2api, LM Studio builds, ...) do
 * not send CORS headers, so a browser page cannot read their responses. This
 * route forwards the call server-side and answers on the page's own origin.
 *
 * Only the app's own origin may use it: the relay would otherwise be usable by
 * any website open in the same browser to probe the local network.
 */
const HOP_BY_HOP = new Set([
  "host",
  "origin",
  "referer",
  "connection",
  "content-length",
  "accept-encoding",
  "sec-fetch-mode",
  "sec-fetch-site",
  "sec-fetch-dest"
]);

function sameOriginOnly(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // same-origin navigation, curl, tests
  const allowed = [
    `http://${host}:${port}`,
    `http://127.0.0.1:${port}`,
    `http://localhost:${port}`,
    `http://[::1]:${port}`
  ];
  return allowed.includes(origin);
}

async function handleRelay(req, res, url) {
  if (!sameOriginOnly(req)) {
    res.writeHead(403, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { code: "forbiddenOrigin" } }));
    return;
  }

  if (url.searchParams.get("ping") === "1") {
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  const target = url.searchParams.get("url");
  let parsed;
  try {
    parsed = new URL(target ?? "");
  } catch {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { code: "invalidTarget" } }));
    return;
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { code: "invalidTarget" } }));
    return;
  }

  const headers = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (HOP_BY_HOP.has(key) || value === undefined) continue;
    headers[key] = Array.isArray(value) ? value.join(", ") : value;
  }

  const method = req.method ?? "GET";
  const hasBody = method !== "GET" && method !== "HEAD";

  try {
    const upstream = await fetch(parsed.href, {
      method,
      headers,
      body: hasBody ? req : undefined,
      duplex: hasBody ? "half" : undefined,
      redirect: "follow"
    });

    const outHeaders = {
      "Access-Control-Allow-Origin": req.headers.origin ?? "*",
      "Cache-Control": "no-store"
    };
    const contentType = upstream.headers.get("content-type");
    if (contentType) outHeaders["Content-Type"] = contentType;

    res.writeHead(upstream.status, outHeaders);
    if (!upstream.body) {
      res.end();
      return;
    }
    Readable.fromWeb(upstream.body).pipe(res);
  } catch (error) {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    res.writeHead(502, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": req.headers.origin ?? "*"
    });
    res.end(
      JSON.stringify({
        error: { code: "networkError", message: String(error?.message ?? error) }
      })
    );
  }
}

/** 跨平台打开默认浏览器；失败时只提示，不影响服务本身。 */
function openBrowser(url) {
  const command =
    process.platform === "win32"
      ? `start "" "${url}"`
      : process.platform === "darwin"
        ? `open "${url}"`
        : `xdg-open "${url}"`;

  const child = exec(command, {
    shell: process.platform === "win32" ? "cmd.exe" : "/bin/sh",
    windowsHide: true
  });
  child.on("error", () => {
    console.log(`[magic-resume-lite] 无法自动打开浏览器，请手动访问：${url}`);
  });
}

const server = createServer((req, res) => {
  const url = req.url ?? "/";

  if (url.startsWith("/__relay")) {
    handleRelay(req, res, new URL(url, `http://${host}:${port}`)).catch(() => {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    res.end("Method Not Allowed");
    return;
  }

  const direct = resolveFile(url);
  if (direct) {
    send(res, direct);
    return;
  }

  const hasExtension = /\.[a-z0-9]+$/i.test(url.split("?")[0]);
  if (hasExtension) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  // SPA fallback: /app/dashboard/... and /app/workbench/... are client routes.
  send(res, join(root, "index.html"));
});

server.listen(port, host, () => {
  const address = server.address();
  const actualPort = typeof address === "object" && address ? address.port : port;
  const displayHost = host === "0.0.0.0" ? "127.0.0.1" : host;
  const url = `http://${displayHost}:${actualPort}/`;
  console.log(`[magic-resume-lite] 服务已启动：${url}`);
  console.log(`[magic-resume-lite] 资源目录：${root}`);
  console.log("关闭此窗口即可停止服务。");
  if (autoOpen) {
    openBrowser(url);
  }
});

server.on("error", (error) => {
  if (error?.code === "EADDRINUSE") {
    console.error(
      `[magic-resume-lite] 端口 ${port} 已被占用。换一个端口运行：PORT=5180 node scripts/serve.mjs`
    );
  } else {
    console.error(`[magic-resume-lite] 服务启动失败：${error?.message ?? error}`);
  }
  process.exit(1);
});

process.on("SIGINT", () => server.close(() => process.exit(0)));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
