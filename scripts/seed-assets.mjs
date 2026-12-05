// Generates original MIT 24x24 category line icons and clean placeholder monogram
// SVGs for banks, networks, and merchants that do not yet have an official press-kit file.
// Zero dependencies. Safe to re-run: never overwrites existing official assets.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));

for (const dir of [
  "logos/categories",
  "logos/banks",
  "logos/networks",
  "logos/merchants",
  "extra",
]) {
  mkdirSync(join(root, dir), { recursive: true });
}

// AtlasLogo icon system: 24px grid, 1.5 round stroke, familiar shapes, one colour (currentColor).
const CATEGORY_PATHS = {
  groceries:
    '<path d="M4 9.5h16l-1.4 8.3a2 2 0 0 1-2 1.7H7.4a2 2 0 0 1-2-1.7Z"/><path d="M8.5 9.5 11 4.5"/><path d="M15.5 9.5 13 4.5"/><path d="M9.5 13v3"/><path d="M14.5 13v3"/>',
  dining:
    '<path d="M7 3v5.5a2 2 0 0 0 4 0V3"/><path d="M9 3v18"/><path d="M17 21V3c-1.9 1.1-3 3.4-3 6v3.5h3"/>',
  coffee:
    '<path d="M4.5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5Z"/><path d="M16.5 10.5h1.25a2.25 2.25 0 0 1 0 4.5H16.4"/><path d="M8.5 3.5V6"/><path d="M12.5 3.5V6"/>',
  transport:
    '<rect x="5" y="3.5" width="14" height="14" rx="2.5"/><path d="M5 11h14"/><path d="M8 17.5v3"/><path d="M16 17.5v3"/><path d="M8.5 14.2h.01" stroke-width="2.2"/><path d="M15.5 14.2h.01" stroke-width="2.2"/>',
  travel:
    '<rect x="3.5" y="7" width="17" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M8 7v13"/><path d="M16 7v13"/>',
  shopping:
    '<path d="M5.5 8h13l-1 11.2a1.5 1.5 0 0 1-1.5 1.3H8a1.5 1.5 0 0 1-1.5-1.3Z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/>',
  streaming:
    '<rect x="3" y="4.5" width="18" height="13" rx="2.5"/><path d="M8.5 20.5h7"/><path d="M10.5 8.5v5l4-2.5Z"/>',
  software:
    '<path d="m8 8-4 4 4 4"/><path d="m16 8 4 4-4 4"/><path d="m13.5 5.5-3 13"/>',
  cloud:
    '<path d="M7 19h10a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0 6.1 11.1 4 4 0 0 0 7 19Z"/>',
  utilities:
    '<path d="M13 2.5 5 13.5h6.5l-1 8 8.5-11h-6.5Z"/>',
  health:
    '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8"/><path d="M8 12h8"/>',
  finance:
    '<path d="M3.5 9 12 4.5 20.5 9Z"/><path d="M6.5 12v5"/><path d="M10.5 12v5"/><path d="M13.5 12v5"/><path d="M17.5 12v5"/><path d="M3.5 20h17"/>',
  entertainment:
    '<path d="M3.5 8.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2V10a2 2 0 0 0 0 4v1.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V14a2 2 0 0 0 0-4Z"/><path d="M14 6.5V8"/><path d="M14 11v2"/><path d="M14 16v1.5"/>',
  education:
    '<path d="M2.5 9.5 12 5l9.5 4.5L12 14Z"/><path d="M6.5 11.6V16c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4.4"/><path d="M21.5 9.5V15"/>',
  housing:
    '<path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19Z"/><path d="M10 20.5V15h4v5.5"/>',
  transfers:
    '<path d="M4 8h15"/><path d="m15.5 4.5 3.5 3.5-3.5 3.5"/><path d="M20 16H5"/><path d="m8.5 12.5-3.5 3.5 3.5 3.5"/>',
};

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function makeCategorySvg(id) {
  const body = CATEGORY_PATHS[id];
  if (!body) throw new Error(`Missing icon path for category ${id}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>\n`;
}

function makeTileSvg({ mark, background, foreground, accent }) {
  const text = (mark || "MK").slice(0, 4).toUpperCase();
  const fontSize = text.length <= 2 ? 44 : text.length === 3 ? 36 : 30;
  const stripe = accent && accent !== background ? `<rect x="0" y="114" width="128" height="14" fill="${accent}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" fill="none">
  <rect width="128" height="128" rx="28" fill="${background}"/>
  ${stripe}
  <text x="64" y="74" text-anchor="middle" fill="${foreground}" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="${fontSize}" font-weight="800" letter-spacing="-0.03em">${esc(text)}</text>
</svg>\n`;
}

function makeWordmarkSvg({ name, mark, color, accent, mono = false }) {
  const fillBg = mono ? "currentColor" : color;
  const fillAccent = mono ? "currentColor" : accent || color;
  const textFill = mono ? "currentColor" : "#0F172A";
  const badgeText = (mark || name.slice(0, 3)).slice(0, 4).toUpperCase();
  const label = name;
  const width = Math.max(180, 64 + label.length * 11);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="48" viewBox="0 0 ${width} 48" fill="none">
  <rect x="2" y="6" width="36" height="36" rx="10" fill="${fillBg}" ${mono ? 'fill-opacity="0.14" stroke="currentColor" stroke-width="2"' : ""}/>
  <circle cx="32" cy="12" r="4" fill="${fillAccent}" ${mono ? 'fill-opacity="0.6"' : ""}/>
  <text x="20" y="29" text-anchor="middle" fill="${mono ? "currentColor" : "#FFFFFF"}" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="${badgeText.length > 3 ? 10 : 12}" font-weight="800">${esc(badgeText)}</text>
  <text x="48" y="30" fill="${textFill}" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" letter-spacing="-0.02em">${esc(label)}</text>
</svg>\n`;
}

function makeNetworkSvg({ mark, color, accent }) {
  const label = (mark || "PAY").slice(0, 4).toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="84" height="52" viewBox="0 0 84 52" fill="none">
  <rect x="1" y="1" width="82" height="50" rx="10" fill="${color}" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
  <rect x="10" y="38" width="22" height="4" rx="2" fill="${accent}"/>
  <text x="42" y="30" text-anchor="middle" fill="#FFFFFF" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="${label.length > 3 ? 15 : 17}" font-weight="800" letter-spacing="0.04em">${esc(label)}</text>
</svg>\n`;
}

const sourcesPath = join(root, "extra/sources.json");
const sources = existsSync(sourcesPath) ? JSON.parse(readFileSync(sourcesPath, "utf8")) : {};

// 1. Original MIT Category icons
for (const cat of read("data/global/categories.json")) {
  const rel = `logos/categories/${cat.id}.svg`;
  writeFileSync(join(root, rel), makeCategorySvg(cat.id));
  sources[rel] = { kind: "category", id: cat.id, status: "original", license: "MIT", author: "AtlasLogo" };
}

// 2. Payment networks
for (const net of read("data/global/networks.json")) {
  const rel = `logos/networks/${net.id}.svg`;
  if (!existsSync(join(root, rel))) {
    writeFileSync(join(root, rel), makeNetworkSvg(net));
    sources[rel] = { kind: "network", id: net.id, status: "placeholder", website: net.website };
  }
}

// 3. Global merchants
for (const m of read("data/global/merchants.json")) {
  const rel = `logos/merchants/${m.id}.svg`;
  if (!existsSync(join(root, rel))) {
    writeFileSync(join(root, rel), makeTileSvg(m));
    sources[rel] = { kind: "merchant", id: m.id, region: "global", status: "placeholder", domain: m.domain };
  }
}

// 4. Country packs (banks & merchants)
const countriesDir = join(root, "data/countries");
for (const country of readdirSync(countriesDir)) {
  const banksFile = join(countriesDir, country, "banks.json");
  if (existsSync(banksFile)) {
    for (const b of JSON.parse(readFileSync(banksFile, "utf8"))) {
      const rel = `logos/banks/${b.id}.svg`;
      const monoRel = `logos/banks/${b.id}-mono.svg`;
      if (!existsSync(join(root, rel))) {
        writeFileSync(join(root, rel), makeWordmarkSvg({ ...b, mono: false }));
        sources[rel] = { kind: "bank", id: b.id, country, status: "placeholder", website: b.website };
      }
      if (!existsSync(join(root, monoRel))) {
        writeFileSync(join(root, monoRel), makeWordmarkSvg({ ...b, mono: true }));
        sources[monoRel] = { kind: "bank-mono", id: b.id, country, status: "placeholder", website: b.website };
      }
    }
  }
  const merchFile = join(countriesDir, country, "merchants.json");
  if (existsSync(merchFile)) {
    for (const m of JSON.parse(readFileSync(merchFile, "utf8"))) {
      const rel = `logos/merchants/${m.id}.svg`;
      if (!existsSync(join(root, rel))) {
        writeFileSync(join(root, rel), makeTileSvg(m));
        sources[rel] = { kind: "merchant", id: m.id, country, status: "placeholder", domain: m.domain };
      }
    }
  }
}

writeFileSync(sourcesPath, JSON.stringify(sources, null, 2) + "\n");
console.log(`Seeded assets and updated extra/sources.json (${Object.keys(sources).length} entries).`);
