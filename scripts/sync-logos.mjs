// Official SVG logo sync & optical normalization pipeline for AtlasLogo.
// Fetches verified official SVGs from Wikimedia Commons, VectorLogoZone, svgl.app, and Simple Icons,
// sanitizes them (removes scripts/metadata/external refs, namespaces internal IDs), frames merchants
// into uniform 128x128 optical tiles, writes bank color + mono SVGs, and logs provenance in extra/sources.json.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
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
  // Illustrator exports declare &st0; style entities in the DOCTYPE: inline them before the DOCTYPE goes.
  // Markup-free values only, so an entity can't smuggle in a tag the junk filters below would miss.
  const entities = new Map([...raw.matchAll(/<!ENTITY\s+([\w.-]+)\s+"([^"<]*)"\s*>/g)].map((m) => [m[1], m[2]]));
  let svg = raw.replace(/<!DOCTYPE[^[>]*\[[\s\S]*?\]\s*>/i, "").replace(/&([\w.-]+);/g, (e, n) => entities.get(n) ?? e);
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
  let outRootFill = rootFill;
  for (const [from, to] of Object.entries(recolor ?? {})) {
    namespaced = namespaced.replace(new RegExp(from, "gi"), to);
    if (outRootFill) outRootFill = outRootFill.replace(new RegExp(from, "gi"), to);
  }
  const fillAttr = outRootFill ? ` fill="${outRootFill}"` : "";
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
  let outRootFill = rootFill;
  for (const [from, to] of Object.entries(recolor ?? {})) {
    namespaced = namespaced.replace(new RegExp(from, "gi"), to);
    if (outRootFill) outRootFill = outRootFill.replace(new RegExp(from, "gi"), to);
  }
  if (foreground) {
    namespaced = namespaced
      .replace(/fill:\s*#[0-9a-fA-F]{3,6}/g, `fill:${foreground}`)
      .replace(/\bfill="(?!none)[^"]*"/g, `fill="${foreground}"`);
  }
  const fillAttr = outRootFill ? ` fill="${foreground ?? outRootFill}"` : "";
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
  // Some Commons uploads are UTF-16 XML; res.text() would read them as UTF-8 garbage.
  const bytes = new Uint8Array(await res.arrayBuffer());
  const utf16 = (bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0x3c && bytes[1] === 0x00) ? "utf-16le"
    : (bytes[0] === 0xfe && bytes[1] === 0xff) || (bytes[0] === 0x00 && bytes[1] === 0x3c) ? "utf-16be" : null;
  return new TextDecoder(utf16 ?? "utf-8").decode(bytes).replace(/^﻿/, "");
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
  "google-pay": "Google Pay Logo (2020).svg",
  paypal: "PayPal 2024.svg",
  sepa: "Single_Euro_Payments_Area_logo.svg",
  unionpay: "UnionPay_logo.svg",
  "diners-club": "Diners_Club_logo.svg",
  maestro: "Maestro_2016.svg",
  girocard: "Girocard_logo.svg",
  "samsung-pay": "Samsung_Pay_Logo.svg",
};

const VLZ_NETWORKS = {
  stripe: "https://www.vectorlogo.zone/logos/stripe/stripe-ar21.svg",
  "wechat-pay": "https://www.vectorlogo.zone/logos/wechat/wechat-ar21.svg",
};

const WIKI_BANKS = {
  chase: "Chase_logo_2007.svg",
  citi: "Citi.svg",
  "capital-one": "Capital_One_logo.svg",
  chime: "Chime_company_logo.svg",
  "deutsche-bank": "Deutsche Bank-Logo.svg",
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
  "natwest": "Natwest 2014 logo.svg",
  lloyds: "Lloyds Bank 2024 wordmark.svg",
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
  icbc: "ICBC China logo.svg",
  "bank-of-communications": "Bank of Communications Logo.svg",
  "ping-an-bank": "Ping An Bank Logo.svg",
  "kb-kookmin": "KB logo.svg",
  "shinhan-bank": "Shinhan Bank Logo (ENG).svg",
  "woori-bank": "Logo of Woori Bank.svg",
  "hana-bank": "Hana Bank Logo (eng).svg",
  "nh-nonghyup": "NACF (NongHyup) Logo with wordmark.svg",
  kakaobank: "KakaoBank logo.svg",
  toss: "Toss-logo.svg",
  ibk: "Industrial Bank of Korea Logo.svg",
  "hdfc-bank": "HDFC Bank Logo.svg",
  "icici-bank": "ICICI Bank Logo.svg",
  sbi: "State Bank of India.svg",
  "axis-bank": "AXISBank Logo.svg",
  pnb: "Punjab National Bank new logo.svg",
  td: "Toronto-Dominion Bank logo.svg",
  scotiabank: "Scotiabank logo.svg",
  bmo: "BMO Logo.svg",
  desjardins: "Desjardins Group logo.svg",
  tangerine: "Tangerine Bank logo 2026.svg",
  "eq-bank": "Logo of EQ Bank.svg",
  commbank: "Commonwealth Bank Logo.svg",
  westpac: "Westpac logo.svg",
  anz: "ANZ-Logo-2009.svg",
  macquarie: "Macquarie Logo.svg",
  ocbc: "Logo-ocbc.svg",
  uob: "UOB Logo (2022).svg",
  "standard-chartered": "Standard Chartered (2021).svg",
  "intesa-sanpaolo": "Intesa Sanpaolo - logo (Italy, 2007-).svg",
  unicredit: "Unicredit logo.svg",
  "poste-italiane": "Logo Poste Italiane (senza sfondo).svg",
  fineco: "FinecoBank Logo.svg",
  "banca-mediolanum": "Banca Mediolanum logo.svg",
  bper: "BPER Banca Logo.svg",
  "abn-amro": "ABN AMRO logo.svg",
  rabobank: "Rabobank text logo.svg",
  triodos: "Triodos Bank Logo 2026.svg",
  knab: "Knab logo.svg",
  postfinance: "Logo PostFinance.svg",
  "raiffeisen-schweiz": "Raiffeisen Schweiz Logo.svg",
  zkb: "Logo Zürcher Kantonalbank.svg",
  itau: "Itaú Unibanco logo 2023.svg",
  bradesco: "Banco Bradesco logo.svg",
  "banco-do-brasil": "Banco do Brasil Logo.svg",
  "caixa-economica-federal": "Caixa Econômica Federal logo 2026.svg",
  "banco-inter": "Logo do banco Inter (2023).svg",
  "c6-bank": "Logo C6 Bank.svg",
  "bbva-mexico": "BBVA logo 2025.svg",
  banorte: "Logo de Banorte.svg",
  banamex: "Logo de Banamex.svg",
  "banco-azteca": "Logo de Banco Azteca.svg",
  bancoppel: "Logo de BanCoppel.svg",
  inbursa: "Logo de Inbursa.svg",
  caixabank: "Logo CaixaBank.svg",
  bbva: "BBVA logo 2025.svg",
  "banco-sabadell": "Banco-Sabadell-Logo.svg",
  bankinter: "Bankinter.svg",
  unicaja: "Logo Unicaja.svg",
  abanca: "Abanca logo.svg",
  "first-abu-dhabi-bank": "First Abu Dhabi Bank Logo.svg",
  adcb: "Abu Dhabi Commercial Bank logo.svg",
  "al-rajhi-bank": "Al Rajhi Bank Logo.svg",
  snb: "Saudi National Bank Logo.svg",
  "riyad-bank": "Riyad Bank logo.svg",
  sab: "SAB logo (since 2023).svg",
  "alinma-bank": "Alinma Bank logo.svg",
  "bank-albilad": "Bank Albilad logo.svg",
  anb: "Anb new logo.svg",
  "ziraat-bankasi": "Ziraat Bankası logo.svg",
  "is-bankasi": "Türkiye İş Bankası logo.svg",
  akbank: "Akbank logo 2025.svg",
  vakifbank: "Vakıfbank logo.svg",
  halkbank: "Halkbank logo.svg",
  enpara: "Enpara.com Logo.svg",
  "pko-bp": "PKO Bank Polski logo.svg",
  "bank-pekao": "Bank Pekao SA Logo (2017).svg",
  "santander-pl": "Banco santander logo.svg",
  mbank: "Mbank logo.svg",
  "bank-millennium": "Bank Millenium.svg",
  "alior-bank": "Alior Bank logo.svg",
  "bnp-paribas-pl": "BNP Paribas logo.svg",
  seb: "SEB Logo.svg",
  handelsbanken: "Handelsbanken logo.svg",
  nordea: "Nordea logo.svg",
  lansforsakringar: "Länsförsäkringar logo.svg",
  skandia: "Skandia 2009 logo.svg",
  "ica-banken": "ICA Banken logo.svg",
  bca: "Bank Central Asia.svg",
  "bank-mandiri": "Bank Mandiri logo 2016.svg",
  bri: "BANK BRI logo.svg",
  bni: "Bank Negara Indonesia logo (2004).svg",
  "cimb-niaga": "CIMB Niaga logo.svg",
  bsi: "Bank Syariah Indonesia.svg",
  "bank-jago": "Logo-jago.svg",
  "seabank-id": "SeaBank.svg",
  kasikornbank: "Kasikornbank Logo.svg",
  scb: "Siam Commercial Bank Logo.svg",
  "bangkok-bank": "Bangkok Bank 2023 (English version).svg",
  krungsri: "Krungsri Logo.svg",
  ttb: "TTB Logo.svg",
  vietcombank: "Vietcombank logo fixed.svg",
  bidv: "Logo Bidv mới.svg",
  vpbank: "VPBank logo.svg",
  acb: "Asia Commercial Bank logo.svg",
  tpbank: "Logo TPBank.svg",
  sacombank: "Sacomb.svg",
  "cathay-united-bank": "Cathay United Bank logo.svg",
  "esun-bank": "E.SUN Bank.svg",
  "bank-of-taiwan": "Bank of Taiwan Seal.svg",
  "bank-sinopac": "Bank SinoPac logo 20121103.svg",
  "hsbc-hk": "HSBC logo (2018).svg",
  bochk: "Bank of China Holdings Logo.svg",
  "standard-chartered-hk": "Standard Chartered (2021).svg",
  bea: "Bank of East Asia Logo.svg",
  "za-bank": "ZA Bank logo.svg",
  "mox-bank": "Mox logo.svg",
  bunq: "Bunq (bank) company logo 2017.svg",
  nubank: "Nubank logo 2021.svg",
  "stc-bank": "STC-01.svg",
};

const VLZ_BANKS = {
  bofa: "https://www.vectorlogo.zone/logos/bankofamerica/bankofamerica-ar21.svg",
  "wells-fargo": "https://www.vectorlogo.zone/logos/wellsfargo/wellsfargo-ar21.svg",
  brex: "https://www.vectorlogo.zone/logos/brex/brex-ar21.svg",
  monzo: "https://www.vectorlogo.zone/logos/monzo/monzo-ar21.svg",
  starling: "https://www.vectorlogo.zone/logos/starlingbank/starlingbank-ar21.svg",
  barclays: "https://www.vectorlogo.zone/logos/barclays/barclays-ar21.svg",
  revolut: "https://www.vectorlogo.zone/logos/revolut/revolut-ar21.svg",
  n26: "https://www.vectorlogo.zone/logos/n26/n26-ar21.svg",
  ing: "https://www.vectorlogo.zone/logos/ing/ing-ar21.svg",
  "ing-pl": "https://www.vectorlogo.zone/logos/ing/ing-ar21.svg",
  "bnp-paribas": "https://www.vectorlogo.zone/logos/bnpparibas/bnpparibas-ar21.svg",
  klarna: "https://www.vectorlogo.zone/logos/klarna/klarna-ar21.svg",
  ubs: "https://www.vectorlogo.zone/logos/ubs/ubs-ar21.svg",
  nab: "https://www.vectorlogo.zone/logos/nabcomau/nabcomau-ar21.svg",
  rbc: "https://www.vectorlogo.zone/logos/rbcroyalbank/rbcroyalbank-ar21.svg",
  cibc: "https://www.vectorlogo.zone/logos/cibc/cibc-official.svg",
  dbs: "https://www.vectorlogo.zone/logos/dbscomsg/dbscomsg-ar21.svg",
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
  bunq: "bunq",
  nubank: "nubank",
  "mercado-pago": "mercadopago",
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
  "grok": { url: "https://svgl.app/library/grok-light.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "windsurf": { url: "https://svgl.app/library/windsurf-light.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "lovable": { url: "https://svgl.app/library/lovable.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "suno": { url: "https://svgl.app/library/suno.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "runway": { url: "https://svgl.app/library/runway.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "groq": { url: "https://svgl.app/library/groq.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "cohere": { url: "https://svgl.app/library/cohere.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "together-ai": { url: "https://svgl.app/library/togetherai_light.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "openrouter": { url: "https://svgl.app/library/openrouter_light.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "midjourney": { url: "https://svgl.app/library/midjourney.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "metamask": { url: "https://svgl.app/library/metamask.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "workos": { url: "https://svgl.app/library/workos.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "mintlify": { url: "https://svgl.app/library/mintlify.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "inngest": { url: "https://svgl.app/library/inngest-light.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "axiom-cloud": { url: "https://svgl.app/library/axiom-light.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "whop": { url: "https://svgl.app/library/whop.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "zen-browser": { url: "https://svgl.app/library/zen-browser-light.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
  "opera-browser": { url: "https://svgl.app/library/opera.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20, provider: "svgl" },
};

const WIKI_MERCHANTS = {
  "whole-foods": { file: "Whole_Foods_Market_201x_logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  sweetgreen: { file: "Sweetgreen_logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  cvs: { file: "CVS_Health_logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  sainsburys: { file: "Sainsbury's_Logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 14 },
  "trader-joes": { file: "Trader_Joes_Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 12 },
  pret: { file: "PretAManger_logo.svg", bg: "#FFFFFF", border: "#FCE7F3", pad: 14 },
  decathlon: { file: "Decathlon - logo (France, 2024).svg", bg: "#FFFFFF", border: "#E0E7FF", pad: 12 },
  fnac: { file: "Fnac_Logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 16 },
  "orange-fr": { file: "Orange_logo.svg", bg: "#FF7900", border: null, pad: 12 },
  "air-france": { file: "Air_France_Logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 12 },
  "deutsche-bahn": { file: "Deutsche_Bahn_AG-Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 16 },
  "seven-eleven": { file: "7-eleven_logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 16 },
  lawson: { file: "Lawson_logo.svg", bg: "#006CB7", fg: "#FFFFFF", border: null, pad: 14 },
  familymart: { file: "FamilyMart Logo (2016-).svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 12 },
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
  lego: { file: "LEGO logo.svg", bg: "#E3000B", border: null, pad: 12 },
  asos: { file: "Asos.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20 },
  primark: { file: "Primark Logo 2024.svg", bg: "#FFFFFF", border: "#E0F2FE", pad: 14 },
  "pizza-hut": { file: "Pizza Hut 2025.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 16 },
  wendys: { file: "Wendy's logo 2012.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "five-guys": { file: "Five Guys logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 12 },
  "free-now": { file: "Freenow 2025 logo.svg", bg: "#FFFFFF", border: "#FFE4E6", pad: 12 },
  lime: { file: "Lime Logos-wiki-01.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 12 },
  flixbus: { file: "Flixbus 201x logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 12 },
  hulu: { file: "Hulu_logo_(2018).svg", bg: "#000000", border: null, pad: 16 },
  linkedin: { file: "LinkedIn_2021.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  agoda: { file: "Agoda Logo 2022.svg", bg: "#FFFFFF", border: "#E5E7EB", pad: 14 },
  skyscanner: { file: "Skyscanner Logo LockupHorizontal SkyBlue RGB.svg", viewBox: "-362.3 20.3 1815.8 294", bg: "#FFFFFF", border: "#DBEAFE", pad: 16 },
  kayak: { file: "Kayak Logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 14 },
  hertz: { file: "Hertz-Logo.svg", bg: "#FFFFFF", border: "#FEF9C3", pad: 16 },
  sixt: { file: "Sixt Logo 2023.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 16 },
  ihg: { file: "IHG Hotels & Resorts logo.svg", bg: "#FFFFFF", border: "#E5E7EB", pad: 18 },
  hyatt: { file: "Hyatt Logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  esso: { file: "Esso textlogo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 16 },
  exxon: { file: "Exxon logo 2016.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 16 },
  chevron: { file: "Chevron Logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  didi: { file: "DiDi Logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 16 },
  mixue: { file: "Mixue Ice Cream & Tea wordmark.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 16 },
  "china-railway": { file: "China Railways.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 18 },
  coupang: { file: "Coupang logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "kakao-t": { file: "Kakao T logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  cu: { file: "CU BI (2017).svg", bg: "#FFFFFF", border: "#F3E8FF", pad: 16 },
  gs25: { file: "GS25 bi (2019).svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "olive-young": { file: "Olive Young Logo.svg", bg: "#FFFFFF", border: "#ECFCCB", pad: 14 },
  emart: { file: "Emart Logo.svg", bg: "#FFFFFF", border: "#FEF3C7", pad: 14 },
  "korean-air": { file: "Korean Air 2025.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 12 },
  korail: { file: "Korail logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "sk-telecom": { file: "SK Telecom Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  kt: { file: "KT Corp 2D logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 20 },
  "paris-baguette": { file: "Paris Baguette logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 12 },
  ola: { file: "Ola Cabs logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 16 },
  myntra: { file: "65c5da9f878952603e370d03 Myntra-Logo 1.svg", bg: "#FFFFFF", border: "#FCE7F3", pad: 14 },
  blinkit: { file: "Blinkit-yellow-rounded.svg", bg: "#FFFFFF", border: "#FEF3C7", pad: 12 },
  makemytrip: { file: "Makemytrip logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "tim-hortons": { file: "Tim Hortons logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "shoppers-drug-mart": { file: "Shoppers-Drug-Mart-Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 12 },
  "canadian-tire": { file: "Canadian Tire logo 2022 horizontal.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 12 },
  sobeys: { file: "Sobeys Corporate Logo 2024.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  dollarama: { file: "Dollarama logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 12 },
  "petro-canada": { file: "Petro-Canada logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 16 },
  rogers: { file: "Rogers logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "bell-canada": { file: "Bell logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 18 },
  telus: { file: "Telus-Logo.svg", bg: "#FFFFFF", border: "#EDE9FE", pad: 14 },
  westjet: { file: "WestJetLogo2018.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  skipthedishes: { file: "Skip Canada logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 16 },
  lcbo: { file: "Liquor Control Board of Ontario logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 16 },
  coles: { file: "Coles logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 16 },
  "kmart-au": { file: "Kmart Australia logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  telstra: { file: "Telstra logo (horizontal variant).svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  optus: { file: "Optus logo.svg", bg: "#FFFFFF", border: "#CCFBF1", pad: 16 },
  myer: { file: "Myer Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 18 },
  watsons: { file: "Watsons logotype.svg", bg: "#FFFFFF", border: "#CCFBF1", pad: 14 },
  singtel: { file: "Singtel logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 16 },
  lazada: { file: "Lazada (2019).svg", bg: "#FFFFFF", border: "#E0E7FF", pad: 16 },
  comfortdelgro: { file: "ComfortDelGro 2025 Logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  esselunga: { file: "LOGO ESSE.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 16 },
  "coop-italia": { file: "Coop Italia logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  eurospin: { file: "Eurospin New Logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  trenitalia: { file: "Trenitalia logo.svg", bg: "#FFFFFF", border: "#CCFBF1", pad: 14 },
  italo: { file: "Italo Treno Logo.svg", bg: "#FFFFFF", border: "#FFE4E6", pad: 16 },
  "ita-airways": { file: "ITA Airways Logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 16 },
  autostrade: { file: "Autostrade per l'Italia logo 2024.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  tim: { file: "TIM logo (2016-present).svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 16 },
  windtre: { file: "Wind Tre logo 2020.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 14 },
  "albert-heijn": { file: "Albert Heijn Logo.svg", bg: "#FFFFFF", border: "#E0F2FE", pad: 16 },
  jumbo: { file: "Logo of Jumbo Supermarkten (2010).svg", bg: "#FFFFFF", border: "#FEF3C7", pad: 14 },
  ns: { file: "Nederlandse Spoorwegen logo.svg", bg: "#FFC917", border: "#FEF3C7", pad: 16 },
  gvb: { file: "Logo GVB.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 16 },
  kruidvat: { file: "Kruidvat logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  etos: { file: "Etos logo.svg", bg: "#FFFFFF", border: "#E5E7EB", pad: 16 },
  hema: { file: "HEMA Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 12 },
  bol: { file: "Logo of Bol (2025).svg", bg: "#FFFFFF", border: "#E0E7FF", pad: 16 },
  coolblue: { file: "Coolblue Logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 12 },
  kpn: { file: "KPN-logo-2023.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  transavia: { file: "Transavia 2025 logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 16 },
  migros: { file: "MiGROS Logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 16 },
  "coop-ch": { file: "Coop.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 16 },
  denner: { file: "Denner-Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  volg: { file: "Volg-Logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  sbb: { file: "SBB CFF FFS logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 16 },
  postauto: { file: "Logo PostAuto.svg", bg: "#FFFFFF", border: "#FEF3C7", pad: 14 },
  swiss: { file: "Swiss International Air Lines Logo 2011.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 16 },
  swisscom: { file: "Swisscom Logo 2025.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "mercado-livre": { file: "Mercado Livre wordmark (Portuguese version).svg", bg: "#FFFFFF", border: "#FEF9C3", pad: 14 },
  assai: { file: "Assaí Atacadista logo 2024.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  magalu: { file: "Magalu (2019).svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "casas-bahia": { file: "Casas Bahia logo 2020.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  drogasil: { file: "Logotipo da Drogasil (2024).svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  petrobras: { file: "Petrobras horizontal logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  latam: { file: "Latam-logo -v (Indigo).svg", bg: "#FFFFFF", border: "#E0E7FF", pad: 14 },
  gol: { file: "Gol Linhas Aéreas Inteligentes logo (2015, without the slogan).svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 14 },
  azul: { file: "Logo da Azul Linhas Aéreas Brasileiras.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  oxxo: { file: "Oxxo Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "bodega-aurrera": { file: "Logo Bodega Aurrera 1.svg", bg: "#FFFFFF", border: "#FEF9C3", pad: 18 },
  liverpool: { file: "Liverpool logo.svg", bg: "#FFFFFF", border: "#FCE7F3", pad: 14 },
  coppel: { file: "Coppel 2025.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  pemex: { file: "Logo Petróleos Mexicanos.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  telcel: { file: "Telcel logo 2022.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  volaris: { file: "Logo Volaris.svg", bg: "#FFFFFF", border: "#F3E8FF", pad: 14 },
  rappi: { file: "Rappi logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 14 },
  mercadona: { file: "Mercadona.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  "el-corte-ingles": { file: "Logo Corte Inglés.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  eroski: { file: "Eroski logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  repsol: { file: "Repsol 2025.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 14 },
  moeve: { file: "Moeve logo.svg", bg: "#FFFFFF", border: "#E0F2FE", pad: 14 },
  vueling: { file: "Logo Vueling.svg", bg: "#FFFFFF", border: "#FEF9C3", pad: 14 },
  renfe: { file: "Logotipo - Renfe Operadora.svg", bg: "#FFFFFF", border: "#F3E8FF", pad: 14 },
  cabify: { file: "Cabify logo.svg", bg: "#FFFFFF", border: "#EDE9FE", pad: 14 },
  talabat: { file: "Talabat logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 14 },
  careem: { file: "Careem Logo.svg", bg: "#FFFFFF", border: "#D1FAE5", pad: 14 },
  noon: { file: "Noon Website Logo.svg", bg: "#FFFFFF", border: "#FEF08A", pad: 14 },
  "e-and": { file: "Eand Logo EN.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  enoc: { file: "ENOC DL logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "etihad-airways": { file: "Etihad-airways-logo.svg", bg: "#FFFFFF", border: "#FEF3C7", pad: 14 },
  stc: { file: "STC-01.svg", bg: "#FFFFFF", border: "#EDE9FE", pad: 14 },
  mobily: { file: "Mobily Logo.svg", bg: "#FFFFFF", border: "#E0F2FE", pad: 14 },
  "zain-ksa": { file: "Zain (Unternehmen) logo.svg", bg: "#FFFFFF", border: "#E5E7EB", pad: 14 },
  panda: { file: "Panda Retail Company Logo.svg", bg: "#FFFFFF", border: "#D1FAE5", pad: 14 },
  hungerstation: { file: "Hunger station logo 2024.svg", bg: "#FFFFFF", border: "#FEF08A", pad: 14 },
  jahez: { file: "جاهز - Jahez.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  flynas: { file: "Flynas Logo.svg", bg: "#FFFFFF", border: "#CCFBF1", pad: 14 },
  sasco: { file: "SASCO Logo.svg", bg: "#FFFFFF", border: "#CCFBF1", pad: 14 },
  "migros-tr": { file: "MiGROS Logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 14 },
  bim: { file: "Bim (company) logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  a101: { file: "A101 logo.svg", bg: "#FFFFFF", border: "#CFFAFE", pad: 14 },
  "sok-market": { file: "ŞOK Market logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  trendyol: { file: "Trendyol logo.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 14 },
  hepsiburada: { file: "Hepsiburada logo official.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 14 },
  getir: { file: "Getir wordmark.svg", bg: "#5D3EBC", border: "#4C2FA3", pad: 14 },
  yemeksepeti: { file: "Yemeksepeti logo.svg", bg: "#FFFFFF", border: "#FFE4E6", pad: 14 },
  "turk-telekom": { file: "Türk Telekom logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  opet: { file: "Opet logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  orlen: { file: "Orlen wordmark logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  inpost: { file: "InPost logo.svg", bg: "#FFFFFF", border: "#FEF08A", pad: 14 },
  "play-pl": { file: "Play logo.svg", bg: "#FFFFFF", border: "#F3E8FF", pad: 14 },
  "plus-pl": { file: "Plus Logo.svg", bg: "#FFFFFF", border: "#D1FAE5", pad: 14 },
  "pkp-intercity": { file: "PKP Intercity logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  empik: { file: "Empik.svg", bg: "#FFFFFF", border: "#E5E7EB", pad: 14 },
  pepco: { file: "Pepco logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  ica: { file: "ICA logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "coop-se": { file: "Coop logo.svg", bg: "#FFFFFF", border: "#D1FAE5", pad: 14 },
  systembolaget: { file: "Systembolaget logo (new).svg", bg: "#FFFFFF", border: "#D1FAE5", pad: 14 },
  pressbyran: { file: "Pressbyrån logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  sj: { file: "SJ (rail operator) logo.svg", bg: "#FFFFFF", border: "#E5E7EB", pad: 14 },
  "sl-stockholm": { file: "SL logo.svg", bg: "#FFFFFF", border: "#E0F2FE", pad: 14 },
  sas: { file: "Scandinavian Airlines logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  telia: { file: "Telia logo 2022.svg", bg: "#FFFFFF", border: "#F3E8FF", pad: 14 },
  preem: { file: "Preem wordmark.svg", bg: "#FFFFFF", border: "#D1FAE5", pad: 14 },
  "max-burgers": { file: "Max (Restaurant) logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  foodora: { file: "Foodora 2023 logo.svg", bg: "#FFFFFF", border: "#FCE7F3", pad: 14 },
  elgiganten: { file: "Elgiganten logo.svg", bg: "#FFFFFF", border: "#D1FAE5", pad: 14 },
  indomaret: { file: "Indomaret.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  alfamart: { file: "Alfamart logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  tokopedia: { file: "Tokopedia.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  pertamina: { file: "Pertamina Logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  telkomsel: { file: "Telkomsel (2026).svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "kopi-kenangan": { file: "Kopi Kenangan.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  bluebird: { file: "Bluebird Group primary logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  pln: { file: "Logo PLN.svg", bg: "#FFFFFF", border: "#E0F2FE", pad: 14 },
  lotuss: { file: "Lotus's Logo.svg", bg: "#FFFFFF", border: "#CCFBF1", pad: 14 },
  "big-c": { file: "BigCLogo2022.svg", bg: "#FFFFFF", border: "#ECFCCB", pad: 14 },
  "tops-th": { file: "Tops Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "ptt-station": { file: "PTT-01.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "mrt-bangkok": { file: "MRT (Bangkok) logo with name.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  ais: { file: "Advanced Info Service logo.svg", bg: "#FFFFFF", border: "#ECFCCB", pad: 14 },
  "true-th": { file: "True Corporation (Thailand).svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "central-retail": { file: "Central Retail Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "thai-airways": { file: "Thai Airways logo.svg", bg: "#FFFFFF", border: "#F3E8FF", pad: 14 },
  "mk-restaurants": { file: "MK Restaurant Logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "xanh-sm": { file: "Green SM logo.svg", bg: "#FFFFFF", border: "#CFFAFE", pad: 14 },
  "fpt-telecom": { file: "FPT logo 2010.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  viettel: { file: "Viettel logo 2021.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  mobifone: { file: "MobiFone logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  petrolimex: { file: "Logo of Petrolimex.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "vietjet-air": { file: "VietJet Air logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "highlands-coffee": { file: "Highlands Coffee 5G.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  evn: { file: "Vietnam Electricity full textlogo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "momo-tw": { file: "Momo Logo.svg", bg: "#FFFFFF", border: "#FCE7F3", pad: 14 },
  pchome: { file: "PChome Online logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "cpc-taiwan": { file: "CPC Corporation, Taiwan Seal.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "chunghwa-telecom": { file: "Chunghwa Telecom.svg", viewBox: "-53.3 0 306.5 100", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "eva-air": { file: "Logo EVA Air 02.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  taipower: { file: "Taiwan Power Company wordmark.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  wellcome: { file: "Wellcome Supermarket.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  hktvmall: { file: "HKTV logo.svg", bg: "#FFFFFF", border: "#DCFCE7", pad: 14 },
  "cathay-pacific": { file: "Cathay Pacific Ltd. logo.svg", bg: "#FFFFFF", border: "#CCFBF1", pad: 14 },
  towngas: { file: "Towngas Logo CN.svg", bg: "#FFFFFF", border: "#E0F2FE", pad: 14 },
  mannings: { file: "Mannings logo 2013.svg", bg: "#FFFFFF", border: "#FFEDD5", pad: 14 },
  smartone: { file: "SmarTone logo.svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  hkt: { file: "HKT Logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  "clp-power": { file: "CLP logo.svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  totalenergies: { file: "TotalEnergies wordmark (2021-present).svg", bg: "#FFFFFF", border: "#FEE2E2", pad: 14 },
  "99app": { file: "Logotipo da 99.svg", bg: "#FFFFFF", border: "#FEF08A", pad: 14 },
  blibli: { file: "Blibli (2023).svg", bg: "#FFFFFF", border: "#DBEAFE", pad: 14 },
  loblaws: { file: "Loblaw Companies Limited logo EN.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "lowes": { file: "Lowes Companies Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "axa": { file: "AXA Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "home-depot": { file: "The Home Depot logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "bizum": { file: "Bizum.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "allianz": { file: "Allianz.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "hornbach": { file: "Hornbach Logo black.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "interac": { file: "InteracLogo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "swish": { file: "Swish logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "bandq": { file: "B&Q company logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "funda": { file: "Funda logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "ovo": { file: "Logo ovo purple.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "dana": { file: "Logo dana blue.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "krispy-kreme": { file: "Krispy Kreme logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "tim-hortons": { file: "Tim Hortons Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "cvs": { file: "CVS Pharmacy Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "lavazza": { file: "Lavazza - logo (Italy, 1995).svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "tchibo": { file: "Tchibo Logo Kachel Ohne Schutzzone 2009.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "panera-bread": { file: "Panera Bread wordmark.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "sephora": { file: "Sephora logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "capcom": { file: "Capcom logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "best-buy": { file: "Best Buy Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "subway": { file: "Subway 2016 logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "dominos": { file: "Dominos pizza logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "fnac": { file: "Fnac Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "cinepolis": { file: "Cinépolis logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "air-france": { file: "Air France Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "deezer": { file: "Deezer logo, 2023.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "tokopedia": { file: "Tokopedia.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "sas": { file: "Scandinavian Airlines logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "swiss-air": { file: "Swiss International Air Lines Logo 2011.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "europcar": { file: "Europcar-Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "specsavers": { file: "Specsavers logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "superdrug": { file: "Superdrug logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "doctolib": { file: "Doctolib Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "shake-shack": { file: "Shake Shack logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "popeyes": { file: "Logo of Popeyes Louisiana Kitchen.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "baskin-robbins": { file: "Baskin-Robbins logo 2022.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "jollibee": { file: "Jollibee Foods Corporation logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "nandos": { file: "Nando's wordmark.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "nespresso": { file: "Nespresso logo (monogram + wordmark).svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "dairy-queen": { file: "Dairy Queen logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "nitori": { file: "NITORI Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "obi": { file: "OBI-Logo-2026.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "jysk": { file: "Jysk logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "caffe-nero": { file: "Caffè Nero Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "peets-coffee": { file: "Peet's Coffee logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "fidelity": { file: "Logo Fidelity 2011-09-12.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "ace-hardware": { file: "Ace Hardware Logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "aia": { file: "AIA wordmark logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "manulife": { file: "Manulife logo (2018).svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "satispay": { file: "Logo di Satispay.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "twint": { file: "Twint.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "skrill": { file: "Skrill logo 2025.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "asiana-airlines": { file: "Asiana Airlines logo in Korean.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "avis": { file: "AVIS logo 2012.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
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
  adidas: { slug: "adidas", bg: "#000000", fg: "#FFFFFF", scale: 0.6 },
  samsung: { slug: "samsung", bg: "#1428A0", fg: "#FFFFFF", scale: 0.64 },
  sony: { slug: "sony", bg: "#000000", fg: "#FFFFFF", scale: 0.64 },
  puma: { slug: "puma", bg: "#000000", fg: "#FFFFFF", scale: 0.6 },
  vinted: { slug: "vinted", bg: "#007782", fg: "#FFFFFF", scale: 0.56 },
  "taco-bell": { slug: "tacobell", bg: "#38096C", fg: "#FFFFFF", scale: 0.6 },
  glovo: { slug: "glovo", bg: "#00A082", fg: "#FFFFFF", scale: 0.58 },
  "prime-video": { slug: "primevideo", bg: "#1F2E3E", fg: "#FFFFFF", scale: 0.6 },
  audible: { slug: "audible", bg: "#F8991C", fg: "#000000", scale: 0.62 },
  "paramount-plus": { slug: "paramountplus", bg: "#0064FF", fg: "#FFFFFF", scale: 0.62 },
  crunchyroll: { slug: "crunchyroll", bg: "#FF5E00", fg: "#000000", scale: 0.6 },
  dazn: { slug: "dazn", bg: "#F8F8F5", fg: "#0C161C", scale: 0.6 },
  meta: { slug: "meta", bg: "#0467DF", fg: "#FFFFFF", scale: 0.6 },
  x: { slug: "x", bg: "#000000", fg: "#FFFFFF", scale: 0.5 },
  tiktok: { slug: "tiktok", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  discord: { slug: "discord", bg: "#5865F2", fg: "#FFFFFF", scale: 0.6 },
  canva: { slug: "canva", bg: "#7D2AE8", fg: "#FFFFFF", scale: 0.6 },
  atlassian: { slug: "atlassian", bg: "#0052CC", fg: "#FFFFFF", scale: 0.6 },
  godaddy: { slug: "godaddy", bg: "#111111", fg: "#1BDBDB", scale: 0.6 },
  squarespace: { slug: "squarespace", bg: "#000000", fg: "#FFFFFF", scale: 0.6 },
  wix: { slug: "wix", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  namecheap: { slug: "namecheap", bg: "#DE3723", fg: "#FFFFFF", scale: 0.6 },
  tinder: { slug: "tinder", bg: "#FD267A", fg: "#FFFFFF", scale: 0.6 },
  grammarly: { slug: "grammarly", bg: "#027E6F", fg: "#FFFFFF", scale: 0.6 },
  nordvpn: { slug: "nordvpn", bg: "#4687FF", fg: "#FFFFFF", scale: 0.6 },
  expressvpn: { slug: "expressvpn", bg: "#DA3940", fg: "#FFFFFF", scale: 0.6 },
  "1password": { slug: "1password", bg: "#3B66BC", fg: "#FFFFFF", scale: 0.6 },
  "google-play": { slug: "googleplay", bg: "#414141", fg: "#FFFFFF", scale: 0.56 },
  "epic-games": { slug: "epicgames", bg: "#313131", fg: "#FFFFFF", scale: 0.56 },
  roblox: { slug: "roblox", bg: "#000000", fg: "#FFFFFF", scale: 0.6 },
  "riot-games": { slug: "riotgames", bg: "#EB0029", fg: "#FFFFFF", scale: 0.6 },
  ea: { slug: "ea", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  ubisoft: { slug: "ubisoft", bg: "#000000", fg: "#FFFFFF", scale: 0.58 },
  "battle-net": { slug: "battledotnet", bg: "#0E1015", fg: "#148EFF", scale: 0.6 },
  "hotels-com": { slug: "hotelsdotcom", bg: "#EF3346", fg: "#FFFFFF", scale: 0.58 },
  "trip-com": { slug: "tripdotcom", bg: "#287DFA", fg: "#FFFFFF", scale: 0.58 },
  "qatar-airways": { slug: "qatarairways", bg: "#5C0D34", fg: "#FFFFFF", scale: 0.6 },
  "turkish-airlines": { slug: "turkishairlines", bg: "#C70A0C", fg: "#FFFFFF", scale: 0.6 },
  klm: { slug: "klm", bg: "#003145", fg: "#00A1DE", scale: 0.6 },
  "wizz-air": { slug: "wizzair", bg: "#C6007E", fg: "#FFFFFF", scale: 0.6 },
  shell: { slug: "shell", bg: "#DD1D21", fg: "#FFD500", scale: 0.62 },
  taobao: { slug: "taobao", bg: "#FF5000", fg: "#FFFFFF", scale: 0.6 },
  meituan: { slug: "meituan", bg: "#FFD100", fg: "#111111", scale: 0.58 },
  "china-eastern": { slug: "chinaeasternairlines", bg: "#1A2477", fg: "#FFFFFF", scale: 0.6 },
  "air-china": { slug: "airchina", bg: "#E30E17", fg: "#FFFFFF", scale: 0.58 },
  "china-southern": { slug: "chinasouthernairlines", bg: "#008BCB", fg: "#FFFFFF", scale: 0.6 },
  naver: { slug: "naver", bg: "#03C75A", fg: "#000000", scale: 0.5 },
  flipkart: { slug: "flipkart", bg: "#2874F0", fg: "#FFE500", scale: 0.56 },
  swiggy: { slug: "swiggy", bg: "#FC8019", fg: "#1A1A1A", scale: 0.56 },
  zomato: { slug: "zomato", bg: "#E23744", fg: "#FFFFFF", scale: 0.64 },
  paytm: { slug: "paytm", bg: "#002E6E", fg: "#FFFFFF", scale: 0.64 },
  indigo: { slug: "indigo", bg: "#001B94", fg: "#FFFFFF", scale: 0.6 },
  "air-india": { slug: "airindia", bg: "#DA0E29", fg: "#FFFFFF", scale: 0.58 },
  jio: { slug: "jio", bg: "#0A2885", fg: "#FFFFFF", scale: 0.62 },
  airtel: { slug: "airtel", bg: "#E40000", fg: "#FFFFFF", scale: 0.58 },
  "air-canada": { slug: "aircanada", bg: "#F01428", fg: "#FFFFFF", scale: 0.6 },
  qantas: { slug: "qantas", bg: "#E40000", fg: "#FFFFFF", scale: 0.58 },
  "hungry-jacks": { slug: "hungryjacks", bg: "#D0021B", fg: "#FFFFFF", scale: 0.6 },
  grab: { slug: "grab", bg: "#00B14F", fg: "#FFFFFF", scale: 0.62 },
  "singapore-airlines": { slug: "singaporeairlines", bg: "#00266B", fg: "#F99F1C", scale: 0.6 },
  foodpanda: { slug: "foodpanda", bg: "#D70F64", fg: "#FFFFFF", scale: 0.6 },
  shopee: { slug: "shopee", bg: "#EE4D2D", fg: "#FFFFFF", scale: 0.56 },
  galaxus: { slug: "galaxus", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  ifood: { slug: "ifood", bg: "#EA1D2C", fg: "#FFFFFF", scale: 0.62 },
  soriana: { slug: "soriana", bg: "#D52B1E", fg: "#FFFFFF", scale: 0.6 },
  chedraui: { slug: "chedraui", bg: "#E0832F", fg: "#111111", scale: 0.6 },
  aeromexico: { slug: "aeromexico", bg: "#0B2343", fg: "#FFFFFF", scale: 0.62 },
  movistar: { slug: "movistar", bg: "#0B2739", fg: "#019DF4", scale: 0.6 },
  iberia: { slug: "iberia", bg: "#D7192D", fg: "#FFFFFF", scale: 0.62 },
  saudia: { slug: "saudia", bg: "#026938", fg: "#FFFFFF", scale: 0.56 },
  "pegasus-airlines": { slug: "pegasusairlines", bg: "#FDC43E", fg: "#111111", scale: 0.56 },
  zabka: { slug: "zabka", bg: "#006420", fg: "#FFFFFF", scale: 0.56 },
  allegro: { slug: "allegro", bg: "#FF5A00", fg: "#FFFFFF", scale: 0.56 },
  "lot-polish-airlines": { slug: "lotpolishairlines", bg: "#11397E", fg: "#FFFFFF", scale: 0.56 },
  gojek: { slug: "gojek", bg: "#00AA13", fg: "#FFFFFF", scale: 0.56 },
  mtr: { slug: "mtr", bg: "#AC2E45", fg: "#FFFFFF", scale: 0.56 },
  lieferando: { slug: "justeat", bg: "#FF8000", fg: "#FFFFFF", scale: 0.56 },
  thuisbezorgd: { slug: "justeat", bg: "#FF8000", fg: "#FFFFFF", scale: 0.56 },
  "pyszne-pl": { slug: "justeat", bg: "#FF8000", fg: "#FFFFFF", scale: 0.56 },
  "robinhood": { slug: "robinhood", bg: "#CCFF00", fg: "#111111", scale: 0.56 },
  "coinbase": { slug: "coinbase", bg: "#0052FF", fg: "#FFFFFF", scale: 0.56 },
  "binance": { slug: "binance", bg: "#F0B90B", fg: "#111111", scale: 0.56 },
  "zerodha": { slug: "zerodha", bg: "#387ED1", fg: "#FFFFFF", scale: 0.56 },
  "tradingview": { slug: "tradingview", bg: "#131622", fg: "#FFFFFF", scale: 0.56 },
  "intuit": { slug: "intuit", bg: "#236CFF", fg: "#FFFFFF", scale: 0.56 },
  "quickbooks": { slug: "quickbooks", bg: "#2CA01C", fg: "#FFFFFF", scale: 0.56 },
  "xero": { slug: "xero", bg: "#13B5EA", fg: "#111111", scale: 0.56 },
  "afterpay": { slug: "afterpay", bg: "#B2FCE4", fg: "#111111", scale: 0.56 },
  "castorama": { slug: "castorama", bg: "#0078D7", fg: "#FFFFFF", scale: 0.56 },
  "trulia": { slug: "trulia", bg: "#0A0B09", fg: "#FFFFFF", scale: 0.56 },
  "khan-academy": { slug: "khanacademy", bg: "#14BF96", fg: "#111111", scale: 0.56 },
  "skillshare": { slug: "skillshare", bg: "#00FF84", fg: "#111111", scale: 0.56 },
  "codecademy": { slug: "codecademy", bg: "#1F4056", fg: "#FFFFFF", scale: 0.56 },
  "edx": { slug: "edx", bg: "#02262B", fg: "#FFFFFF", scale: 0.56 },
  "quizlet": { slug: "quizlet", bg: "#4255FF", fg: "#FFFFFF", scale: 0.56 },
  "pluralsight": { slug: "pluralsight", bg: "#F15B2A", fg: "#FFFFFF", scale: 0.56 },
  "datacamp": { slug: "datacamp", bg: "#03EF62", fg: "#111111", scale: 0.56 },
  "kahoot": { slug: "kahoot", bg: "#46178F", fg: "#FFFFFF", scale: 0.56 },
  "udacity": { slug: "udacity", bg: "#02B3E4", fg: "#111111", scale: 0.56 },
  "leetcode": { slug: "leetcode", bg: "#FFA116", fg: "#111111", scale: 0.56 },
  "anki": { slug: "anki", bg: "#80C2EE", fg: "#111111", scale: 0.56 },
  "moneygram": { slug: "moneygram", bg: "#DA291C", fg: "#FFFFFF", scale: 0.56 },
  "payoneer": { slug: "payoneer", bg: "#FF4800", fg: "#FFFFFF", scale: 0.56 },
  "phonepe": { slug: "phonepe", bg: "#5F259F", fg: "#FFFFFF", scale: 0.56 },
  "razorpay": { slug: "razorpay", bg: "#0C2451", fg: "#FFFFFF", scale: 0.56 },
  "pix": { slug: "pix", bg: "#77B6A8", fg: "#111111", scale: 0.56 },
  "picpay": { slug: "picpay", bg: "#21C25E", fg: "#111111", scale: 0.56 },
  "strava": { slug: "strava", bg: "#FC4C02", fg: "#FFFFFF", scale: 0.56 },
  "headspace": { slug: "headspace", bg: "#F47D31", fg: "#111111", scale: 0.56 },
  "fitbit": { slug: "fitbit", bg: "#00B0B9", fg: "#111111", scale: 0.56 },
  "garmin": { slug: "garmin", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "alltrails": { slug: "alltrails", bg: "#142800", fg: "#FFFFFF", scale: 0.56 },
  "komoot": { slug: "komoot", bg: "#6AA127", fg: "#FFFFFF", scale: 0.56 },
  "eventbrite": { slug: "eventbrite", bg: "#F05537", fg: "#FFFFFF", scale: 0.56 },
  "stubhub": { slug: "stubhub", bg: "#003168", fg: "#FFFFFF", scale: 0.56 },
  "seatgeek": { slug: "seatgeek", bg: "#FF5B49", fg: "#FFFFFF", scale: 0.56 },
  "fandango": { slug: "fandango", bg: "#FF7300", fg: "#FFFFFF", scale: 0.56 },
  "square-enix": { slug: "squareenix", bg: "#ED1C24", fg: "#FFFFFF", scale: 0.56 },
  "sega": { slug: "sega", bg: "#0089CF", fg: "#FFFFFF", scale: 0.56 },
  "gog": { slug: "gogdotcom", bg: "#86328A", fg: "#FFFFFF", scale: 0.56 },
  "humble-bundle": { slug: "humblebundle", bg: "#CC2929", fg: "#FFFFFF", scale: 0.56 },
  "itch-io": { slug: "itchdotio", bg: "#FA5C5C", fg: "#FFFFFF", scale: 0.56 },
  "chess-com": { slug: "chessdotcom", bg: "#81B64C", fg: "#111111", scale: 0.56 },
  "tidal": { slug: "tidal", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "soundcloud": { slug: "soundcloud", bg: "#FF5500", fg: "#FFFFFF", scale: 0.56 },
  "bilibili": { slug: "bilibili", bg: "#00A1D6", fg: "#FFFFFF", scale: 0.56 },
  "mubi": { slug: "mubi", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "substack": { slug: "substack", bg: "#FF6719", fg: "#FFFFFF", scale: 0.56 },
  "medium": { slug: "medium", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "nebula": { slug: "nebula", bg: "#2CADFE", fg: "#111111", scale: 0.56 },
  "plex": { slug: "plex", bg: "#EBAF00", fg: "#111111", scale: 0.56 },
  "sky": { slug: "sky", bg: "#0072C9", fg: "#FFFFFF", scale: 0.56 },
  "viaplay": { slug: "viaplay", bg: "#FE365F", fg: "#FFFFFF", scale: 0.56 },
  "nyt": { slug: "newyorktimes", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "hetzner": { slug: "hetzner", bg: "#D50C2D", fg: "#FFFFFF", scale: 0.56 },
  "ovhcloud": { slug: "ovh", bg: "#123F6D", fg: "#FFFFFF", scale: 0.56 },
  "scaleway": { slug: "scaleway", bg: "#4F0599", fg: "#FFFFFF", scale: 0.56 },
  "supabase": { slug: "supabase", bg: "#3FCF8E", fg: "#111111", scale: 0.56 },
  "render": { slug: "render", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "railway": { slug: "railway", bg: "#0B0D0E", fg: "#FFFFFF", scale: 0.56 },
  "fly-io": { slug: "flydotio", bg: "#24175B", fg: "#FFFFFF", scale: 0.56 },
  "mongodb": { slug: "mongodb", bg: "#47A248", fg: "#FFFFFF", scale: 0.56 },
  "datadog": { slug: "datadog", bg: "#632CA6", fg: "#FFFFFF", scale: 0.56 },
  "sentry": { slug: "sentry", bg: "#362D59", fg: "#FFFFFF", scale: 0.56 },
  "fastly": { slug: "fastly", bg: "#FF282D", fg: "#FFFFFF", scale: 0.56 },
  "akamai": { slug: "akamai", bg: "#0096D6", fg: "#FFFFFF", scale: 0.56 },
  "vultr": { slug: "vultr", bg: "#007BFC", fg: "#FFFFFF", scale: 0.56 },
  "alibaba-cloud": { slug: "alibabacloud", bg: "#FF6A00", fg: "#FFFFFF", scale: 0.56 },
  "netlify": { slug: "netlify", bg: "#00C7B7", fg: "#111111", scale: 0.56 },
  "heroku": { slug: "heroku", bg: "#430098", fg: "#FFFFFF", scale: 0.56 },
  "perplexity": { slug: "perplexity", bg: "#1FB8CD", fg: "#111111", scale: 0.56 },
  "jetbrains": { slug: "jetbrains", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "gitlab": { slug: "gitlab", bg: "#FC6D26", fg: "#FFFFFF", scale: 0.56 },
  "postman": { slug: "postman", bg: "#FF6C37", fg: "#FFFFFF", scale: 0.56 },
  "miro": { slug: "miro", bg: "#050038", fg: "#FFFFFF", scale: 0.56 },
  "loom": { slug: "loom", bg: "#625DF5", fg: "#FFFFFF", scale: 0.56 },
  "airtable": { slug: "airtable", bg: "#18BFFF", fg: "#111111", scale: 0.56 },
  "clickup": { slug: "clickup", bg: "#7B68EE", fg: "#FFFFFF", scale: 0.56 },
  "asana": { slug: "asana", bg: "#F06A6A", fg: "#FFFFFF", scale: 0.56 },
  "hubspot": { slug: "hubspot", bg: "#FF7A59", fg: "#111111", scale: 0.56 },
  "salesforce": { slug: "salesforce", bg: "#00A1E0", fg: "#FFFFFF", scale: 0.56 },
  "zendesk": { slug: "zendesk", bg: "#03363D", fg: "#FFFFFF", scale: 0.56 },
  "intercom": { slug: "intercom", bg: "#6AFDEF", fg: "#111111", scale: 0.56 },
  "mailchimp": { slug: "mailchimp", bg: "#FFE01B", fg: "#111111", scale: 0.56 },
  "webflow": { slug: "webflow", bg: "#146EF5", fg: "#FFFFFF", scale: 0.56 },
  "framer": { slug: "framer", bg: "#0055FF", fg: "#FFFFFF", scale: 0.56 },
  "raycast": { slug: "raycast", bg: "#FF6363", fg: "#FFFFFF", scale: 0.56 },
  "bitwarden": { slug: "bitwarden", bg: "#175DDC", fg: "#FFFFFF", scale: 0.56 },
  "proton": { slug: "proton", bg: "#6D4AFF", fg: "#FFFFFF", scale: 0.56 },
  "mullvad": { slug: "mullvad", bg: "#294D73", fg: "#FFFFFF", scale: 0.56 },
  "tailscale": { slug: "tailscale", bg: "#242424", fg: "#FFFFFF", scale: 0.56 },
  "replit": { slug: "replit", bg: "#F26207", fg: "#FFFFFF", scale: 0.56 },
  "elevenlabs": { slug: "elevenlabs", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "bukalapak": { slug: "bukalapak", bg: "#E31E52", fg: "#FFFFFF", scale: 0.56 },
  "klook": { slug: "klook", bg: "#FF5722", fg: "#FFFFFF", scale: 0.56 },
  "airasia": { slug: "airasia", bg: "#FF0000", fg: "#FFFFFF", scale: 0.56 },
  "tesla-supercharger": { slug: "tesla", bg: "#CC0000", fg: "#FFFFFF", scale: 0.56 },
  "okx": { slug: "okx", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "kucoin": { slug: "kucoin", bg: "#01BC8D", fg: "#111111", scale: 0.56 },
  "uphold": { slug: "uphold", bg: "#49CC68", fg: "#111111", scale: 0.56 },
  "kickstarter": { slug: "kickstarter", bg: "#05CE78", fg: "#111111", scale: 0.56 },
  "gofundme": { slug: "gofundme", bg: "#00B964", fg: "#111111", scale: 0.56 },
  "buy-me-a-coffee": { slug: "buymeacoffee", bg: "#FFDD00", fg: "#111111", scale: 0.56 },
  "ko-fi": { slug: "kofi", bg: "#FF6433", fg: "#FFFFFF", scale: 0.56 },
  "opencollective": { slug: "opencollective", bg: "#7FADF2", fg: "#111111", scale: 0.56 },
  "gumroad": { slug: "gumroad", bg: "#FF90E8", fg: "#111111", scale: 0.56 },
  "paddle": { slug: "paddle", bg: "#FDDD35", fg: "#111111", scale: 0.56 },
  "lemon-squeezy": { slug: "lemonsqueezy", bg: "#FFC233", fg: "#111111", scale: 0.56 },
  "adyen": { slug: "adyen", bg: "#0ABF53", fg: "#111111", scale: 0.56 },
  "sage": { slug: "sage", bg: "#00D639", fg: "#111111", scale: 0.56 },
  "gusto": { slug: "gusto", bg: "#F45D48", fg: "#FFFFFF", scale: 0.56 },
  "expensify": { slug: "expensify", bg: "#0185FF", fg: "#FFFFFF", scale: 0.56 },
  "coinmarketcap": { slug: "coinmarketcap", bg: "#17181B", fg: "#FFFFFF", scale: 0.56 },
  "crunchbase": { slug: "crunchbase", bg: "#0288D1", fg: "#FFFFFF", scale: 0.56 },
  "philips-hue": { slug: "philipshue", bg: "#0065D3", fg: "#FFFFFF", scale: 0.56 },
  "sonos": { slug: "sonos", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "irobot": { slug: "irobot", bg: "#6CB86A", fg: "#111111", scale: 0.56 },
  "bosch": { slug: "bosch", bg: "#EA0016", fg: "#FFFFFF", scale: 0.56 },
  "siemens": { slug: "siemens", bg: "#009999", fg: "#FFFFFF", scale: 0.56 },
  "husqvarna": { slug: "husqvarna", bg: "#273A60", fg: "#FFFFFF", scale: 0.56 },
  "overleaf": { slug: "overleaf", bg: "#47A141", fg: "#FFFFFF", scale: 0.56 },
  "zotero": { slug: "zotero", bg: "#CC2936", fg: "#FFFFFF", scale: 0.56 },
  "scribd": { slug: "scribd", bg: "#1E7B85", fg: "#FFFFFF", scale: 0.56 },
  "rakuten-kobo": { slug: "rakutenkobo", bg: "#BF0000", fg: "#FFFFFF", scale: 0.56 },
  "oreilly": { slug: "oreilly", bg: "#D3002D", fg: "#FFFFFF", scale: 0.56 },
  "packt": { slug: "packt", bg: "#F37143", fg: "#FFFFFF", scale: 0.56 },
  "pearson": { slug: "pearson", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "wolfram": { slug: "wolfram", bg: "#DD1100", fg: "#FFFFFF", scale: 0.56 },
  "hackerrank": { slug: "hackerrank", bg: "#00EA64", fg: "#111111", scale: 0.56 },
  "codewars": { slug: "codewars", bg: "#B1361E", fg: "#FFFFFF", scale: 0.56 },
  "exercism": { slug: "exercism", bg: "#009CAB", fg: "#FFFFFF", scale: 0.56 },
  "sololearn": { slug: "sololearn", bg: "#149EF2", fg: "#FFFFFF", scale: 0.56 },
  "kaggle": { slug: "kaggle", bg: "#20BEFF", fg: "#111111", scale: 0.56 },
  "scrimba": { slug: "scrimba", bg: "#2B283A", fg: "#FFFFFF", scale: 0.56 },
  "platzi": { slug: "platzi", bg: "#98CA3F", fg: "#111111", scale: 0.56 },
  "treehouse": { slug: "treehouse", bg: "#5FCF80", fg: "#111111", scale: 0.56 },
  "under-armour": { slug: "underarmour", bg: "#1D1D1D", fg: "#FFFFFF", scale: 0.56 },
  "yelp": { slug: "yelp", bg: "#FF1A1A", fg: "#FFFFFF", scale: 0.56 },
  "bandcamp": { slug: "bandcamp", bg: "#408294", fg: "#FFFFFF", scale: 0.56 },
  "discogs": { slug: "discogs", bg: "#333333", fg: "#FFFFFF", scale: 0.56 },
  "mixcloud": { slug: "mixcloud", bg: "#5000FF", fg: "#FFFFFF", scale: 0.56 },
  "lastfm": { slug: "lastdotfm", bg: "#D51007", fg: "#FFFFFF", scale: 0.56 },
  "letterboxd": { slug: "letterboxd", bg: "#202830", fg: "#FFFFFF", scale: 0.56 },
  "goodreads": { slug: "goodreads", bg: "#372213", fg: "#FFFFFF", scale: 0.56 },
  "imdb": { slug: "imdb", bg: "#F5C518", fg: "#111111", scale: 0.56 },
  "rottentomatoes": { slug: "rottentomatoes", bg: "#FA320A", fg: "#FFFFFF", scale: 0.56 },
  "rumble": { slug: "rumble", bg: "#85C742", fg: "#111111", scale: 0.56 },
  "vimeo": { slug: "vimeo", bg: "#1AB7EA", fg: "#111111", scale: 0.56 },
  "dailymotion": { slug: "dailymotion", bg: "#0A0A0A", fg: "#FFFFFF", scale: 0.56 },
  "onlyfans": { slug: "onlyfans", bg: "#00AFF0", fg: "#111111", scale: 0.56 },
  "valve": { slug: "valve", bg: "#F74843", fg: "#FFFFFF", scale: 0.56 },
  "unity": { slug: "unity", bg: "#FFFFFF", fg: "#111111", scale: 0.56 },
  "unreal-engine": { slug: "unrealengine", bg: "#0E1128", fg: "#FFFFFF", scale: 0.56 },
  "rockstar-games": { slug: "rockstargames", bg: "#FCAF17", fg: "#111111", scale: 0.56 },
  "activision": { slug: "activision", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "cd-projekt": { slug: "cdprojekt", bg: "#DC0D15", fg: "#FFFFFF", scale: 0.56 },
  "konami": { slug: "konami", bg: "#B60014", fg: "#FFFFFF", scale: 0.56 },
  "faceit": { slug: "faceit", bg: "#FF5500", fg: "#FFFFFF", scale: 0.56 },
  "curseforge": { slug: "curseforge", bg: "#F16436", fg: "#FFFFFF", scale: 0.56 },
  "nexus-mods": { slug: "nexusmods", bg: "#E6832B", fg: "#FFFFFF", scale: 0.56 },
  "pandora-music": { slug: "pandora", bg: "#224099", fg: "#FFFFFF", scale: 0.56 },
  "iheartradio": { slug: "iheartradio", bg: "#C6002B", fg: "#FFFFFF", scale: 0.56 },
  "pocket-casts": { slug: "pocketcasts", bg: "#F43E37", fg: "#FFFFFF", scale: 0.56 },
  "overcast": { slug: "overcast", bg: "#FC7E0F", fg: "#111111", scale: 0.56 },
  "tunein": { slug: "tunein", bg: "#14D8CC", fg: "#111111", scale: 0.56 },
  "niconico": { slug: "niconico", bg: "#231815", fg: "#FFFFFF", scale: 0.56 },
  "netease-cloud-music": { slug: "neteasecloudmusic", bg: "#D43C33", fg: "#FFFFFF", scale: 0.56 },
  "channel-4": { slug: "channel4", bg: "#AAFF89", fg: "#111111", scale: 0.56 },
  "the-guardian": { slug: "theguardian", bg: "#052962", fg: "#FFFFFF", scale: 0.56 },
  "washington-post": { slug: "thewashingtonpost", bg: "#231F20", fg: "#FFFFFF", scale: 0.56 },
  "techcrunch": { slug: "techcrunch", bg: "#029F00", fg: "#FFFFFF", scale: 0.56 },
  "southwest-airlines": { slug: "southwestairlines", bg: "#304CB2", fg: "#FFFFFF", scale: 0.56 },
  "jetblue": { slug: "jetblue", bg: "#001E59", fg: "#FFFFFF", scale: 0.56 },
  "virgin-atlantic": { slug: "virginatlantic", bg: "#DA0530", fg: "#FFFFFF", scale: 0.56 },
  "aer-lingus": { slug: "aerlingus", bg: "#006272", fg: "#FFFFFF", scale: 0.56 },
  "norwegian": { slug: "norwegian", bg: "#D81939", fg: "#FFFFFF", scale: 0.56 },
  "avianca": { slug: "avianca", bg: "#FF0000", fg: "#FFFFFF", scale: 0.56 },
  "copa-airlines": { slug: "copaairlines", bg: "#0032A0", fg: "#FFFFFF", scale: 0.56 },
  "trivago": { slug: "trivago", bg: "#E32851", fg: "#FFFFFF", scale: 0.56 },
  "fedex": { slug: "fedex", bg: "#4D148C", fg: "#FFFFFF", scale: 0.56 },
  "usps": { slug: "usps", bg: "#333366", fg: "#FFFFFF", scale: 0.56 },
  "lenovo": { slug: "lenovo", bg: "#E2231A", fg: "#FFFFFF", scale: 0.56 },
  "dell": { slug: "dell", bg: "#007DB8", fg: "#FFFFFF", scale: 0.56 },
  "asus": { slug: "asus", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "acer": { slug: "acer", bg: "#83B81A", fg: "#111111", scale: 0.56 },
  "xiaomi": { slug: "xiaomi", bg: "#FF6900", fg: "#FFFFFF", scale: 0.56 },
  "huawei": { slug: "huawei", bg: "#FF0000", fg: "#FFFFFF", scale: 0.56 },
  "oneplus": { slug: "oneplus", bg: "#F5010C", fg: "#FFFFFF", scale: 0.56 },
  "oppo": { slug: "oppo", bg: "#2D683D", fg: "#FFFFFF", scale: 0.56 },
  "vivo-tech": { slug: "vivo", bg: "#415FFF", fg: "#FFFFFF", scale: 0.56 },
  "panasonic": { slug: "panasonic", bg: "#0049AB", fg: "#FFFFFF", scale: 0.56 },
  "nikon": { slug: "nikon", bg: "#FFE100", fg: "#111111", scale: 0.56 },
  "fujifilm": { slug: "fujifilm", bg: "#FB0020", fg: "#FFFFFF", scale: 0.56 },
  "dji": { slug: "dji", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "bose": { slug: "bose", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "sennheiser": { slug: "sennheiser", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "jbl": { slug: "jbl", bg: "#FF3300", fg: "#FFFFFF", scale: 0.56 },
  "logitech": { slug: "logitech", bg: "#00B8FC", fg: "#111111", scale: 0.56 },
  "razer": { slug: "razer", bg: "#00FF00", fg: "#111111", scale: 0.56 },
  "corsair": { slug: "corsair", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "steelseries": { slug: "steelseries", bg: "#FF5200", fg: "#FFFFFF", scale: 0.56 },
  "nvidia": { slug: "nvidia", bg: "#76B900", fg: "#111111", scale: 0.56 },
  "intel": { slug: "intel", bg: "#0071C5", fg: "#FFFFFF", scale: 0.56 },
  "amd": { slug: "amd", bg: "#ED1C24", fg: "#FFFFFF", scale: 0.56 },
  "new-balance": { slug: "newbalance", bg: "#CF0A2C", fg: "#FFFFFF", scale: 0.56 },
  "reebok": { slug: "reebok", bg: "#E41D1B", fg: "#FFFFFF", scale: 0.56 },
  "north-face": { slug: "thenorthface", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "dior": { slug: "dior", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "newegg": { slug: "newegg", bg: "#E05E00", fg: "#FFFFFF", scale: 0.56 },
  "planetscale": { slug: "planetscale", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "upstash": { slug: "upstash", bg: "#00E9A3", fg: "#111111", scale: 0.56 },
  "turso": { slug: "turso", bg: "#4FF8D2", fg: "#111111", scale: 0.56 },
  "algolia": { slug: "algolia", bg: "#003DFF", fg: "#FFFFFF", scale: 0.56 },
  "twilio": { slug: "twilio", bg: "#F22F46", fg: "#FFFFFF", scale: 0.56 },
  "resend": { slug: "resend", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "sendgrid": { slug: "sendgrid", bg: "#51A9E3", fg: "#111111", scale: 0.56 },
  "auth0": { slug: "auth0", bg: "#EB5424", fg: "#FFFFFF", scale: 0.56 },
  "clerk": { slug: "clerk", bg: "#6C47FF", fg: "#FFFFFF", scale: 0.56 },
  "okta": { slug: "okta", bg: "#007DC1", fg: "#FFFFFF", scale: 0.56 },
  "snowflake": { slug: "snowflake", bg: "#29B5E8", fg: "#111111", scale: 0.56 },
  "databricks": { slug: "databricks", bg: "#FF3621", fg: "#FFFFFF", scale: 0.56 },
  "elastic": { slug: "elastic", bg: "#005571", fg: "#FFFFFF", scale: 0.56 },
  "new-relic": { slug: "newrelic", bg: "#1CE783", fg: "#111111", scale: 0.56 },
  "grafana": { slug: "grafana", bg: "#F46800", fg: "#FFFFFF", scale: 0.56 },
  "pagerduty": { slug: "pagerduty", bg: "#06AC38", fg: "#FFFFFF", scale: 0.56 },
  "cloudinary": { slug: "cloudinary", bg: "#3448C5", fg: "#FFFFFF", scale: 0.56 },
  "backblaze": { slug: "backblaze", bg: "#E21E29", fg: "#FFFFFF", scale: 0.56 },
  "wasabi-cloud": { slug: "wasabi", bg: "#01CD3E", fg: "#111111", scale: 0.56 },
  "docker": { slug: "docker", bg: "#2496ED", fg: "#FFFFFF", scale: 0.56 },
  "huggingface": { slug: "huggingface", bg: "#FFD21E", fg: "#111111", scale: 0.56 },
  "replicate": { slug: "replicate", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "zapier": { slug: "zapier", bg: "#FF4F00", fg: "#FFFFFF", scale: 0.56 },
  "n8n": { slug: "n8n", bg: "#EA4B71", fg: "#FFFFFF", scale: 0.56 },
  "trello": { slug: "trello", bg: "#0052CC", fg: "#FFFFFF", scale: 0.56 },
  "basecamp": { slug: "basecamp", bg: "#1D2D35", fg: "#FFFFFF", scale: 0.56 },
  "coda": { slug: "coda", bg: "#F46A54", fg: "#FFFFFF", scale: 0.56 },
  "obsidian": { slug: "obsidian", bg: "#7C3AED", fg: "#FFFFFF", scale: 0.56 },
  "evernote": { slug: "evernote", bg: "#00A82D", fg: "#FFFFFF", scale: 0.56 },
  "todoist": { slug: "todoist", bg: "#E44332", fg: "#FFFFFF", scale: 0.56 },
  "calendly": { slug: "calendly", bg: "#006BFF", fg: "#FFFFFF", scale: 0.56 },
  "cal-com": { slug: "caldotcom", bg: "#292929", fg: "#FFFFFF", scale: 0.56 },
  "typeform": { slug: "typeform", bg: "#262627", fg: "#FFFFFF", scale: 0.56 },
  "surveymonkey": { slug: "surveymonkey", bg: "#00BF6F", fg: "#111111", scale: 0.56 },
  "wetransfer": { slug: "wetransfer", bg: "#409FFF", fg: "#FFFFFF", scale: 0.56 },
  "mega-nz": { slug: "mega", bg: "#D9272E", fg: "#FFFFFF", scale: 0.56 },
  "surfshark": { slug: "surfshark", bg: "#1EBFBF", fg: "#111111", scale: 0.56 },
  "protonvpn": { slug: "protonvpn", bg: "#66DEB1", fg: "#111111", scale: 0.56 },
  "lastpass": { slug: "lastpass", bg: "#D32D27", fg: "#FFFFFF", scale: 0.56 },
  "dashlane": { slug: "dashlane", bg: "#0E353D", fg: "#FFFFFF", scale: 0.56 },
  "sketch": { slug: "sketch", bg: "#F7B500", fg: "#111111", scale: 0.56 },
  "invision": { slug: "invision", bg: "#FF3366", fg: "#FFFFFF", scale: 0.56 },
  "affinity": { slug: "affinity", bg: "#222324", fg: "#FFFFFF", scale: 0.56 },
  "blender": { slug: "blender", bg: "#E87D0D", fg: "#FFFFFF", scale: 0.56 },
  "brevo": { slug: "brevo", bg: "#0B996E", fg: "#FFFFFF", scale: 0.56 },
  "convertkit": { slug: "kit", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "ghost-cms": { slug: "ghost", bg: "#15171A", fg: "#FFFFFF", scale: 0.56 },
  "wordpress": { slug: "wordpress", bg: "#21759B", fg: "#FFFFFF", scale: 0.56 },
  "sanity": { slug: "sanity", bg: "#F03E2F", fg: "#FFFFFF", scale: 0.56 },
  "contentful": { slug: "contentful", bg: "#2478CC", fg: "#FFFFFF", scale: 0.56 },
  "strapi": { slug: "strapi", bg: "#4945FF", fg: "#FFFFFF", scale: 0.56 },
  "mixpanel": { slug: "mixpanel", bg: "#7856FF", fg: "#FFFFFF", scale: 0.56 },
  "posthog": { slug: "posthog", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "plausible": { slug: "plausibleanalytics", bg: "#5850EC", fg: "#FFFFFF", scale: 0.56 },
  "hotjar": { slug: "hotjar", bg: "#FF3C00", fg: "#FFFFFF", scale: 0.56 },
  "semrush": { slug: "semrush", bg: "#FF642D", fg: "#FFFFFF", scale: 0.56 },
  "hootsuite": { slug: "hootsuite", bg: "#FF4C46", fg: "#FFFFFF", scale: 0.56 },
  "buffer": { slug: "buffer", bg: "#231F20", fg: "#FFFFFF", scale: 0.56 },
  "porkbun": { slug: "porkbun", bg: "#EF7878", fg: "#FFFFFF", scale: 0.56 },
  "gandi": { slug: "gandi", bg: "#6640FE", fg: "#FFFFFF", scale: 0.56 },
  "ionos": { slug: "ionos", bg: "#003D8F", fg: "#FFFFFF", scale: 0.56 },
  "virgin-media": { slug: "virginmedia", bg: "#ED1A37", fg: "#FFFFFF", scale: 0.56 },
  "spectrum": { slug: "spectrum", bg: "#7B16FF", fg: "#FFFFFF", scale: 0.56 },
  "telefonica": { slug: "telefonica", bg: "#0066FF", fg: "#FFFFFF", scale: 0.56 },
  "bmw": { slug: "bmw", bg: "#0066B1", fg: "#FFFFFF", scale: 0.56 },
  "mercedes": { slug: "mercedes", bg: "#242424", fg: "#FFFFFF", scale: 0.56 },
  "audi": { slug: "audi", bg: "#BB0A30", fg: "#FFFFFF", scale: 0.56 },
  "porsche": { slug: "porsche", bg: "#B12B28", fg: "#FFFFFF", scale: 0.56 },
  "volkswagen": { slug: "volkswagen", bg: "#151F5D", fg: "#FFFFFF", scale: 0.56 },
  "opel": { slug: "opel", bg: "#F7FF14", fg: "#111111", scale: 0.56 },
  "ferrari": { slug: "ferrari", bg: "#D40000", fg: "#FFFFFF", scale: 0.56 },
  "lamborghini": { slug: "lamborghini", bg: "#B6A272", fg: "#111111", scale: 0.56 },
  "maserati": { slug: "maserati", bg: "#0C2340", fg: "#FFFFFF", scale: 0.56 },
  "alfaromeo": { slug: "alfaromeo", bg: "#981E32", fg: "#FFFFFF", scale: 0.56 },
  "fiat": { slug: "fiat", bg: "#941711", fg: "#FFFFFF", scale: 0.56 },
  "ducati": { slug: "ducati", bg: "#CC0000", fg: "#FFFFFF", scale: 0.56 },
  "bugatti": { slug: "bugatti", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "renault": { slug: "renault", bg: "#FFCC33", fg: "#111111", scale: 0.56 },
  "peugeot": { slug: "peugeot", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "citroen": { slug: "citroen", bg: "#DA291C", fg: "#FFFFFF", scale: 0.56 },
  "dacia": { slug: "dacia", bg: "#646B52", fg: "#FFFFFF", scale: 0.56 },
  "volvo": { slug: "volvo", bg: "#003057", fg: "#FFFFFF", scale: 0.56 },
  "polestar": { slug: "polestar", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "scania": { slug: "scania", bg: "#041E42", fg: "#FFFFFF", scale: 0.56 },
  "toyota": { slug: "toyota", bg: "#EB0A1E", fg: "#FFFFFF", scale: 0.56 },
  "honda": { slug: "honda", bg: "#E40521", fg: "#FFFFFF", scale: 0.56 },
  "nissan": { slug: "nissan", bg: "#C3002F", fg: "#FFFFFF", scale: 0.56 },
  "mazda": { slug: "mazda", bg: "#101010", fg: "#FFFFFF", scale: 0.56 },
  "subaru": { slug: "subaru", bg: "#013C74", fg: "#FFFFFF", scale: 0.56 },
  "suzuki": { slug: "suzuki", bg: "#E30613", fg: "#FFFFFF", scale: 0.56 },
  "mitsubishi": { slug: "mitsubishi", bg: "#E60012", fg: "#FFFFFF", scale: 0.56 },
  "yamaha-motor": { slug: "yamahamotorcorporation", bg: "#E60012", fg: "#FFFFFF", scale: 0.56 },
  "hyundai": { slug: "hyundai", bg: "#002C5E", fg: "#FFFFFF", scale: 0.56 },
  "kia": { slug: "kia", bg: "#05141F", fg: "#FFFFFF", scale: 0.56 },
  "ford": { slug: "ford", bg: "#00274E", fg: "#FFFFFF", scale: 0.56 },
  "chevrolet": { slug: "chevrolet", bg: "#CD9834", fg: "#111111", scale: 0.56 },
  "cadillac": { slug: "cadillac", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "jeep": { slug: "jeep", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "chrysler": { slug: "chrysler", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "lucid-motors": { slug: "lucid", bg: "#282C33", fg: "#FFFFFF", scale: 0.56 },
  "bentley": { slug: "bentley", bg: "#333333", fg: "#FFFFFF", scale: 0.56 },
  "rolls-royce": { slug: "rollsroyce", bg: "#281432", fg: "#FFFFFF", scale: 0.56 },
  "aston-martin": { slug: "astonmartin", bg: "#00665E", fg: "#FFFFFF", scale: 0.56 },
  "jaguar": { slug: "jaguar", bg: "#FFFFFF", fg: "#111111", scale: 0.56 },
  "land-rover": { slug: "landrover", bg: "#005A2B", fg: "#FFFFFF", scale: 0.56 },
  "mclaren": { slug: "mclaren", bg: "#FF0000", fg: "#FFFFFF", scale: 0.56 },
  "skoda": { slug: "skoda", bg: "#0E3A2F", fg: "#FFFFFF", scale: 0.56 },
  "ktm": { slug: "ktm", bg: "#FF6600", fg: "#FFFFFF", scale: 0.56 },
  "tata-motors": { slug: "tata", bg: "#486AAE", fg: "#FFFFFF", scale: 0.56 },
  "boeing": { slug: "boeing", bg: "#1D439C", fg: "#FFFFFF", scale: 0.56 },
  "airbus": { slug: "airbus", bg: "#00205B", fg: "#FFFFFF", scale: 0.56 },
  "spacex": { slug: "spacex", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "tokyo-metro": { slug: "tokyometro", bg: "#149DD3", fg: "#FFFFFF", scale: 0.56 },
  "deutsche-post": { slug: "deutschepost", bg: "#FFCC00", fg: "#111111", scale: 0.56 },
  "hermes-parcel": { slug: "hermes", bg: "#0091CD", fg: "#FFFFFF", scale: 0.56 },
  "waze": { slug: "waze", bg: "#33CCFF", fg: "#111111", scale: 0.56 },
  "flightaware": { slug: "flightaware", bg: "#19315B", fg: "#FFFFFF", scale: 0.56 },
  "foursquare": { slug: "foursquare", bg: "#3333FF", fg: "#FFFFFF", scale: 0.56 },
  "air-serbia": { slug: "airserbia", bg: "#0E203F", fg: "#FFFFFF", scale: 0.56 },
  "coca-cola": { slug: "cocacola", bg: "#D00013", fg: "#FFFFFF", scale: 0.56 },
  "red-bull": { slug: "redbull", bg: "#DB0A40", fg: "#FFFFFF", scale: 0.56 },
  "monster-energy": { slug: "monster", bg: "#6D4C9F", fg: "#FFFFFF", scale: 0.56 },
  "unilever": { slug: "unilever", bg: "#1F36C7", fg: "#FFFFFF", scale: 0.56 },
  "co-op-uk": { slug: "coop", bg: "#00B1E7", fg: "#111111", scale: 0.56 },
  "iceland-foods": { slug: "iceland", bg: "#CC092F", fg: "#FFFFFF", scale: 0.56 },
  "hellofresh": { slug: "hellofresh", bg: "#99CC33", fg: "#111111", scale: 0.56 },
  "intermarche": { slug: "intermarche", bg: "#E2001A", fg: "#FFFFFF", scale: 0.56 },
  "picnic-grocery": { slug: "picnic", bg: "#E1171E", fg: "#FFFFFF", scale: 0.56 },
  "farfetch": { slug: "farfetch", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "stockx": { slug: "stockx", bg: "#006340", fg: "#FFFFFF", scale: 0.56 },
  "macys": { slug: "macys", bg: "#E21A2C", fg: "#FFFFFF", scale: 0.56 },
  "saturn-de": { slug: "saturn", bg: "#EB680B", fg: "#FFFFFF", scale: 0.56 },
  "boulanger": { slug: "boulanger", bg: "#FD5300", fg: "#FFFFFF", scale: 0.56 },
  "darty": { slug: "darty", bg: "#EB1B23", fg: "#FFFFFF", scale: 0.56 },
  "motorola": { slug: "motorola", bg: "#E1140A", fg: "#FFFFFF", scale: 0.56 },
  "nokia": { slug: "nokia", bg: "#005AFF", fg: "#FFFFFF", scale: 0.56 },
  "ericsson": { slug: "ericsson", bg: "#0082F0", fg: "#FFFFFF", scale: 0.56 },
  "qualcomm": { slug: "qualcomm", bg: "#3253DC", fg: "#FFFFFF", scale: 0.56 },
  "broadcom": { slug: "broadcom", bg: "#E31837", fg: "#FFFFFF", scale: 0.56 },
  "western-digital": { slug: "westerndigital", bg: "#995DFF", fg: "#FFFFFF", scale: 0.56 },
  "seagate": { slug: "seagate", bg: "#6EBE49", fg: "#111111", scale: 0.56 },
  "sandisk": { slug: "sandisk", bg: "#ED1C24", fg: "#FFFFFF", scale: 0.56 },
  "kingston": { slug: "kingstontechnology", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "synology": { slug: "synology", bg: "#B5B5B6", fg: "#111111", scale: 0.56 },
  "qnap": { slug: "qnap", bg: "#0C2E82", fg: "#FFFFFF", scale: 0.56 },
  "ubiquiti": { slug: "ubiquiti", bg: "#0559C9", fg: "#FFFFFF", scale: 0.56 },
  "tp-link": { slug: "tplink", bg: "#4ACBD6", fg: "#111111", scale: 0.56 },
  "netgear": { slug: "netgear", bg: "#2C262D", fg: "#FFFFFF", scale: 0.56 },
  "cisco": { slug: "cisco", bg: "#1BA0D7", fg: "#FFFFFF", scale: 0.56 },
  "audio-technica": { slug: "audiotechnica", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "yamaha-music": { slug: "yamahacorporation", bg: "#4B1E78", fg: "#FFFFFF", scale: 0.56 },
  "pioneer-dj": { slug: "pioneerdj", bg: "#1A1928", fg: "#FFFFFF", scale: 0.56 },
  "leica": { slug: "leica", bg: "#E20612", fg: "#FFFFFF", scale: 0.56 },
  "elgato": { slug: "elgato", bg: "#101010", fg: "#FFFFFF", scale: 0.56 },
  "msi-tech": { slug: "msi", bg: "#FF0000", fg: "#FFFFFF", scale: 0.56 },
  "sharp-jp": { slug: "sharp", bg: "#99CC00", fg: "#111111", scale: 0.56 },
  "toshiba": { slug: "toshiba", bg: "#FF0000", fg: "#FFFFFF", scale: 0.56 },
  "hitachi": { slug: "hitachi", bg: "#E60027", fg: "#FFFFFF", scale: 0.56 },
  "nec-jp": { slug: "nec", bg: "#1414A0", fg: "#FFFFFF", scale: 0.56 },
  "fujitsu": { slug: "fujitsu", bg: "#FF0000", fg: "#FFFFFF", scale: 0.56 },
  "epson": { slug: "epson", bg: "#003399", fg: "#FFFFFF", scale: 0.56 },
  "tomtom": { slug: "tomtom", bg: "#DF1B12", fg: "#FFFFFF", scale: 0.56 },
  "fairphone": { slug: "fairphone", bg: "#4495D1", fg: "#FFFFFF", scale: 0.56 },
  "framework-pc": { slug: "framework", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "formula-1": { slug: "f1", bg: "#E10600", fg: "#FFFFFF", scale: 0.56 },
  "nba": { slug: "nba", bg: "#253B73", fg: "#FFFFFF", scale: 0.56 },
  "mlb": { slug: "mlb", bg: "#041E42", fg: "#FFFFFF", scale: 0.56 },
  "nhl": { slug: "nhl", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "ufc": { slug: "ufc", bg: "#D20A0A", fg: "#FFFFFF", scale: 0.56 },
  "fifa": { slug: "fifa", bg: "#326295", fg: "#FFFFFF", scale: 0.56 },
  "premier-league": { slug: "premierleague", bg: "#360D3A", fg: "#FFFFFF", scale: 0.56 },
  "hbo": { slug: "hbo", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "showtime": { slug: "showtime", bg: "#B10000", fg: "#FFFFFF", scale: 0.56 },
  "starz": { slug: "starz", bg: "#082125", fg: "#FFFFFF", scale: 0.56 },
  "warner-bros": { slug: "warnerbros", bg: "#004DB4", fg: "#FFFFFF", scale: 0.56 },
  "gameloft": { slug: "gameloft", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "nexon": { slug: "nexon", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "atari": { slug: "atari", bg: "#E4202E", fg: "#FFFFFF", scale: 0.56 },
  "shazam": { slug: "shazam", bg: "#0088FF", fg: "#FFFFFF", scale: 0.56 },
  "genius-lyrics": { slug: "genius", bg: "#FFFF64", fg: "#111111", scale: 0.56 },
  "deviantart": { slug: "deviantart", bg: "#05CC47", fg: "#111111", scale: 0.56 },
  "artstation": { slug: "artstation", bg: "#13AFF0", fg: "#111111", scale: 0.56 },
  "behance": { slug: "behance", bg: "#1769FF", fg: "#FFFFFF", scale: 0.56 },
  "dribbble": { slug: "dribbble", bg: "#EA4C89", fg: "#FFFFFF", scale: 0.56 },
  "unsplash": { slug: "unsplash", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "shutterstock": { slug: "shutterstock", bg: "#EE2B24", fg: "#FFFFFF", scale: 0.56 },
  "pexels": { slug: "pexels", bg: "#05A081", fg: "#FFFFFF", scale: 0.56 },
  "flickr": { slug: "flickr", bg: "#0063DC", fg: "#FFFFFF", scale: 0.56 },
  "500px": { slug: "500px", bg: "#222222", fg: "#FFFFFF", scale: 0.56 },
  "vsco": { slug: "vsco", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "pinterest": { slug: "pinterest", bg: "#BD081C", fg: "#FFFFFF", scale: 0.56 },
  "reddit": { slug: "reddit", bg: "#FF4500", fg: "#FFFFFF", scale: 0.56 },
  "snapchat": { slug: "snapchat", bg: "#FFFC00", fg: "#111111", scale: 0.56 },
  "telegram": { slug: "telegram", bg: "#26A5E4", fg: "#FFFFFF", scale: 0.56 },
  "whatsapp": { slug: "whatsapp", bg: "#25D366", fg: "#111111", scale: 0.56 },
  "signal-app": { slug: "signal", bg: "#3B45FD", fg: "#FFFFFF", scale: 0.56 },
  "viber": { slug: "viber", bg: "#7360F2", fg: "#FFFFFF", scale: 0.56 },
  "line-app": { slug: "line", bg: "#00C300", fg: "#111111", scale: 0.56 },
  "kakaotalk": { slug: "kakaotalk", bg: "#FFCD00", fg: "#111111", scale: 0.56 },
  "wechat": { slug: "wechat", bg: "#07C160", fg: "#111111", scale: 0.56 },
  "weibo": { slug: "sinaweibo", bg: "#E6162D", fg: "#FFFFFF", scale: 0.56 },
  "xiaohongshu": { slug: "xiaohongshu", bg: "#FF2442", fg: "#FFFFFF", scale: 0.56 },
  "zhihu": { slug: "zhihu", bg: "#0084FF", fg: "#FFFFFF", scale: 0.56 },
  "douban": { slug: "douban", bg: "#2D963D", fg: "#FFFFFF", scale: 0.56 },
  "indeed": { slug: "indeed", bg: "#003A9B", fg: "#FFFFFF", scale: 0.56 },
  "glassdoor": { slug: "glassdoor", bg: "#00A162", fg: "#FFFFFF", scale: 0.56 },
  "upwork": { slug: "upwork", bg: "#6FDA44", fg: "#111111", scale: 0.56 },
  "fiverr": { slug: "fiverr", bg: "#1DBF73", fg: "#111111", scale: 0.56 },
  "freelancer": { slug: "freelancer", bg: "#29B2FE", fg: "#111111", scale: 0.56 },
  "toptal": { slug: "toptal", bg: "#3863A0", fg: "#FFFFFF", scale: 0.56 },
  "wellfound": { slug: "wellfound", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "product-hunt": { slug: "producthunt", bg: "#DA552F", fg: "#FFFFFF", scale: 0.56 },
  "y-combinator": { slug: "ycombinator", bg: "#F0652F", fg: "#FFFFFF", scale: 0.56 },
  "splunk": { slug: "splunk", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "palo-alto-networks": { slug: "paloaltonetworks", bg: "#F04E23", fg: "#FFFFFF", scale: 0.56 },
  "fortinet": { slug: "fortinet", bg: "#EE3124", fg: "#FFFFFF", scale: 0.56 },
  "snyk": { slug: "snyk", bg: "#4C4A73", fg: "#FFFFFF", scale: 0.56 },
  "sonarqube": { slug: "sonarqube", bg: "#4E9BCD", fg: "#FFFFFF", scale: 0.56 },
  "hashicorp": { slug: "hashicorp", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "red-hat": { slug: "redhat", bg: "#EE0000", fg: "#FFFFFF", scale: 0.56 },
  "canonical": { slug: "canonical", bg: "#E95420", fg: "#FFFFFF", scale: 0.56 },
  "suse": { slug: "suse", bg: "#0C322C", fg: "#FFFFFF", scale: 0.56 },
  "vmware": { slug: "vmware", bg: "#607078", fg: "#FFFFFF", scale: 0.56 },
  "citrix": { slug: "citrix", bg: "#452170", fg: "#FFFFFF", scale: 0.56 },
  "hostinger": { slug: "hostinger", bg: "#673DE6", fg: "#FFFFFF", scale: 0.56 },
  "wp-engine": { slug: "wpengine", bg: "#0ECAD4", fg: "#111111", scale: 0.56 },
  "kinsta": { slug: "kinsta", bg: "#5333ED", fg: "#FFFFFF", scale: 0.56 },
  "cpanel": { slug: "cpanel", bg: "#FF6C2C", fg: "#FFFFFF", scale: 0.56 },
  "plesk": { slug: "plesk", bg: "#52BBE6", fg: "#111111", scale: 0.56 },
  "circleci": { slug: "circleci", bg: "#343434", fg: "#FFFFFF", scale: 0.56 },
  "travis-ci": { slug: "travisci", bg: "#3EAAAF", fg: "#FFFFFF", scale: 0.56 },
  "sauce-labs": { slug: "saucelabs", bg: "#3DDC91", fg: "#111111", scale: 0.56 },
  "airbyte": { slug: "airbyte", bg: "#615EFF", fg: "#FFFFFF", scale: 0.56 },
  "dbt-labs": { slug: "dbt", bg: "#FF694B", fg: "#FFFFFF", scale: 0.56 },
  "looker": { slug: "looker", bg: "#4285F4", fg: "#FFFFFF", scale: 0.56 },
  "metabase": { slug: "metabase", bg: "#509EE3", fg: "#FFFFFF", scale: 0.56 },
  "retool": { slug: "retool", bg: "#3D3D3D", fg: "#FFFFFF", scale: 0.56 },
  "glide-apps": { slug: "glide", bg: "#18BED4", fg: "#111111", scale: 0.56 },
  "carrd": { slug: "carrd", bg: "#596CAF", fg: "#FFFFFF", scale: 0.56 },
  "tuta-mail": { slug: "tuta", bg: "#850122", fg: "#FFFFFF", scale: 0.56 },
  "zoho": { slug: "zoho", bg: "#E42527", fg: "#FFFFFF", scale: 0.56 },
  "livechat": { slug: "livechat", bg: "#FF5100", fg: "#FFFFFF", scale: 0.56 },
  "greenhouse-hr": { slug: "greenhouse", bg: "#24A47F", fg: "#FFFFFF", scale: 0.56 },
  "dovetail": { slug: "dovetail", bg: "#190041", fg: "#FFFFFF", scale: 0.56 },
  "excalidraw": { slug: "excalidraw", bg: "#6965DB", fg: "#FFFFFF", scale: 0.56 },
  "prezi": { slug: "prezi", bg: "#3181FF", fg: "#FFFFFF", scale: 0.56 },
  "autodesk": { slug: "autodesk", bg: "#000000", fg: "#FFFFFF", scale: 0.56 },
  "gsk": { slug: "gsk", bg: "#F36633", fg: "#FFFFFF", scale: 0.56 },
  "abbott": { slug: "abbott", bg: "#008FC7", fg: "#FFFFFF", scale: 0.56 },
  "ge-health": { slug: "generalelectric", bg: "#0870D8", fg: "#FFFFFF", scale: 0.56 },
  "caterpillar": { slug: "caterpillar", bg: "#FFCD11", fg: "#111111", scale: 0.56 },
  "john-deere": { slug: "johndeere", bg: "#367C2B", fg: "#FFFFFF", scale: 0.56 },
  "schneider-electric": { slug: "schneiderelectric", bg: "#3DCD58", fg: "#111111", scale: 0.56 },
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
  wolt: { kind: "merchant", page: "https://wolt.com/en", find: "aria-label=\"Wolt\"", bg: "#FFFFFF", border: "#E0F2FE", pad: 18 },
  // The site paints this wordmark white through CSS on the <svg>, which the tile drops.
  "hbo-max": { kind: "merchant", page: "https://www.hbomax.com/", find: "aria-labelledby=\"bundle-logo-max-title\"", recolor: { 'class="cls-1"': 'fill="#FFFFFF"' }, bg: "#000000", border: null, pad: 14 },
  kotak: { kind: "bank", file: "https://www.kotak.bank.in/content/dam/Kotak/svg-icons/kotak-header-logo.svg" },
  techcombank: { kind: "bank", file: "https://techcombank.com/content/dam/techcombank/public-site/seo/techcombank_logo_svg_86201e50d1.svg" },
  "asn-bank": { kind: "bank", file: "https://static.asn.nl/illustration/logo-asn.svg" },
  "line-bk": { kind: "bank", file: "https://www.linebk.com/static/img/logo.svg" },
  "emirates-nbd": { kind: "bank", file: "https://www.emiratesnbd.com/-/media/enbd/images/logos/horizontal_logo.svg", recolor: { "#fefefe": "#0033A0" } },
  "yapi-kredi": { kind: "bank", file: "https://assets.yapikredi.com.tr/WebSite/_assets/img/Yapikredi_logo.svg" },
  yuh: { kind: "bank", page: "https://www.yuh.com/en/", find: 'viewBox="0 0 74.002 52.115"', recolor: { currentColor: "#1A1A1A" } },
  "wio-bank": { kind: "bank", page: "https://wio.io/", find: 'viewBox="0 0 64 26"' },
  accor: { kind: "merchant", file: "https://group.accor.com/_next/static/media/accor-logo.2_z53pbi7ds4u.svg", bg: "#1B223C", border: null, pad: 22 },
  bp: { kind: "merchant", page: "https://www.bp.com/", find: 'viewBox="0 0 34 34"', bg: "#FFFFFF", border: "#E2E8F0", pad: 16 },
  "luckin-coffee": { kind: "merchant", file: "https://web.luckincdn.com/default/assets/logo2-9d412147.svg", bg: "#0022AB", border: null, pad: 14 },
  ampol: { kind: "merchant", file: "https://www.ampol.com.au/stardust/logos/ampol_nav_logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 18 },
  starhub: { kind: "merchant", file: "https://www.starhub.com/etc.clientlibs/designs/starhub/clientlibs/resources/img/sh-logo.svg", bg: "#111111", border: null, pad: 18 },
  conad: { kind: "merchant", file: "https://www.conad.it/assets/icons/conad-logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "al-othaim": { kind: "merchant", file: "https://www.othaimmarkets.com/api/svgurl/l7jj78cw6vpe/5rvw3PGe0yeQuH85lj0yN9/2fe5bacdedc98cdade9acbea0b3b144c/othaim-logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "px-mart": { kind: "merchant", file: "https://www.pxmart.com.tw/_next/static/media/logo-pxmart.890788ed.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 10 },
  thsr: { kind: "merchant", file: "https://www.thsrc.com.tw/Common/assets/img/logo/logo.svg", bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  migrolino: { kind: "merchant", page: "https://www.migrolino.ch/", find: 'viewBox="0 0 1539 393"', bg: "#FFFFFF", border: "#E2E8F0", pad: 12 },
  "k-kiosk": { kind: "merchant", page: "https://kkiosk.ch/de", find: 'viewBox="0 0 381.7 83.01"', recolor: { currentColor: "#111111" }, bg: "#FFFFFF", border: "#E2E8F0", pad: 12 },
  "transport-nsw": { kind: "merchant", page: "https://transportnsw.info/", find: 'viewBox="0 0 117 56"', bg: "#FFFFFF", border: "#E2E8F0", pad: 14 },
  "cold-storage": { kind: "merchant", file: "https://csp.coldstorage.com.sg//media/uploads/files/d8d74c6d1bd6be291de9a51b402668de.svg", bg: "#006B3F", border: null, pad: 14 },
  "vietnam-airlines": { kind: "merchant", file: "https://www.vietnamairlines.com/content/dam/vna/logos/vna-logo.svg", bg: "#005E80", border: null, pad: 12 },
  wise: { kind: "bank", page: "https://wise.com/", find: "NavigationDesktop_navigation_primary__logo", recolor: { "var\\(--color-interactive-primary\\)": "#163300" } },
  swedbank: { kind: "bank", file: "https://www.swedbank.se/content/dam/global/brand/logotypes/8999-swedbank-logo-default.svg" },
  "idfc-first-bank": { kind: "bank", file: "https://www.idfcfirst.bank.in/content/dam/idfcfirstbank/images/n1/idfc-first-bank-new-logo.svg" },
  "garanti-bbva": { kind: "bank", file: "https://www.garantibbva.com.tr/content/experience-fragments/public-website/en/site/header/master1/_jcr_content/root/header/headerdesktop/image.coreimg.svg/1699885849081/logo.svg" },
  "hk-express": { kind: "merchant", file: "https://www.hkexpress.com/edge/media/Homepage/HKE---Logo.svg", bg: "#FFFFFF", border: "#F3E8FF", pad: 12 },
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
for (const country of readdirSync(join(root, "data/countries")).filter((c) => !c.startsWith("."))) {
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
    let raw = inlineClassFills(await fetchText(url));
    if (cfg.viewBox) raw = raw.replace(/viewBox="[^"]*"/, `viewBox="${cfg.viewBox}"`);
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
