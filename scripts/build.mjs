// Zero-dependency builder & strict validator for AtlasLogo Country Packs + Global + Open City Atlas.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const dist = join(root, "dist");

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, "countries"), { recursive: true });
mkdirSync(join(dist, "svelte"), { recursive: true });

const errors = [];
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const HEX = /^#[0-9A-F]{6}$/;
const UNSAFE_SVG = /<script\b|\bon[a-z]+\s*=|javascript:|<foreignObject\b/i;

const removed = new Set(readJson("data/removed.json"));
const aggregators = readJson("data/global/aggregators.json");
const categoriesRaw = readJson("data/global/categories.json");
const networksRaw = readJson("data/global/networks.json");
const atlasRaw = readJson("data/global/atlas.json");
const globalMerchantsRaw = readJson("data/global/merchants.json").map((m) => ({ ...m, country: "global", region: "global" }));

const countriesDir = join(root, "data/countries");
const countryCodes = readdirSync(countriesDir)
  .filter((name) => !name.startsWith("."))
  .sort();

const countries = [];
const banksRaw = [];
const countryMerchantsRaw = [];

for (const code of countryCodes) {
  const cMetaPath = join(countriesDir, code, "country.json");
  if (!existsSync(cMetaPath)) {
    errors.push(`country:${code} missing country.json`);
    continue;
  }
  const cMeta = JSON.parse(readFileSync(cMetaPath, "utf8"));
  countries.push(cMeta);

  const bPath = join(countriesDir, code, "banks.json");
  if (existsSync(bPath)) {
    for (const b of JSON.parse(readFileSync(bPath, "utf8"))) {
      banksRaw.push({ ...b, country: code, region: code });
    }
  }
  const mPath = join(countriesDir, code, "merchants.json");
  if (existsSync(mPath)) {
    for (const m of JSON.parse(readFileSync(mPath, "utf8"))) {
      countryMerchantsRaw.push({ ...m, country: code, region: code });
    }
  }
}

const merchantsRaw = [...globalMerchantsRaw, ...countryMerchantsRaw];

function checkSvgSafety(relLogoPath) {
  const full = join(root, "logos", relLogoPath);
  if (!existsSync(full)) {
    errors.push(`Missing asset file: logos/${relLogoPath}`);
    return null;
  }
  if (relLogoPath.endsWith(".svg")) {
    const content = readFileSync(full, "utf8");
    if (UNSAFE_SVG.test(content)) {
      errors.push(`Unsafe SVG detected (script/event handler): logos/${relLogoPath}`);
    }
  }
  return relLogoPath;
}

function validateIds(kind, list, colorFields) {
  const seen = new Set();
  for (const item of list) {
    const label = `${kind}:${item.id ?? "?"}`;
    if (!ID.test(item.id || "")) errors.push(`${label} id must be lowercase kebab-case`);
    if (removed.has(item.id)) errors.push(`${label} is listed in data/removed.json and cannot be re-added`);
    if (seen.has(item.id)) errors.push(`${label} duplicate id`);
    seen.add(item.id);
    if (!item.name) errors.push(`${label} missing name`);
    for (const field of colorFields) {
      if (!HEX.test(item[field] || "")) errors.push(`${label} ${field} must be uppercase #RRGGBB`);
    }
  }
}

validateIds("category", categoriesRaw, ["color"]);
validateIds("network", networksRaw, ["color", "accent"]);
validateIds("bank", banksRaw, ["color", "accent"]);
validateIds("merchant", merchantsRaw, ["background", "foreground"]);
validateIds("atlas", atlasRaw, ["accent"]);

const categorySet = new Set(categoriesRaw.map((c) => c.id));
for (const m of merchantsRaw) {
  if (!categorySet.has(m.category)) {
    errors.push(`merchant:${m.id} references unknown category "${m.category}"`);
  }
  if (!Array.isArray(m.mccs) || m.mccs.length === 0) {
    errors.push(`merchant:${m.id} must have at least one MCC code`);
  }
}

const categories = categoriesRaw.map((c) => ({
  ...c,
  logo: { file: checkSvgSafety(`categories/${c.id}.svg`), format: "svg" },
}));

const networks = networksRaw.map((n) => ({
  ...n,
  logo: { file: checkSvgSafety(`networks/${n.id}.svg`), format: "svg" },
}));

const atlas = atlasRaw.map((a) => ({
  ...a,
  logos: {
    line: { file: checkSvgSafety(`atlas/${a.id}-line.svg`), format: "svg" },
    duotone: { file: checkSvgSafety(`atlas/${a.id}-duotone.svg`), format: "svg" },
    seal: { file: checkSvgSafety(`atlas/${a.id}-seal.svg`), format: "svg" },
  },
}));

const banks = banksRaw.map((b) => {
  const colorFile = existsSync(join(root, `logos/banks/${b.id}.svg`))
    ? `banks/${b.id}.svg`
    : `banks/${b.id}.png`;
  const monoFile = existsSync(join(root, `logos/banks/${b.id}-mono.svg`))
    ? `banks/${b.id}-mono.svg`
    : null;
  checkSvgSafety(colorFile);
  if (monoFile) checkSvgSafety(monoFile);
  return {
    ...b,
    logos: {
      color: { file: colorFile, format: colorFile.endsWith(".svg") ? "svg" : "png" },
      ...(monoFile ? { mono: { file: monoFile, format: "svg" } } : {}),
    },
  };
});

const merchants = merchantsRaw.map((m) => {
  const file = existsSync(join(root, `logos/merchants/${m.id}.svg`))
    ? `merchants/${m.id}.svg`
    : `merchants/${m.id}.png`;
  checkSvgSafety(file);
  return {
    ...m,
    aliases: m.aliases || [],
    logo: { file, format: file.endsWith(".svg") ? "svg" : "png" },
  };
});

if (errors.length > 0) {
  console.error("AtlasLogo build validation failed:\n" + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}

const pkg = readJson("package.json");
const meta = {
  version: pkg.version,
  countries,
  aggregators,
  categories,
  networks,
  atlas,
  banks,
  merchants,
};

writeFileSync(join(dist, "meta.json"), JSON.stringify(meta, null, 2) + "\n");

// Emit modular Country Pack JSONs (dist/countries/<iso2>.json)
for (const c of countries) {
  const pack = {
    version: pkg.version,
    country: c,
    banks: banks.filter((b) => b.country === c.code),
    merchants: merchants.filter((m) => m.country === c.code),
    atlas: atlas.filter((a) => a.country === c.code),
  };
  writeFileSync(join(dist, `countries/${c.code}.json`), JSON.stringify(pack, null, 2) + "\n");
}

const coreSrc = readFileSync(join(root, "src/core.js"), "utf8");
const dataPrelude = `export const version = ${JSON.stringify(pkg.version)};
export const countries = ${JSON.stringify(countries)};
export const aggregators = ${JSON.stringify(aggregators)};
export const categories = ${JSON.stringify(categories)};
export const networks = ${JSON.stringify(networks)};
export const atlas = ${JSON.stringify(atlas)};
export const banks = ${JSON.stringify(banks)};
export const merchants = ${JSON.stringify(merchants)};
`;

writeFileSync(join(dist, "index.js"), dataPrelude + "\n" + coreSrc);

const cjsBody = (dataPrelude + "\n" + coreSrc)
  .replace(/export const /g, "const ")
  .replace(/export function /g, "function ");
const cjsExports = `module.exports = {
  version,
  countries,
  regions,
  aggregators,
  categories,
  networks,
  atlas,
  banks,
  merchants,
  getCountry,
  getBank,
  getMerchant,
  getNetwork,
  getCategory,
  getAtlas,
  getCategoryByMcc,
  getCountryPack,
  getRegionPack,
  logoUrl,
  tokens,
  stripAggregator,
  matchMerchant,
};
`;
writeFileSync(join(dist, "index.cjs"), cjsBody + "\n" + cjsExports);

const dts = `export interface AssetFile { file: string; format: "svg" | "png"; }
export interface Country { code: string; name: string; nativeName: string; flag: string; currency: string; accent: string; capital: string; flagshipCity: string | null; }
export interface Aggregator { id: string; name: string; prefixes: string[]; }
export interface Category { id: string; name: string; color: string; mccs: string[]; description: string; logo: AssetFile; }
export interface Network { id: string; name: string; mark: string; color: string; accent: string; website: string; logo: AssetFile; }
export interface AtlasArt { id: string; name: string; country: string; coordinates: string; accent: string; description: string; logos: { line: AssetFile; duotone: AssetFile; seal: AssetFile }; }
export interface Bank { id: string; name: string; mark: string; color: string; accent: string; country: string; region: string; website: string; logos: { color: AssetFile; mono?: AssetFile }; }
export interface Merchant { id: string; name: string; mark: string; background: string; foreground: string; domain: string; category: string; country: string; region: string; mccs: string[]; aliases: string[]; notWith?: string[]; logo: AssetFile; }
export interface MatchOptions { country?: string; countries?: string[]; region?: string; regions?: string[]; mcc?: string; }
export interface MatchResult { merchant: Merchant; category: Category | null; aggregator: string | null; aggregatorName: string | null; cleaned: string; matchedAlias: string; country: string; region: string; confidence: number; }

export declare const version: string;
export declare const countries: Country[];
export declare const regions: string[];
export declare const aggregators: Aggregator[];
export declare const categories: Category[];
export declare const networks: Network[];
export declare const atlas: AtlasArt[];
export declare const banks: Bank[];
export declare const merchants: Merchant[];

export declare function getCountry(code: string): Country | undefined;
export declare function getBank(id: string): Bank | undefined;
export declare function getMerchant(id: string): Merchant | undefined;
export declare function getNetwork(id: string): Network | undefined;
export declare function getCategory(id: string): Category | undefined;
export declare function getAtlas(id: string): AtlasArt | undefined;
export declare function getCategoryByMcc(mcc: string): Category | undefined;
export declare function getCountryPack(countryCode: string): { country: Country; banks: Bank[]; merchants: Merchant[]; atlas: AtlasArt[] };
export declare function getRegionPack(region: string): { region: string; country: Country; banks: Bank[]; merchants: Merchant[]; atlas: AtlasArt[] };
export declare function logoUrl(entry: Bank | Merchant | Network | Category | AtlasArt | undefined, baseUrl?: string, variant?: "color" | "mono" | "line" | "duotone" | "seal"): string | undefined;
export declare function tokens(text: string): string[];
export declare function stripAggregator(statement: string): { aggregator: string | null; aggregatorName: string | null; cleaned: string };
export declare function matchMerchant(statement: string, options?: MatchOptions): MatchResult | null;
`;
writeFileSync(join(dist, "index.d.ts"), dts);
writeFileSync(join(dist, "index.d.cts"), dts);

writeFileSync(join(dist, "react.js"), readFileSync(join(root, "src/react.js"), "utf8"));
writeFileSync(
  join(dist, "react.d.ts"),
  `import type { ReactNode, CSSProperties } from "react";
import type { Bank, Merchant, Network, Category } from "./index.js";
export declare function AtlasLogoProvider(props: { baseUrl?: string; children?: ReactNode }): ReactNode;
export declare function MerchantTile(props: { merchant: string | Merchant; size?: number; radius?: number; src?: string; alt?: string; style?: CSSProperties }): ReactNode;
export declare function BankLogo(props: { bank: string | Bank; height?: number; variant?: "color" | "mono"; src?: string; alt?: string; style?: CSSProperties }): ReactNode;
export declare function NetworkBadge(props: { network: string | Network; height?: number; src?: string; alt?: string; style?: CSSProperties }): ReactNode;
export declare function CategoryIcon(props: { category: string | Category; size?: number; color?: string; src?: string; style?: CSSProperties }): ReactNode;
`
);

writeFileSync(join(dist, "vue.js"), readFileSync(join(root, "src/vue.js"), "utf8"));
writeFileSync(
  join(dist, "vue.d.ts"),
  `export declare const atlaslogoPlugin: { install(app: any, options?: { baseUrl?: string }): void };
export declare const MerchantTile: any;
export declare const BankLogo: any;
export declare const NetworkBadge: any;
export declare const CategoryIcon: any;
`
);

writeFileSync(join(dist, "svelte/index.js"), readFileSync(join(root, "src/svelte/index.js"), "utf8"));
writeFileSync(
  join(dist, "svelte/index.d.ts"),
  `export declare function setLogoBaseUrl(url: string): void;
export declare function getLogoBaseUrl(): string;
export declare function resolveBankUrl(id: string, variant?: "color" | "mono"): string | undefined;
export declare function resolveMerchantUrl(id: string): string | undefined;
export declare function resolveNetworkUrl(id: string): string | undefined;
export declare function resolveCategoryUrl(id: string): string | undefined;
`
);

console.log(
  `Built AtlasLogo v${pkg.version}: ${countries.length} countries [${countryCodes.join(", ")}], ${banks.length} banks, ${merchants.length} merchants, ${networks.length} networks, ${categories.length} MIT icons, ${atlas.length} City Atlas sets.`
);
