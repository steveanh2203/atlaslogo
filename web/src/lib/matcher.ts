// Browser-safe TypeScript mirror of AtlasLogo statement enrichment engine using generated catalog.
import catalog from "../generated/catalog.json";

export interface CatalogCountry {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  currency: string;
  accent: string;
  capital: string;
  flagshipCity: string | null;
}

export interface CatalogBank {
  id: string;
  name: string;
  mark: string;
  color: string;
  accent: string;
  country: string;
  region: string;
  website: string;
  logos: { color: { file: string }; mono?: { file: string } };
}

export interface CatalogMerchant {
  id: string;
  name: string;
  mark: string;
  background: string;
  foreground: string;
  domain: string;
  category: string;
  country: string;
  region: string;
  mccs: string[];
  aliases: string[];
  notWith?: string[];
  logo: { file: string };
}

export interface CatalogNetwork {
  id: string;
  name: string;
  mark: string;
  color: string;
  accent: string;
  website: string;
  logo: { file: string };
}

export interface CatalogCategory {
  id: string;
  name: string;
  color: string;
  mccs: string[];
  description: string;
  logo: { file: string };
}

export interface CatalogAtlas {
  id: string;
  name: string;
  country: string;
  coordinates: string;
  accent: string;
  description: string;
  logos: { line: { file: string }; duotone: { file: string }; seal: { file: string } };
}

export interface EnrichedMatch {
  merchant: CatalogMerchant;
  category: CatalogCategory | null;
  aggregator: string | null;
  aggregatorName: string | null;
  cleaned: string;
  matchedAlias: string;
  country: string;
  confidence: number;
}

export const data = catalog as {
  version: string;
  countries: CatalogCountry[];
  aggregators: Array<{ id: string; name: string; prefixes: string[] }>;
  categories: CatalogCategory[];
  networks: CatalogNetwork[];
  atlas: CatalogAtlas[];
  banks: CatalogBank[];
  merchants: CatalogMerchant[];
};

export function tokens(text: string): string[] {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function firstIndex(needle: string[], haystack: string[]): number | undefined {
  for (let start = 0; start + needle.length <= haystack.length; start++) {
    if (needle.every((w, i) => haystack[start + i] === w)) return start;
  }
  return undefined;
}

export function stripAggregator(statement: string) {
  const raw = statement.trim();
  const upper = raw.toUpperCase();
  for (const agg of data.aggregators) {
    for (const prefix of agg.prefixes) {
      if (upper.startsWith(prefix.toUpperCase())) {
        return {
          aggregator: agg.id,
          aggregatorName: agg.name,
          cleaned: raw.slice(prefix.length).trim(),
        };
      }
    }
  }
  return { aggregator: null, aggregatorName: null, cleaned: raw };
}

export function matchMerchantLive(statement: string, country?: string): EnrichedMatch | null {
  const { aggregator, aggregatorName, cleaned } = stripAggregator(statement);
  const words = tokens(cleaned);
  if (words.length === 0) return null;
  const compact = words.join("");
  const normCountry = country && country !== "all" ? (country === "uk" ? "gb" : country.toLowerCase()) : null;
  const allowedCountries = normCountry ? new Set(["global", normCountry]) : null;

  let best: { merchant: CatalogMerchant; matchedAlias: string; start: number; length: number; score: number } | null = null;

  for (const m of data.merchants) {
    if (allowedCountries && !allowedCountries.has(m.country)) continue;
    const notWith = (m.notWith || []).map(tokens).filter((w) => w.length > 0);
    if (notWith.some((nw) => firstIndex(nw, words) !== undefined)) continue;

    const rawTerms = [m.name, ...(m.aliases || []), m.domain].filter(Boolean);
    const seen = new Set<string>();
    for (const term of rawTerms) {
      const aWords = tokens(term);
      if (aWords.length === 0) continue;
      const key = aWords.join(" ");
      if (seen.has(key)) continue;
      seen.add(key);

      const joined = aWords.join("");
      let start: number | undefined;
      if (joined.length <= 2) {
        start = words.length === aWords.length && words.every((w, i) => w === aWords[i]) ? 0 : undefined;
      } else if (compact === joined) {
        start = 0;
      } else {
        start = firstIndex(aWords, words);
      }
      if (start === undefined) continue;

      const length = joined.length;
      const countryBoost = normCountry && m.country === normCountry ? 1 : 0;
      const score = 1000 - start * 40 + length * 8 + countryBoost * 15;
      if (!best || score > best.score) {
        best = { merchant: m, matchedAlias: term, start, length, score };
      }
    }
  }

  if (!best) return null;
  const confidence = Math.min(
    0.99,
    Number((0.78 + Math.min(0.16, best.length * 0.015) + (best.start === 0 ? 0.05 : 0)).toFixed(2))
  );
  const category = data.categories.find((c) => c.id === best!.merchant.category) || null;
  return {
    merchant: best.merchant,
    category,
    aggregator,
    aggregatorName,
    cleaned,
    matchedAlias: best.matchedAlias,
    country: best.merchant.country,
    confidence,
  };
}
