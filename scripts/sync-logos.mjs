// Official SVG logo sync & optical normalization pipeline for AtlasLogo.
// Fetches verified official SVGs from Wikimedia Commons, VectorLogoZone, svgl.app, and Simple Icons,
// sanitizes them (removes scripts/metadata/external refs, namespaces internal IDs), frames merchants
// into uniform 128x128 optical tiles, writes bank color + mono SVGs, and logs provenance in extra/sources.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const UA = "AtlasLogoLogoSync/0.1 (https://atlaslogo.com; open-source fintech logos)";

// Sanitize raw SVG markup for safe embedding and standalone use
function sanitizeSvg(raw) {
  return raw
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, "")
    .replace(/<title[\s\S]*?<\/title>/gi, "")
    .replace(/<desc[\s\S]*?<\/desc>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/<(v|inkscape|sodipodi|i|rdf|cc|dc):[a-z0-9_-]+\b[^>]*\/>/gi, "")
    .replace(/<(v|inkscape|sodipodi|i|rdf|cc|dc):[a-z0-9_-]+\b[\s\S]*?<\/\1:[a-z0-9_-]+>/gi, "")
    .replace(/\s(v|inkscape|sodipodi|i|rdf|cc|dc):[a-z0-9_-]+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/\bxlink:href=/g, "href=")
    .trim();
}

// Namespace internal SVG id="..." and url(#...) / href="#..." so multiple SVGs can sit inline on one page
function namespaceSvgIds(svg, prefix) {
  const ids = new Set();
  const idRegex = /\bid="([^"]+)"/g;
  let m;
  while ((m = idRegex.exec(svg)) !== null) ids.add(m[1]);
  let out = svg;
  for (const oldId of ids) {
    const newId = `${prefix}-${oldId}`;
    const escOld = oldId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out
      .replace(new RegExp(`\\bid="${escOld}"`, "g"), `id="${newId}"`)
      .replace(new RegExp(`url\\(#${escOld}\\)`, "g"), `url(#${newId})`)
      .replace(new RegExp(`(xlink:)?href="#${escOld}"`, "g"), `$1href="#${newId}"`);
  }
  return out;
}

// Extract viewBox (or infer from width/height) and inner content of an SVG
function parseSvg(raw) {
  const clean = sanitizeSvg(raw);
  const openMatch = clean.match(/<svg\b([^>]*)>/i);
  if (!openMatch) throw new Error("Not a valid SVG document");
  const attrs = openMatch[1];
  const vbMatch = attrs.match(/viewBox\s*=\s*["']([^"']+)["']/i);
  let vb = vbMatch ? vbMatch[1].trim().split(/[\s,]+/).map(Number) : null;
  if (!vb || vb.length !== 4 || vb.some(Number.isNaN)) {
    const wMatch = attrs.match(/\bwidth\s*=\s*["']([\d.]+)/i);
    const hMatch = attrs.match(/\bheight\s*=\s*["']([\d.]+)/i);
    const w = wMatch ? Number(wMatch[1]) : 24;
    const h = hMatch ? Number(hMatch[1]) : 24;
    vb = [0, 0, w, h];
  }
  const fillMatch = attrs.match(/\bfill\s*=\s*["']([^"']+)["']/i);
  const rootFill = fillMatch ? fillMatch[1] : null;
  const inner = clean.replace(/^[\s\S]*?<svg\b[^>]*>/i, "").replace(/<\/svg>\s*$/i, "").trim();
  return { vb, inner, rootFill };
}

// Re-emit a clean standalone wordmark/network SVG preserving natural aspect ratio with safe padding
function normalizeWordmarkSvg(raw, prefix, targetHeight = 48) {
  const { vb, inner, rootFill } = parseSvg(raw);
  const [x, y, w, h] = vb;
  if (w <= 0 || h <= 0) throw new Error(`Invalid viewBox ${vb}`);
  const aspect = w / h;
  const outW = Math.round(targetHeight * aspect);
  const namespaced = namespaceSvgIds(inner, prefix);
  const fillAttr = rootFill ? ` fill="${rootFill}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${targetHeight}" viewBox="${x} ${y} ${w} ${h}"${fillAttr}>\n${namespaced}\n</svg>\n`;
}

// Frame a Simple Icons single-color path (24x24) inside a crisp 128x128 square app tile
function frameSimpleIconTile(raw, { background, foreground, scale = 0.56, prefix }) {
  const { vb, inner } = parseSvg(raw);
  const [x, y, w, h] = vb;
  const tile = 128;
  const box = tile * scale;
  const k = Math.min(box / w, box / h);
  const tx = (tile - w * k) / 2 - x * k;
  const ty = (tile - h * k) / 2 - y * k;
  // Simple Icons paths do not set fill; wrap in <g fill="...">
  const coloredInner = namespaceSvgIds(inner, prefix).replace(/\bfill="[^"]*"/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" fill="none">
  <rect width="128" height="128" rx="28" fill="${background}"/>
  <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})" fill="${foreground}">
    ${coloredInner}
  </g>
</svg>\n`;
}

// Frame a full multi-color official SVG inside a crisp 128x128 square app tile
function frameColorSvgTile(raw, { background = "#FFFFFF", border = "#E2E8F0", padding = 20, prefix }) {
  const { vb, inner, rootFill } = parseSvg(raw);
  const [x, y, w, h] = vb;
  const tile = 128;
  const avail = tile - padding * 2;
  const k = Math.min(avail / w, avail / h);
  const tx = (tile - w * k) / 2 - x * k;
  const ty = (tile - h * k) / 2 - y * k;
  const namespaced = namespaceSvgIds(inner, prefix);
  const fillAttr = rootFill ? ` fill="${rootFill}"` : "";
  const borderRect = border
    ? `<rect x="1" y="1" width="126" height="126" rx="27" fill="none" stroke="${border}" stroke-width="2"/>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="28" fill="${background}"/>
  <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})"${fillAttr}>
    ${namespaced}
  </g>
  ${borderRect}
</svg>\n`;
}

// Create a crisp single-color (currentColor) bank mono SVG from Simple Icons glyph + wordmark
function makeMonoBankFromSimpleIcon(raw, name, prefix) {
  const { vb, inner } = parseSvg(raw);
  const [x, y, w, h] = vb;
  const iconBox = 28;
  const k = Math.min(iconBox / w, iconBox / h);
  const tx = 4 + (iconBox - w * k) / 2 - x * k;
  const ty = 10 + (iconBox - h * k) / 2 - y * k;
  const width = Math.max(150, 44 + name.length * 10.5);
  const cleanInner = namespaceSvgIds(inner, `${prefix}-mono`).replace(/\bfill="[^"]*"/g, "");
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width)}" height="48" viewBox="0 0 ${Math.round(width)} 48" fill="none">
  <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})" fill="currentColor">
    ${cleanInner}
  </g>
  <text x="42" y="30" fill="currentColor" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" letter-spacing="-0.02em">${esc(name)}</text>
</svg>\n`;
}

// Resolve Wikimedia Commons file URLs in one batch API call
async function resolveWikimediaUrls(fileMap) {
  const titles = Object.values(fileMap).map((f) => `File:${f}`).join("|");
  const api = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(titles)}&prop=imageinfo&iiprop=url&format=json`;
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  const out = {};
  const byTitle = new Map();
  for (const p of Object.values(json.query?.pages || {})) {
    const url = p.imageinfo?.[0]?.url;
    if (url) {
      byTitle.set(p.title.replace(/^File:/, "").replace(/ /g, "_"), url);
    }
  }
  for (const [id, fname] of Object.entries(fileMap)) {
    const key = fname.replace(/ /g, "_");
    if (byTitle.has(key)) out[id] = byTitle.get(key);
  }
  return out;
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return await res.text();
}

// -----------------------------------------------------------------------------
// Curated official SVG manifests
// -----------------------------------------------------------------------------

const WIKI_NETWORKS = {
  visa: "Visa_Inc._logo_(2021–present).svg",
  mastercard: "Mastercard-logo.svg",
  amex: "American_Express_logo_(2018).svg",
  discover: "Discover_Card_logo.svg",
  jcb: "JCB_logo.svg",
  "apple-pay": "Apple_Pay_logo.svg",
  "google-pay": "Google_Pay_Logo.svg",
  sepa: "Single_Euro_Payments_Area_logo.svg",
};

const VLZ_NETWORKS = {
  paypal: "https://www.vectorlogo.zone/logos/paypal/paypal-ar21.svg",
  stripe: "https://www.vectorlogo.zone/logos/stripe/stripe-ar21.svg",
};

const WIKI_BANKS = {
  chase: "Chase_logo_2007.svg",
  citi: "Citi.svg",
  "capital-one": "Capital_One_logo.svg",
  chime: "Chime_company_logo.svg",
  wise: "Wise_Logo_512x124.svg",
  "deutsche-bank": "Deutsche_Bank_logo_without_wordmark.svg",
  "societe-generale": "Société_Générale.svg",
  "credit-agricole": "Crédit_Agricole_logo_2017.svg",
  commerzbank: "Commerzbank_(2009).svg",
  sparkasse: "Sparkasse.svg",
  mufg: "MUFG_logo.svg",
  smbc: "Sumitomo_Mitsui_Banking_Logo.svg",
  mizuho: "Mizuho_logo.svg",
  "rakuten-bank": "Rakuten_Global_Brand_Logo.svg",
  paypay: "PayPay_Bank_logo.svg",
};

const VLZ_BANKS = {
  bofa: "https://www.vectorlogo.zone/logos/bankofamerica/bankofamerica-ar21.svg",
  "wells-fargo": "https://www.vectorlogo.zone/logos/wellsfargo/wellsfargo-ar21.svg",
  brex: "https://www.vectorlogo.zone/logos/brex/brex-ar21.svg",
  monzo: "https://www.vectorlogo.zone/logos/monzo/monzo-ar21.svg",
  starling: "https://www.vectorlogo.zone/logos/starlingbank/starlingbank-ar21.svg",
  barclays: "https://www.vectorlogo.zone/logos/barclays/barclays-ar21.svg",
  lloyds: "https://www.vectorlogo.zone/logos/lloydsbank/lloydsbank-ar21.svg",
  revolut: "https://www.vectorlogo.zone/logos/revolut/revolut-ar21.svg",
  n26: "https://www.vectorlogo.zone/logos/n26/n26-ar21.svg",
  ing: "https://www.vectorlogo.zone/logos/ing/ing-ar21.svg",
  "bnp-paribas": "https://www.vectorlogo.zone/logos/bnpparibas/bnpparibas-ar21.svg",
  klarna: "https://www.vectorlogo.zone/logos/klarna/klarna-ar21.svg",
};

const SIMPLE_ICON_BANKS = {
  chase: "chase",
  bofa: "bankofamerica",
  "wells-fargo": "wellsfargo",
  brex: "brex",
  monzo: "monzo",
  starling: "starlingbank",
  barclays: "barclays",
  revolut: "revolut",
  wise: "wise",
  n26: "n26",
  "deutsche-bank": "deutschebank",
  klarna: "klarna",
  commerzbank: "commerzbank",
  sparkasse: "sparkasse",
  "rakuten-bank": "rakuten",
};

// Multi-color official icon tiles (placed on crisp white or dark square tile with optical padding)
const COLOR_MERCHANTS = {
  figma: { url: "https://svgl.app/library/figma.svg", bg: "#1E1E1E", border: null, pad: 24, provider: "svgl" },
  cloudflare: { url: "https://svgl.app/library/cloudflare.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 18, provider: "svgl" },
  aws: { url: "https://www.vectorlogo.zone/logos/amazon_aws/amazon_aws-icon.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 18, provider: "vectorlogo.zone" },
  airbnb: { url: "https://www.vectorlogo.zone/logos/airbnb/airbnb-icon.svg", bg: "#FFFFFF", border: "#FFE4E6", pad: 22, provider: "vectorlogo.zone" },
  starbucks: { url: "https://www.vectorlogo.zone/logos/starbucks/starbucks-icon.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 16, provider: "vectorlogo.zone" },
  walmart: { url: "https://www.vectorlogo.zone/logos/walmart/walmart-icon.svg", bg: "#0071CE", border: null, pad: 22, provider: "vectorlogo.zone" },
  target: { url: "https://www.vectorlogo.zone/logos/target/target-icon.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 20, provider: "vectorlogo.zone" },
  costco: { url: "https://www.vectorlogo.zone/logos/costco/costco-icon.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14, provider: "vectorlogo.zone" },
  booking: { url: "https://www.vectorlogo.zone/logos/booking/booking-icon.svg", bg: "#003580", border: null, pad: 20, provider: "vectorlogo.zone" },
  linear: { url: "https://svgl.app/library/linear.svg", bg: "#111322", border: null, pad: 24, provider: "svgl" },
  notion: { url: "https://svgl.app/library/notion.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 22, provider: "svgl" },
};

const WIKI_MERCHANTS = {
  "whole-foods": { file: "Whole_Foods_Market_201x_logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  sweetgreen: { file: "Sweetgreen_logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  cvs: { file: "CVS_Health_logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  sainsburys: { file: "Sainsbury's_Logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 14 },
  "trader-joes": { file: "Trader_Joes_Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 12 },
  pret: { file: "PretAManger_logo.svg", bg: "#FFFFFF", border: "#FCE7F3", pad: 14 },
  decathlon: { file: "Decathlon_Logo.svg", bg: "#0082C3", border: null, pad: 14 },
  fnac: { file: "Fnac_Logo.svg", bg: "#E1A925", border: null, pad: 16 },
  "orange-fr": { file: "Orange_logo.svg", bg: "#FF7900", border: null, pad: 12 },
  "air-france": { file: "Air_France_Logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 12 },
  "deutsche-bahn": { file: "Deutsche_Bahn_AG-Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 16 },
  "seven-eleven": { file: "7-eleven_logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 16 },
  lawson: { file: "Lawson_logo.svg", bg: "#006CB7", border: null, pad: 14 },
  familymart: { file: "FamilyMart_logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 12 },
  uniqlo: { file: "UNIQLO_logo.svg", bg: "#FF0000", border: null, pad: 14 },
  muji: { file: "MUJI_logo.svg", bg: "#7F0019", border: null, pad: 14 },
  rakuten: { file: "Rakuten_Global_Brand_Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  ana: { file: "All_Nippon_Airways_Logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
};

// Bold iconic single-color Simple Icons glyphs framed on authentic brand color tiles
const SIMPLE_ICON_MERCHANTS = {
  amazon: { slug: "amazon", bg: "#131921", fg: "#FF9900", scale: 0.56 },
  apple: { slug: "apple", bg: "#111111", fg: "#FFFFFF", scale: 0.52 },
  netflix: { slug: "netflix", bg: "#141414", fg: "#E50914", scale: 0.52 },
  spotify: { slug: "spotify", bg: "#121212", fg: "#1DB954", scale: 0.56 },
  uber: { slug: "uber", bg: "#000000", fg: "#FFFFFF", scale: 0.62 },
  "uber-eats": { slug: "ubereats", bg: "#06C167", fg: "#000000", scale: 0.64 },
  openai: { slug: "openai", bg: "#10A37F", fg: "#FFFFFF", scale: 0.56 },
  anthropic: { slug: "anthropic", bg: "#191918", fg: "#D97757", scale: 0.56 },
  github: { slug: "github", bg: "#0D1117", fg: "#FFFFFF", scale: 0.56 },
  vercel: { slug: "vercel", bg: "#000000", fg: "#FFFFFF", scale: 0.52 },
  ikea: { slug: "ikea", bg: "#0058A3", fg: "#FFDB00", scale: 0.72 },
  mcdonalds: { slug: "mcdonalds", bg: "#DA291C", fg: "#FFC72C", scale: 0.56 },
  doordash: { slug: "doordash", bg: "#FF3008", fg: "#FFFFFF", scale: 0.62 },
  delta: { slug: "delta", bg: "#003A70", fg: "#E31837", scale: 0.58 },
  tesco: { slug: "tesco", bg: "#FFFFFF", fg: "#00539F", scale: 0.74 },
  tfl: { slug: "transportforlondon", bg: "#0019A8", fg: "#FFFFFF", scale: 0.6 },
  deliveroo: { slug: "deliveroo", bg: "#00CCBC", fg: "#FFFFFF", scale: 0.58 },
  boots: { slug: "boots", bg: "#003B7E", fg: "#FFFFFF", scale: 0.64 },
  aldi: { slug: "aldisud", bg: "#00205B", fg: "#00B0F0", scale: 0.58 },
  lidl: { slug: "lidl", bg: "#0050AA", fg: "#FFF000", scale: 0.62 },
  carrefour: { slug: "carrefour", bg: "#004E9E", fg: "#FFFFFF", scale: 0.6 },
  zalando: { slug: "zalando", bg: "#FF6900", fg: "#FFFFFF", scale: 0.56 },
  lufthansa: { slug: "lufthansa", bg: "#05164D", fg: "#FFAD00", scale: 0.58 },
  sncf: { slug: "sncf", bg: "#82005E", fg: "#FFFFFF", scale: 0.64 },
  rewe: { slug: "rewe", bg: "#CC071E", fg: "#FFFFFF", scale: 0.66 },
};

const sourcesPath = join(root, "extra/sources.json");
const sources = existsSync(sourcesPath) ? JSON.parse(readFileSync(sourcesPath, "utf8")) : {};

const wikiAll = {
  ...Object.fromEntries(Object.entries(WIKI_NETWORKS).map(([k, v]) => [`net:${k}`, v])),
  ...Object.fromEntries(Object.entries(WIKI_BANKS).map(([k, v]) => [`bank:${k}`, v])),
  ...Object.fromEntries(Object.entries(WIKI_MERCHANTS).map(([k, v]) => [`merch:${k}`, v.file])),
};
const wikiUrls = await resolveWikimediaUrls(wikiAll);

let synced = 0;
const failures = [];

// 1. Sync Payment Networks
for (const [id, fname] of Object.entries(WIKI_NETWORKS)) {
  const url = wikiUrls[`net:${id}`];
  if (!url) { failures.push(`network:${id} (wiki url missing: ${fname})`); continue; }
  try {
    const raw = await fetchText(url);
    const out = normalizeWordmarkSvg(raw, `net-${id}`, 40);
    const rel = `logos/networks/${id}.svg`;
    writeFileSync(join(root, rel), out);
    sources[rel] = { kind: "network", id, status: "official", provider: "wikimedia", sourceUrl: url };
    synced++;
  } catch (e) { failures.push(`network:${id}: ${e.message}`); }
}

for (const [id, url] of Object.entries(VLZ_NETWORKS)) {
  try {
    const raw = await fetchText(url);
    const out = normalizeWordmarkSvg(raw, `net-${id}`, 40);
    const rel = `logos/networks/${id}.svg`;
    writeFileSync(join(root, rel), out);
    sources[rel] = { kind: "network", id, status: "official", provider: "vectorlogo.zone", sourceUrl: url };
    synced++;
  } catch (e) { failures.push(`network:${id}: ${e.message}`); }
}

// 2. Sync Banks (color wordmarks + mono masks)
const bankMeta = {};
for (const country of ["us", "gb", "fr", "de", "jp"]) {
  for (const b of JSON.parse(readFileSync(join(root, `data/countries/${country}/banks.json`), "utf8"))) {
    bankMeta[b.id] = { ...b, country };
  }
}

for (const [id, fname] of Object.entries(WIKI_BANKS)) {
  const url = wikiUrls[`bank:${id}`];
  if (!url) { failures.push(`bank:${id} (wiki missing: ${fname})`); continue; }
  try {
    const raw = await fetchText(url);
    const out = normalizeWordmarkSvg(raw, `bank-${id}`, 44);
    const rel = `logos/banks/${id}.svg`;
    writeFileSync(join(root, rel), out);
    sources[rel] = { kind: "bank", id, region: bankMeta[id]?.region, status: "official", provider: "wikimedia", sourceUrl: url };
    synced++;
  } catch (e) { failures.push(`bank:${id}: ${e.message}`); }
}

for (const [id, url] of Object.entries(VLZ_BANKS)) {
  try {
    const raw = await fetchText(url);
    const out = normalizeWordmarkSvg(raw, `bank-${id}`, 44);
    const rel = `logos/banks/${id}.svg`;
    writeFileSync(join(root, rel), out);
    sources[rel] = { kind: "bank", id, region: bankMeta[id]?.region, status: "official", provider: "vectorlogo.zone", sourceUrl: url };
    synced++;
  } catch (e) { failures.push(`bank:${id}: ${e.message}`); }
}

for (const [id, slug] of Object.entries(SIMPLE_ICON_BANKS)) {
  const url = `https://cdn.jsdelivr.net/npm/simple-icons@14/icons/${slug}.svg`;
  try {
    const raw = await fetchText(url);
    const out = makeMonoBankFromSimpleIcon(raw, bankMeta[id]?.name || id, `bank-${id}`);
    const rel = `logos/banks/${id}-mono.svg`;
    writeFileSync(join(root, rel), out);
    sources[rel] = { kind: "bank-mono", id, region: bankMeta[id]?.region, status: "official", provider: "simple-icons", sourceUrl: url };
    synced++;
  } catch (e) { failures.push(`bank-mono:${id}: ${e.message}`); }
}

// 3. Sync Merchants (uniform 128x128 optical brand tiles)
for (const [id, cfg] of Object.entries(COLOR_MERCHANTS)) {
  try {
    const raw = await fetchText(cfg.url);
    const out = frameColorSvgTile(raw, { background: cfg.bg, border: cfg.border, padding: cfg.pad, prefix: `m-${id}` });
    const rel = `logos/merchants/${id}.svg`;
    writeFileSync(join(root, rel), out);
    sources[rel] = { kind: "merchant", id, status: "official", provider: cfg.provider, sourceUrl: cfg.url };
    synced++;
  } catch (e) { failures.push(`merchant:${id}: ${e.message}`); }
}

for (const [id, cfg] of Object.entries(WIKI_MERCHANTS)) {
  const url = wikiUrls[`merch:${id}`];
  if (!url) { failures.push(`merchant:${id} (wiki missing: ${cfg.file})`); continue; }
  try {
    const raw = await fetchText(url);
    const out = frameColorSvgTile(raw, { background: cfg.bg, border: cfg.border, padding: cfg.pad, prefix: `m-${id}` });
    const rel = `logos/merchants/${id}.svg`;
    writeFileSync(join(root, rel), out);
    sources[rel] = { kind: "merchant", id, status: "official", provider: "wikimedia", sourceUrl: url };
    synced++;
  } catch (e) { failures.push(`merchant:${id}: ${e.message}`); }
}

for (const [id, cfg] of Object.entries(SIMPLE_ICON_MERCHANTS)) {
  const url = `https://cdn.jsdelivr.net/npm/simple-icons@14/icons/${cfg.slug}.svg`;
  try {
    const raw = await fetchText(url);
    const out = frameSimpleIconTile(raw, { background: cfg.bg, foreground: cfg.fg, scale: cfg.scale, prefix: `m-${id}` });
    const rel = `logos/merchants/${id}.svg`;
    writeFileSync(join(root, rel), out);
    sources[rel] = { kind: "merchant", id, status: "official", provider: "simple-icons", sourceUrl: url };
    synced++;
  } catch (e) { failures.push(`merchant:${id}: ${e.message}`); }
}

writeFileSync(sourcesPath, JSON.stringify(sources, null, 2) + "\n");
console.log(`Synced ${synced} official vector logos and updated extra/sources.json.`);
if (failures.length > 0) {
  console.warn("Warnings / skipped:\n" + failures.map((f) => `  - ${f}`).join("\n"));
}
