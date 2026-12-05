// Zero-dependency Docker container HTTP server mirroring worker/index.js:
// serves web/dist static assets + GET /api/health + GET /api/match
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { matchMerchant, regions, version } from "../dist/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const webDist = join(root, "web/dist");
const port = Number(process.env.PORT || 8080);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
  });
  res.end(JSON.stringify(payload, null, 2));
}

const server = createServer((req, res) => {
  const url = new URL(req.url || "/", `http://localhost:${port}`);

  if (url.pathname === "/api/health") {
    return sendJson(res, 200, { ok: true, service: "atlaslogo-container", version, regions });
  }

  if (url.pathname === "/api/match") {
    const q = url.searchParams.get("q") || "";
    const country = url.searchParams.get("country") || url.searchParams.get("region") || undefined;
    const mcc = url.searchParams.get("mcc") || undefined;
    if (!q.trim()) return sendJson(res, 400, { error: "Missing ?q=<statement>" });
    const hit = matchMerchant(q, { country, mcc });
    return sendJson(res, 200, { query: q, country: country || "all", match: hit });
  }

  const safePath = normalize(url.pathname).replace(/^(\.\.[/\\])+/, "");
  let filePath = join(webDist, safePath === "/" ? "index.html" : safePath);
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = join(webDist, "index.html");
  }
  if (!existsSync(filePath)) {
    return sendJson(res, 404, { error: "web/dist not built. Run npm run web:build." });
  }

  const ext = extname(filePath);
  // Only Vite's hashed /assets/ files never change at the same URL; /logos/ keeps stable names, so a fixed logo must reach browsers.
  const cacheControl = safePath.startsWith("/assets/")
    ? "public, max-age=31536000, immutable"
    : safePath.startsWith("/logos/")
      ? "public, max-age=3600"
      : "public, max-age=60";

  res.writeHead(200, {
    "content-type": MIME[ext] || "application/octet-stream",
    "cache-control": cacheControl,
  });
  res.end(readFileSync(filePath));
});

server.listen(port, "0.0.0.0", () => {
  console.log(`AtlasLogo server listening on http://0.0.0.0:${port}`);
});
