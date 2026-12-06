// Official SVG logo sync & optical normalization pipeline for AtlasLogo.
// Fetches verified official SVGs from Wikimedia Commons, VectorLogoZone, svgl.app, and Simple Icons,
// sanitizes them (removes scripts/metadata/external refs, namespaces internal IDs), frames merchants
// into uniform 128x128 optical tiles, writes bank color + mono SVGs, and logs provenance in extra/sources.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const UA = "AtlasLogoLogoSync/0.1 (https://atlaslogo.com; open-source fintech logos)";

// Remove every match of `re`, repeating until none is left, so nested leftovers like `<scr<script>ipt>` can't reassemble.
function removeAll(text, re) {
  let previous;
  do {
    previous = text;
    text = text.replace(re, "");
  } while (text !== previous);
  return text;
}

const SVG_JUNK = [
  /<\?xml[\s\S]*?\?>/gi,
  /<!DOCTYPE[\s\S]*?>/gi,
  /<!--[\s\S]*?-->/g,
  /<metadata[\s\S]*?<\/metadata[^>]*>/gi,
  /<title[\s\S]*?<\/title[^>]*>/gi,
  /<desc[\s\S]*?<\/desc[^>]*>/gi,
  /<script[\s\S]*?<\/script[^>]*>/gi,
  /<foreignObject[\s\S]*?<\/foreignObject[^>]*>/gi,
  /\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi,
  /<(v|inkscape|sodipodi|i|rdf|cc|dc|serif):[a-z0-9_-]+\b[^>]*\/>/gi,
  /<(v|inkscape|sodipodi|i|rdf|cc|dc|serif):[a-z0-9_-]+\b[\s\S]*?<\/\1:[a-z0-9_-]+>/gi,
  /\s(v|inkscape|sodipodi|i|rdf|cc|dc|serif):[a-z0-9_-]+\s*=\s*("[^"]*"|'[^']*')/gi,
];

// Sanitize raw SVG markup for safe embedding and standalone use.
function sanitizeSvg(raw) {
  let svg = raw;
  let previous;
  do {
    previous = svg;
    for (const re of SVG_JUNK) svg = removeAll(svg, re);
  } while (svg !== previous); // removing one kind can expose another, e.g. a comment hiding half a tag
  return svg.replace(/\bxlink:href=/g, "href=").trim();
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
function normalizeWordmarkSvg(raw, prefix, targetHeight = 48, recolor) {
  const { vb, inner, rootFill } = parseSvg(raw);
  const [x, y, w, h] = vb;
  if (w <= 0 || h <= 0) throw new Error(`Invalid viewBox ${vb}`);
  const aspect = w / h;
  const outW = Math.round(targetHeight * aspect);
  let namespaced = namespaceSvgIds(inner, prefix);
  // `recolor` swaps single colours, e.g. a white wordmark made for dark headers that would vanish on a light plate.
  for (const [from, to] of Object.entries(recolor ?? {})) namespaced = namespaced.replace(new RegExp(from, "gi"), to);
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
// `foreground` repaints a one-colour mark in the brand's reverse colour (e.g. white wordmark on its blue sign).
function frameColorSvgTile(raw, { background = "#FFFFFF", border = "#E2E8F0", padding = 20, prefix, foreground, recolor }) {
  const { vb, inner, rootFill } = parseSvg(raw);
  const [x, y, w, h] = vb;
  const tile = 128;
  const avail = tile - padding * 2;
  const k = Math.min(avail / w, avail / h);
  const tx = (tile - w * k) / 2 - x * k;
  const ty = (tile - h * k) / 2 - y * k;
  let namespaced = namespaceSvgIds(inner, prefix);
  // `recolor` swaps single colours, e.g. a dark letter that vanishes on the brand's own dark tile.
  for (const [from, to] of Object.entries(recolor ?? {})) {
    namespaced = namespaced.replace(new RegExp(from, "gi"), to);
  }
  if (foreground) {
    namespaced = namespaced
      .replace(/fill:\s*#[0-9a-fA-F]{3,6}/g, `fill:${foreground}`)
      .replace(/\bfill="(?!none)[^"]*"/g, `fill="${foreground}"`);
  }
  const fillAttr = rootFill ? ` fill="${foreground ?? rootFill}"` : "";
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
  const files = Object.values(fileMap);
  const out = {};
  const byTitle = new Map();
  // The Commons API answers at most 50 titles per request.
  for (let i = 0; i < files.length; i += 50) {
    const titles = files.slice(i, i + 50).map((f) => `File:${f}`).join("|");
    const api = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(titles)}&prop=imageinfo&iiprop=url&format=json`;
    const res = await fetch(api, { headers: { "User-Agent": UA } });
    const json = await res.json();
    for (const p of Object.values(json.query?.pages || {})) {
      const url = p.imageinfo?.[0]?.url;
      if (url) byTitle.set(p.title.replace(/^File:/, "").replace(/ /g, "_"), url);
    }
  }
  for (const [id, fname] of Object.entries(fileMap)) {
    const key = fname.replace(/ /g, "_");
    if (byTitle.has(key)) out[id] = byTitle.get(key);
  }
  return out;
}

// Pull one logo <svg> out of a brand's own web page: inline markup or an <img src="data:image/svg+xml,...">,
// the first whose markup contains `find`.
function findSvgInPage(html, find) {
  const page = html
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));
  const dataUris = [...page.matchAll(/data:image\/svg\+xml,([^"]+)/g)].map((m) => decodeURIComponent(m[1]));
  const svg = [...(page.match(/<svg\b[\s\S]*?<\/svg>/gi) ?? []), ...dataUris].find((s) => s.includes(find));
  if (!svg) throw new Error(`no <svg> containing ${JSON.stringify(find)}`);
  return svg.includes("xmlns=") ? svg : svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
}

// Turn `.cls-1{fill:#0066b3}` style rules into fill attributes, so the classes can't clash once several logos share a page.
function inlineClassFills(svg) {
  const fills = Object.fromEntries([...svg.matchAll(/\.([\w-]+)\s*\{\s*fill:\s*([^;}]+);?\s*\}/g)].map((m) => [m[1], m[2].trim()]));
  if (Object.keys(fills).length === 0) return svg;
  return removeAll(svg, /<style[\s\S]*?<\/style[^>]*>/gi).replace(/\bclass="([\w-]+)"/g, (m, c) => (fills[c] ? `fill="${fills[c]}"` : m));
}

async function fetchText(url) {
  let res = await fetch(url, { headers: { "User-Agent": UA } });
  // Wikimedia answers 429 to bursts; back off and retry a few times.
  for (let wait = 4000; res.status === 429 && wait <= 32000; wait *= 2) {
    await new Promise((r) => setTimeout(r, wait));
    res = await fetch(url, { headers: { "User-Agent": UA } });
  }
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
  "us-bank": "US Bank logo 2023 color.svg",
  "pnc": "PNC logo.svg",
  "ally": "Ally Financial.svg",
  "sofi": "SoFi logo.svg",
  "schwab": "Charles Schwab Corporation logo.svg",
  "hsbc": "HSBC logo (2018).svg",
  "natwest": "NatWest wordmark.svg",
  "santander": "Banco santander logo.svg",
  "credit-mutuel": "Cr\u00e9dit Mutuel 2022 logo.svg",
  "la-banque-postale": "Logo La Banque postale 2022.svg",
  "lcl": "LCL banque logo.svg",
  "postbank": "Postbank-Logo.svg",
  "dkb": "Deutsche Kreditbank AG Logo 2016.svg",
  "comdirect": "Comdirect Logo 10.2019.svg",
  "trade-republic": "Trade Republic logo 2021.svg",
  "japan-post-bank": "Japan Post Bank Logo.svg",
  "resona": "Resona Bank logo.svg",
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
  hsbc: "hsbc",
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
  booking: { url: "https://www.vectorlogo.zone/logos/booking/booking-icon.svg", bg: "#003580", recolor: { "#273b7d": "#FFFFFF" }, border: null, pad: 20, provider: "vectorlogo.zone" },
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
  fnac: { file: "Fnac_Logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 16 },
  "orange-fr": { file: "Orange_logo.svg", bg: "#FF7900", border: null, pad: 12 },
  "air-france": { file: "Air_France_Logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 12 },
  "deutsche-bahn": { file: "Deutsche_Bahn_AG-Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 16 },
  "seven-eleven": { file: "7-eleven_logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 16 },
  lawson: { file: "Lawson_logo.svg", bg: "#006CB7", fg: "#FFFFFF", border: null, pad: 14 },
  familymart: { file: "FamilyMart_logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 12 },
  uniqlo: { file: "UNIQLO_logo.svg", bg: "#ED1D24", border: null, pad: 14 },
  muji: { file: "MUJI_logo.svg", bg: "#7F0019", fg: "#FFFFFF", border: null, pad: 14 },
  rakuten: { file: "Rakuten_Global_Brand_Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  ana: { file: "All_Nippon_Airways_Logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "kroger": { file: "Kroger logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "home-depot": { file: "The Home Depot logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "best-buy": { file: "Best Buy logo 2018.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "walgreens": { file: "Walgreens 2020 primary logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "dunkin": { file: "Dunkin' logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "t-mobile": { file: "T-Mobile logo 2022.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "waitrose": { file: "Waitrose & Partners logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "marks-and-spencer": { file: "Marks & Spencer new logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "octopus-energy": { file: "Octopus Energy logo (2019).svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "leclerc": { file: "E.Leclerc logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "free": { file: "Free logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "sfr": { file: "SFR-2014-logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "bouygues-telecom": { file: "Bouygues Telecom 201x logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "edf": { file: "Logo of \u00c9lectricit\u00e9 de France (2003).svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "ratp": { file: "Logo Groupe RATP (fran\u00e7ais) 2018.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "blablacar": { file: "BlaBlaCar logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "sephora": { file: "Sephora logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "deezer": { file: "Deezer logo, 2023.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "canal-plus": { file: "Logo Canal+ 1995.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "aeon": { file: "Aeon logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "don-quijote": { file: "Don quijote logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "daiso": { file: "\u30c0\u30a4\u30bd\u30fc.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "yodobashi": { file: "\u30e8\u30c9\u30d0\u30b7\u30ab\u30e1\u30e9.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "bic-camera": { file: "Bic Camera Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "mercari": { file: "Mercari logo 2018.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "yoshinoya": { file: "Yoshinoya Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "mos-burger": { file: "MOS-Burger-Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "jr-east": { file: "JR East logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "docomo": { file: "NTT docomo (NTT blue).svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "softbank": { file: "SoftBank logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "au": { file: "Au 2012 newlogo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "microsoft": { file: "Microsoft logo (2012).svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "adobe": { file: "Adobe logo and wordmark (2017).svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "disney-plus": { file: "Disney+ logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "xbox": { file: "Xbox logo (2019).svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "nintendo": { file: "Nintendo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "temu": { file: "Temu logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "shein": { file: "Shein Logo 2017.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "subway": { file: "Subway 2016 logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "dominos": { file: "Domino's pizza logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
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
  "cash-app": { slug: "cashapp", bg: "#00C244", fg: "#FFFFFF", scale: 0.58 },
  "venmo": { slug: "venmo", bg: "#008CFF", fg: "#FFFFFF", scale: 0.58 },
  "zelle": { slug: "zelle", bg: "#6D1ED4", fg: "#FFFFFF", scale: 0.58 },
  "lyft": { slug: "lyft", bg: "#FF00BF", fg: "#FFFFFF", scale: 0.58 },
  "grubhub": { slug: "grubhub", bg: "#F63440", fg: "#FFFFFF", scale: 0.58 },
  "instacart": { slug: "instacart", bg: "#43B02A", fg: "#FFFFFF", scale: 0.58 },
  "verizon": { slug: "verizon", bg: "#CD040B", fg: "#FFFFFF", scale: 0.58 },
  "att": { slug: "atandt", bg: "#009FDB", fg: "#FFFFFF", scale: 0.58 },
  "united": { slug: "unitedairlines", bg: "#002244", fg: "#FFFFFF", scale: 0.58 },
  "american-airlines": { slug: "americanairlines", bg: "#0078D2", fg: "#FFFFFF", scale: 0.58 },
  "marriott": { slug: "marriott", bg: "#A70023", fg: "#FFFFFF", scale: 0.58 },
  "hilton": { slug: "hilton", bg: "#231F20", fg: "#FFFFFF", scale: 0.58 },
  "ticketmaster": { slug: "ticketmaster", bg: "#026CDF", fg: "#FFFFFF", scale: 0.58 },
  "zillow": { slug: "zillow", bg: "#006AFF", fg: "#FFFFFF", scale: 0.58 },
  "asda": { slug: "asda", bg: "#68A51C", fg: "#FFFFFF", scale: 0.58 },
  "morrisons": { slug: "morrisons", bg: "#007531", fg: "#FFFFFF", scale: 0.58 },
  "argos": { slug: "argos", bg: "#DA291C", fg: "#FFFFFF", scale: 0.58 },
  "just-eat": { slug: "justeat", bg: "#F36D00", fg: "#FFFFFF", scale: 0.58 },
  "bt": { slug: "bt", bg: "#6400AA", fg: "#FFFFFF", scale: 0.58 },
  "british-airways": { slug: "britishairways", bg: "#2E5C99", fg: "#FFFFFF", scale: 0.58 },
  "easyjet": { slug: "easyjet", bg: "#FF6600", fg: "#FFFFFF", scale: 0.58 },
  "auchan": { slug: "auchan", bg: "#D6180B", fg: "#FFFFFF", scale: 0.58 },
  "monoprix": { slug: "monoprix", bg: "#FB1911", fg: "#FFFFFF", scale: 0.58 },
  "leroy-merlin": { slug: "leroymerlin", bg: "#78BE20", fg: "#FFFFFF", scale: 0.58 },
  "edeka": { slug: "edeka", bg: "#1B66B3", fg: "#FFFFFF", scale: 0.58 },
  "kaufland": { slug: "kaufland", bg: "#E10915", fg: "#FFFFFF", scale: 0.58 },
  "penny": { slug: "penny", bg: "#CD1414", fg: "#FFFFFF", scale: 0.58 },
  "netto": { slug: "netto", bg: "#FFE500", fg: "#000000", scale: 0.58 },
  "dm": { slug: "dm", bg: "#002878", fg: "#FFFFFF", scale: 0.58 },
  "rossmann": { slug: "rossmann", bg: "#C3002D", fg: "#FFFFFF", scale: 0.58 },
  "mediamarkt": { slug: "mediamarkt", bg: "#DF0000", fg: "#FFFFFF", scale: 0.58 },
  "otto": { slug: "otto", bg: "#D4021D", fg: "#FFFFFF", scale: 0.58 },
  "telekom": { slug: "deutschetelekom", bg: "#E20074", fg: "#FFFFFF", scale: 0.58 },
  "vodafone": { slug: "vodafone", bg: "#E60000", fg: "#FFFFFF", scale: 0.58 },
  "jal": { slug: "japanairlines", bg: "#C00000", fg: "#FFFFFF", scale: 0.58 },
  "google": { slug: "google", bg: "#4285F4", fg: "#FFFFFF", scale: 0.58 },
  "dropbox": { slug: "dropbox", bg: "#0061FF", fg: "#FFFFFF", scale: 0.58 },
  "slack": { slug: "slack", bg: "#4A154B", fg: "#FFFFFF", scale: 0.58 },
  "zoom": { slug: "zoom", bg: "#0B5CFF", fg: "#FFFFFF", scale: 0.58 },
  "google-cloud": { slug: "googlecloud", bg: "#4285F4", fg: "#FFFFFF", scale: 0.58 },
  "digitalocean": { slug: "digitalocean", bg: "#0080FF", fg: "#FFFFFF", scale: 0.58 },
  "youtube": { slug: "youtube", bg: "#FF0000", fg: "#FFFFFF", scale: 0.58 },
  "apple-music": { slug: "applemusic", bg: "#FA243C", fg: "#FFFFFF", scale: 0.58 },
  "twitch": { slug: "twitch", bg: "#9146FF", fg: "#FFFFFF", scale: 0.58 },
  "steam": { slug: "steam", bg: "#000000", fg: "#FFFFFF", scale: 0.58 },
  "playstation": { slug: "playstation", bg: "#0070D1", fg: "#FFFFFF", scale: 0.58 },
  "ebay": { slug: "ebay", bg: "#E53238", fg: "#FFFFFF", scale: 0.58 },
  "etsy": { slug: "etsy", bg: "#F16521", fg: "#FFFFFF", scale: 0.58 },
  "shopify": { slug: "shopify", bg: "#7AB55C", fg: "#FFFFFF", scale: 0.58 },
  "aliexpress": { slug: "aliexpress", bg: "#FF4747", fg: "#FFFFFF", scale: 0.58 },
  "hm": { slug: "handm", bg: "#E50010", fg: "#FFFFFF", scale: 0.58 },
  "zara": { slug: "zara", bg: "#000000", fg: "#FFFFFF", scale: 0.58 },
  "nike": { slug: "nike", bg: "#111111", fg: "#FFFFFF", scale: 0.58 },
  "burger-king": { slug: "burgerking", bg: "#D62300", fg: "#FFFFFF", scale: 0.58 },
  "kfc": { slug: "kfc", bg: "#F40027", fg: "#FFFFFF", scale: 0.58 },
  "expedia": { slug: "expedia", bg: "#191E3B", fg: "#FFFFFF", scale: 0.58 },
  "tripadvisor": { slug: "tripadvisor", bg: "#34E0A1", fg: "#000000", scale: 0.58 },
  "ryanair": { slug: "ryanair", bg: "#073590", fg: "#FFFFFF", scale: 0.58 },
  "emirates": { slug: "emirates", bg: "#D71921", fg: "#FFFFFF", scale: 0.58 },
  "duolingo": { slug: "duolingo", bg: "#58CC02", fg: "#000000", scale: 0.58 },
  "coursera": { slug: "coursera", bg: "#0056D2", fg: "#FFFFFF", scale: 0.58 },
  "udemy": { slug: "udemy", bg: "#A435F0", fg: "#FFFFFF", scale: 0.58 },
  "patreon": { slug: "patreon", bg: "#000000", fg: "#FFFFFF", scale: 0.58 },
  "western-union": { slug: "westernunion", bg: "#FFDD00", fg: "#000000", scale: 0.58 },
  "peloton": { slug: "peloton", bg: "#181A1D", fg: "#FFFFFF", scale: 0.58 },
};

// The brand's own website, for logos no free source carries in their current form.
// `file`: the logo file the site serves. `page` + `find`: the first <svg> on that page whose markup contains `find`.
// `viewBox` crops a file drawn on a larger artboard to the logo itself.
const OFFICIAL_SITE = {
  qonto: { kind: "bank", page: "https://qonto.com/en", find: 'class="logo logo"' },
  mercury: { kind: "bank", page: "https://mercury.com", find: "<title>Mercury logo" },
  boursobank: { kind: "bank", page: "https://www.boursobank.com", find: 'viewBox="0 0 849.966 129.7"' },
  nationwide: { kind: "bank", page: "https://www.nationwide.co.uk", find: 'data-ref="full.', recolor: { 'fill="#fff"': 'fill="#1A1E5B"' } },
  halifax: { kind: "bank", page: "https://www.halifax.co.uk/", find: "HALIFAX LOGO", recolor: { "#fffffe": "#005EB8" } },
  volksbank: { kind: "bank", file: "https://www.vr.de/content/dam/vr/favicons/favicon.svg" },
  costa: { kind: "merchant", page: "https://www.costa.co.uk", find: 'aria-label="Costa Coffee"', bg: "#FFFFFF", border: "#F3E3E8", pad: 18 },
  chipotle: { kind: "merchant", file: "https://www.chipotle.com/content/experience-fragments/chipotle/us/en/xf-header/master/_jcr_content/root/container_712714414/image_411084835.coreimg.svg/1689182077517/cmg-medallion-logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 12 },
  trainline: { kind: "merchant", file: "https://static.trainlinecontent.com/content/vul/logos/trainline-mint.svg", bg: "#FFFFFF", border: "#CCF3EC", pad: 10 },
  doutor: { kind: "merchant", file: "https://www.doutor.co.jp/assets/img/home/logo_brand01.svg", viewBox: "40 65.2637 190 49.4727", bg: "#FFFFFF", border: "#EDE4DE", pad: 14 },
  // Greggs draws its wordmark in the header's text colour: white, on the brand blue.
  greggs: { kind: "merchant", page: "https://www.greggs.com/", find: 'viewBox="0 0 144 28"', recolor: { "<path ": '<path fill="#FFFFFF" ' }, bg: "#00558F", border: null, pad: 14 },
  // Answers scripted fetches with HTTP 403: the committed tile was framed from the bottle its header serves to a
  // browser, and a failed sync leaves that file alone.
  "blue-bottle": { kind: "merchant", page: "https://bluebottlecoffee.com/us/eng", find: 'viewBox="0 0 23 57"', bg: "#FFFFFF", border: "#CCEEF9", pad: 20 },
};

// ONLY=id1,id2 syncs just those ids (any kind) and leaves every other logo file untouched.
const only = process.env.ONLY ? new Set(process.env.ONLY.split(",").map((s) => s.trim())) : null;
const pick = (m) => (only ? Object.fromEntries(Object.entries(m).filter(([id]) => only.has(id))) : m);
for (const m of [WIKI_NETWORKS, VLZ_NETWORKS, WIKI_BANKS, VLZ_BANKS, SIMPLE_ICON_BANKS, COLOR_MERCHANTS, WIKI_MERCHANTS, SIMPLE_ICON_MERCHANTS, OFFICIAL_SITE]) {
  const keep = pick(m);
  for (const id of Object.keys(m)) if (!(id in keep)) delete m[id];
}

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
    const out = frameColorSvgTile(raw, { background: cfg.bg, border: cfg.border, padding: cfg.pad, prefix: `m-${id}`, recolor: cfg.recolor });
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
    const out = frameColorSvgTile(raw, { background: cfg.bg, border: cfg.border, padding: cfg.pad, prefix: `m-${id}`, foreground: cfg.fg });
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

for (const [id, cfg] of Object.entries(OFFICIAL_SITE)) {
  const url = cfg.file ?? cfg.page;
  const rel = `logos/${cfg.kind === "bank" ? "banks" : "merchants"}/${id}.svg`;
  try {
    let raw = inlineClassFills(cfg.file ? await fetchText(cfg.file) : findSvgInPage(await fetchText(cfg.page), cfg.find));
    if (cfg.viewBox) raw = raw.replace(/viewBox="[^"]*"/, `viewBox="${cfg.viewBox}"`);
    const out = cfg.kind === "bank"
      ? normalizeWordmarkSvg(raw, `bank-${id}`, 44, cfg.recolor)
      : frameColorSvgTile(raw, { background: cfg.bg, border: cfg.border, padding: cfg.pad, prefix: `m-${id}`, recolor: cfg.recolor });
    writeFileSync(join(root, rel), out);
    // Keep the entry's region/country/domain; only the provenance changes.
    sources[rel] = { ...sources[rel], kind: cfg.kind, id, status: "official", provider: "official-site", sourceUrl: url };
    synced++;
  } catch (e) { failures.push(`${cfg.kind}:${id}: ${e.message}`); }
}

writeFileSync(sourcesPath, JSON.stringify(sources, null, 2) + "\n");
console.log(`Synced ${synced} official vector logos and updated extra/sources.json.`);
if (failures.length > 0) {
  console.warn("Warnings / skipped:\n" + failures.map((f) => `  - ${f}`).join("\n"));
}

// Banks without a Simple Icons glyph get their mono file from the colour wordmark just synced.
await import("./derive-mono.mjs");
