// Comprehensive verification suite: ESM/CJS parity, every Country Pack, Open City Atlas, shared statement fixtures, CLI E2E.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const esm = await import(join(root, "dist/index.js"));
const require = createRequire(import.meta.url);
const cjs = require(join(root, "dist/index.cjs"));

// 1. ESM & CJS parity
assert.equal(esm.version, cjs.version);
assert.ok(esm.countries.length >= 5);
assert.equal(esm.banks.length, cjs.banks.length);
assert.equal(esm.merchants.length, cjs.merchants.length);
assert.equal(esm.atlas.length, 5);
assert.equal(esm.getCountry("jp")?.currency, "JPY");
assert.equal(esm.getBank("mufg")?.name, "MUFG Bank");
assert.equal(esm.getAtlas("tokyo")?.coordinates, "35.68°N · 139.65°E");
assert.equal(cjs.getMerchant("lawson")?.country, "jp");
assert.equal(esm.logoUrl(esm.getAtlas("tokyo"), "/logos", "seal"), "/logos/atlas/tokyo-seal.svg");

// 2. Country pack filtering
const jpPack = esm.getCountryPack("jp");
assert.ok(jpPack.banks.some((b) => b.id === "mufg"));
assert.ok(!jpPack.banks.some((b) => b.id === "chase"));
assert.ok(jpPack.merchants.some((m) => m.id === "amazon")); // global included
assert.ok(jpPack.merchants.some((m) => m.id === "lawson")); // JP included
assert.ok(!jpPack.merchants.some((m) => m.id === "carrefour")); // FR excluded
assert.ok(jpPack.atlas.some((a) => a.id === "tokyo"));

// 3. Statement matching accuracy across US, GB, FR, DE, JP fixtures
const fixtures = JSON.parse(readFileSync(join(root, "data/fixtures/statements.json"), "utf8"));
for (const tc of fixtures) {
  const hit = esm.matchMerchant(tc.statement, { country: tc.country });
  const cjsHit = cjs.matchMerchant(tc.statement, { country: tc.country });
  assert.equal(hit?.merchant?.id ?? null, tc.expectedId, `Statement "${tc.statement}" expected ${tc.expectedId}, got ${hit?.merchant?.id ?? null}`);
  assert.equal(cjsHit?.merchant?.id ?? null, tc.expectedId, `CJS mismatch on "${tc.statement}"`);
  if (tc.expectedId) {
    assert.equal(hit.aggregator, tc.expectedAggregator, `Aggregator mismatch on "${tc.statement}"`);
  }
}

// 4. CLI end-to-end tests
const bin = join(root, "bin/atlaslogo.js");
const listOut = JSON.parse(execFileSync("node", [bin, "list", "--country", "jp", "--banks", "--json"], { encoding: "utf8" }));
assert.ok(listOut.some((x) => x.id === "mufg"));

const matchOut = JSON.parse(
  execFileSync("node", [bin, "match", "LAWSON SHIBUYA TOKYO JP", "--country", "jp", "--json"], { encoding: "utf8" })
);
assert.equal(matchOut.match.merchant.id, "lawson");

// 5. CLI component writer (React, Vue, Svelte — including Atlas artwork)
const scratch = mkdtempSync(join(tmpdir(), "atlaslogo-cli-test-"));
try {
  execFileSync("node", [bin, "add", "chase", "lawson", "tokyo", "groceries", "--react", "--ts", "--dir", join(scratch, "react")]);
  assert.ok(existsSync(join(scratch, "react/chase.tsx")));
  assert.ok(existsSync(join(scratch, "react/lawson.tsx")));
  assert.ok(existsSync(join(scratch, "react/tokyo.tsx")));
  assert.ok(existsSync(join(scratch, "react/groceries-icon.tsx")));

  execFileSync("node", [bin, "add", "bnp-paribas", "paris", "--vue", "--ts", "--dir", join(scratch, "vue")]);
  assert.ok(existsSync(join(scratch, "vue/BnpParibasLogo.vue")));
  assert.ok(existsSync(join(scratch, "vue/ParisAtlas.vue")));

  // `copy` must bring every file the components and logoUrl() point at, city artwork included.
  execFileSync("node", [bin, "copy", join(scratch, "public/logos")]);
  for (const rel of ["banks/chase.svg", "banks/chase-mono.svg", "merchants/lawson.svg", "networks/visa.svg", "categories/groceries.svg", "atlas/tokyo-seal.svg"]) {
    assert.ok(existsSync(join(scratch, "public/logos", rel)), `copy missed ${rel}`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

// 6. Merchant tiles: a mark must stand out from a coloured tile, or it vanishes (a blue wordmark on a blue tile).
// shortcut: reads explicit #RRGGBB fills only, so white tiles (marks often rely on default black) are skipped.
const lum = (c) =>
  [1, 3, 5]
    .map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
for (const m of esm.merchants) {
  const file = join(root, `logos/merchants/${m.id}.svg`);
  if (!existsSync(file)) continue;
  const svg = readFileSync(file, "utf8");
  const bg = svg.match(/<rect width="128" height="128" rx="28" fill="(#[0-9A-Fa-f]{6})"/)?.[1];
  if (!bg || bg.toUpperCase() === "#FFFFFF") continue;
  const fills = [...svg.slice(svg.indexOf("<g")).matchAll(/fill(?:="|:\s*)(#[0-9A-Fa-f]{6})/g)].map((f) => f[1]);
  if (!fills.length) continue;
  const best = Math.max(...fills.map((f) => contrast(f, bg)));
  assert.ok(best >= 1.5, `logos/merchants/${m.id}.svg: mark blends into its ${bg} tile (best contrast ${best.toFixed(2)})`);
  // A fill near but not equal to the tile colour is a shape that vanishes (Booking's navy B on navy); ~equal is the logo's own backdrop.
  const lost = fills.filter((f) => contrast(f, bg) >= 1.02 && contrast(f, bg) < 1.5);
  assert.deepEqual(lost, [], `logos/merchants/${m.id}.svg: ${lost.join(", ")} nearly vanishes into its ${bg} tile`);
}

// 7. Derived bank monos print in one colour only (no gradient or brand colour left over), with ids of their own so a
// page can inline them next to the colour logo.
for (const [rel, src] of Object.entries(JSON.parse(readFileSync(join(root, "extra/sources.json"), "utf8")))) {
  if (!src.derivedFrom) continue;
  const mono = readFileSync(join(root, rel), "utf8");
  const paints = [...mono.matchAll(/(?:fill|stroke)(?:="|:\s*)([^";}]+)/g)].map((p) => p[1].trim().toLowerCase());
  const stray = paints.filter((p) => !["currentcolor", "none", "#fff", "#000"].includes(p) && !p.startsWith("url(#mono-") && !p.endsWith("-mono)"));
  assert.deepEqual(stray, [], `${rel}: paints ${stray.join(", ")} are not one-colour`);
  const colorIds = new Set([...readFileSync(join(root, src.derivedFrom), "utf8").matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const shared = [...mono.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]).filter((id) => colorIds.has(id));
  assert.deepEqual(shared, [], `${rel}: ids ${shared.join(", ")} clash with ${src.derivedFrom}`);
}

// Worker: one canonical host, and a real 404 status for paths the site doesn't have.
{
  const { default: worker } = await import(join(root, "worker/index.js"));
  const env = { ASSETS: { fetch: async () => new Response("<html></html>", { headers: { "content-type": "text/html" } }) } };
  const go = (url, init) => worker.fetch(new Request(url, init), env);
  let res = await go("https://www.atlaslogo.com/logos?q=chase");
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("location"), "https://atlaslogo.com/logos?q=chase");
  assert.equal((await go("https://www.atlaslogo.com/api/webhooks/polar", { method: "POST", body: "{}" })).status, 308);
  assert.equal((await go("https://atlaslogo.com/docs/")).status, 200);
  assert.equal((await go("https://atlaslogo.com/no-such-page")).status, 404);
  assert.equal((await go("https://atlaslogo.com/api/health")).status, 200);
}

console.log(`All JS core, ${esm.countries.length} Country Packs, 5 City Atlas sets, ${fixtures.length} statement fixtures, worker routing, and CLI tests passed.`);
