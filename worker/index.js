// Cloudflare Worker for AtlasLogo:
// - Serves static storefront & shadcn registry from web/dist (via ASSETS binding)
// - Exposes zero-latency Edge API: GET /api/health, GET /api/match?q=...&region=us
// - Receives Polar.sh webhooks at POST /api/webhooks/polar with HMAC-SHA256 verification
import { matchMerchant, version, regions } from "../dist/index.js";

const CANONICAL_HOST = "atlaslogo.com";
// The site's routes; keep in step with PAGES in web/src/App.tsx.
const PAGES = new Set(["/", "/logos", "/docs", "/sponsor", "/pricing"]);

// A loop, not /\/+$/, which backtracks quadratically on long runs of "/" in a request path.
function trimTrailingSlashes(path) {
  let end = path.length;
  while (end > 1 && path[end - 1] === "/") end--;
  return path.slice(0, end);
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      ...extraHeaders,
    },
  });
}

async function verifyPolarSignature(rawBody, signatureHeader, secret) {
  if (!secret || !signatureHeader) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(rawBody));
  const computed = btoa(String.fromCharCode(...new Uint8Array(sig)));
  return signatureHeader.includes(computed);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // One public address: www and the workers.dev fallback move to atlaslogo.com, so search engines index a single copy.
    if (url.hostname === `www.${CANONICAL_HOST}` || url.hostname.endsWith(".workers.dev")) {
      url.hostname = CANONICAL_HOST;
      const keepsMethod = request.method !== "GET" && request.method !== "HEAD";
      return Response.redirect(url.toString(), keepsMethod ? 308 : 301);
    }

    if (url.pathname === "/api/health") {
      return json({ ok: true, service: "atlaslogo", version, regions });
    }

    if (url.pathname === "/api/match") {
      const q = url.searchParams.get("q") || "";
      const country = url.searchParams.get("country") || url.searchParams.get("region") || undefined;
      const mcc = url.searchParams.get("mcc") || undefined;
      if (!q.trim()) {
        return json({ error: "Missing query parameter ?q=<statement>" }, 400);
      }
      const hit = matchMerchant(q, { country, mcc });
      return json({ query: q, country: country || "all", match: hit });
    }

    if (url.pathname === "/api/webhooks/polar" && request.method === "POST") {
      const rawBody = await request.text();
      const sig = request.headers.get("webhook-signature") || "";
      if (env.POLAR_WEBHOOK_SECRET) {
        const valid = await verifyPolarSignature(rawBody, sig, env.POLAR_WEBHOOK_SECRET);
        if (!valid) return json({ error: "Invalid webhook signature" }, 401);
      }
      const event = JSON.parse(rawBody || "{}");
      return json({ received: true, type: event.type || "unknown" });
    }

    if (env.ASSETS) {
      const res = await env.ASSETS.fetch(request);
      // The SPA fallback answers any unknown path with index.html; the app shows its 404 page, and crawlers get a 404 status.
      const isPage = PAGES.has(trimTrailingSlashes(url.pathname));
      if (!isPage && res.status === 200 && (res.headers.get("content-type") || "").includes("text/html")) {
        return new Response(res.body, { status: 404, headers: res.headers });
      }
      return res;
    }

    return json({ error: "Static assets binding not configured" }, 404);
  },
};
