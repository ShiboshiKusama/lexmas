/**
 * Static server for Railway. Serves the Vite build in dist/.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "dist");
const PORT = Number(process.env.PORT) || 8080;
const HOST = "0.0.0.0";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".avif": "image/avif",
  ".woff2": "font/woff2",
};

/** Send apex lexmas.fun to the canonical www host. Other hosts stay put. */
export function canonicalRedirect(host, url) {
  const name = String(host || "").split(":")[0].toLowerCase();
  if (name !== "lexmas.fun") return null;
  const pathAndQuery = url && String(url).startsWith("/") ? url : `/${url || ""}`;
  return `https://www.lexmas.fun${pathAndQuery}`;
}

function safeJoin(root, reqPath) {
  const decoded = decodeURIComponent((reqPath || "/").split("?")[0]);
  const cleaned = path.normalize(decoded).replace(/^(\.\.[/\\])+/, "");
  const full = path.join(root, cleaned);
  if (!full.startsWith(root)) return null;
  return full;
}

function send(res, status, body, type) {
  res.writeHead(status, {
    "Content-Type": type || "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method === "GET" || req.method === "HEAD") {
    const target = canonicalRedirect(req.headers.host, req.url || "/");
    if (target) {
      res.writeHead(301, {
        Location: target,
        "Cache-Control": "public, max-age=3600",
      });
      res.end();
      return;
    }
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    return send(res, 405, "Method not allowed");
  }

  const rawUrl = req.url || "/";
  const q = rawUrl.indexOf("?");
  let pathname = q === -1 ? rawUrl : rawUrl.slice(0, q);
  if (pathname === "/disclaimer" || pathname === "/disclaimer/") pathname = "/disclaimer.html";

  let filePath = safeJoin(ROOT, pathname);
  if (!filePath) return send(res, 403, "Forbidden");

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isDirectory()) filePath = path.join(filePath, "index.html");

    fs.stat(filePath, (err2, stat2) => {
      if (err2 || !stat2.isFile()) {
        if ((req.url || "").includes(".")) return send(res, 404, "Not found");
        const home = path.join(ROOT, "index.html");
        return fs.readFile(home, (e, data) => {
          if (e) return send(res, 404, "Not found");
          send(res, 404, data, "text/html; charset=utf-8");
        });
      }

      const ext = path.extname(filePath).toLowerCase();
      const type = TYPES[ext] || "application/octet-stream";
      const cache =
        ext === ".html" || ext === ".json"
          ? "public, max-age=60"
          : "public, max-age=86400";

      res.writeHead(200, {
        "Content-Type": type,
        "Cache-Control": cache,
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
      });
      if (req.method === "HEAD") return res.end();
      fs.createReadStream(filePath).pipe(res);
    });
  });
});

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  server.listen(PORT, HOST, () => {
    console.log(`lexmas listening on ${HOST}:${PORT}`);
  });
}
