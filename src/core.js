// Core lookup and international card statement enrichment engine.
// Zero dependencies. `countries`, `banks`, `merchants`, `networks`, `categories`,
// `atlas`, and `aggregators` are injected by scripts/build.mjs from data/.

const countryByCode = new Map(countries.map((c) => [c.code, c]));
const bankById = new Map(banks.map((b) => [b.id, b]));
const merchantById = new Map(merchants.map((m) => [m.id, m]));
const networkById = new Map(networks.map((n) => [n.id, n]));
const categoryById = new Map(categories.map((c) => [c.id, c]));
const atlasById = new Map(atlas.map((a) => [a.id, a]));

export const regions = ["global", ...countries.map((c) => c.code)];

export function getCountry(code) {
  return countryByCode.get(String(code || "").toLowerCase());
}

export function getBank(id) {
  return bankById.get(id);
}

export function getMerchant(id) {
  return merchantById.get(id);
}

export function getNetwork(id) {
  return networkById.get(id);
}

export function getCategory(id) {
  return categoryById.get(id);
}

export function getAtlas(id) {
  return atlasById.get(id);
}

export function getCategoryByMcc(mcc) {
  if (!mcc) return undefined;
  const code = String(mcc).trim();
  return categories.find((c) => c.mccs.includes(code));
}

export function getCountryPack(countryCode) {
  const code = String(countryCode || "").toLowerCase();
  return {
    country: getCountry(code) || { code },
    banks: banks.filter((b) => b.country === code),
    merchants: merchants.filter((m) => m.country === code || m.country === "global"),
    atlas: atlas.filter((a) => a.country === code),
  };
}

/** Backward-compatible alias for getCountryPack */
export function getRegionPack(region) {
  const code = String(region || "").toLowerCase() === "uk" ? "gb" : String(region || "").toLowerCase();
  const pack = getCountryPack(code);
  return { region: code, ...pack };
}

/**
 * Resolve asset path/URL for any AtlasLogo entry.
 * `variant`: "color" | "mono" (banks) OR "line" | "duotone" | "seal" (atlas).
 */
export function logoUrl(entry, baseUrl = "/logos", variant = "color") {
  if (!entry) return undefined;
  const pick =
    entry.logos &&
    (entry.logos[variant] || entry.logos.color || entry.logos.duotone || entry.logos.line || entry.logos.icon);
  const file = entry.logo ? entry.logo.file : pick ? pick.file : undefined;
  if (!file) return undefined;
  return trimTrailingSlashes(String(baseUrl ?? "/logos")) + "/" + file;
}

// A loop, not /\/+$/, which backtracks quadratically on long runs of "/".
function trimTrailingSlashes(s) {
  let end = s.length;
  while (end > 0 && s[end - 1] === "/") end--;
  return s.slice(0, end);
}

/** Normalize text to ASCII lowercase alphanumeric word tokens. */
export function tokens(text) {
  if (text == null) return [];
  return String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export function stripAggregator(statement) {
  const raw = String(statement ?? "").trim();
  const upper = raw.toUpperCase();
  for (const agg of aggregators) {
    for (const prefix of agg.prefixes) {
      const p = prefix.toUpperCase();
      if (upper.startsWith(p)) {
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

let cachedIndex;
function merchantIndex() {
  if (!cachedIndex) {
    cachedIndex = merchants.map((merchant) => {
      const seen = new Set();
      const rawTerms = [merchant.name, ...(merchant.aliases || [])];
      if (merchant.domain) rawTerms.push(merchant.domain);
      const aliasTokens = rawTerms
        .map((t) => ({ raw: t, words: tokens(t) }))
        .filter((x) => {
          if (x.words.length === 0) return false;
          const key = x.words.join(" ");
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      return {
        merchant,
        aliases: aliasTokens,
        notWith: (merchant.notWith || []).map(tokens).filter((w) => w.length > 0),
      };
    });
  }
  return cachedIndex;
}

function sameWords(a, b) {
  return a.length === b.length && a.every((w, i) => w === b[i]);
}

function firstIndex(needle, haystack) {
  for (let start = 0; start + needle.length <= haystack.length; start++) {
    let ok = true;
    for (let i = 0; i < needle.length; i++) {
      if (haystack[start + i] !== needle[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return start;
  }
  return undefined;
}

function normalizeCountryCode(c) {
  if (!c) return null;
  const code = String(c).toLowerCase();
  return code === "uk" ? "gb" : code;
}

/**
 * Enrich a raw international card statement string into a structured merchant match.
 * @param {string} statement Raw statement text (e.g. "LAWSON SHIBUYA TOKYO JP")
 * @param {{ country?: string, countries?: string[], region?: string, regions?: string[], mcc?: string }} [options]
 */
export function matchMerchant(statement, options = {}) {
  const { aggregator, aggregatorName, cleaned } = stripAggregator(statement);
  const words = tokens(cleaned);
  if (words.length === 0) return null;
  const compact = words.join("");

  const listOpt = options.countries || options.regions;
  const singleOpt = normalizeCountryCode(options.country || options.region);

  const allowedCountries = listOpt
    ? new Set(["global", ...listOpt.map(normalizeCountryCode).filter(Boolean)])
    : singleOpt && singleOpt !== "all"
      ? new Set(["global", singleOpt])
      : null;

  const preferredCountry = singleOpt && singleOpt !== "all" ? singleOpt : null;
  const hintMcc = options.mcc ? String(options.mcc).trim() : null;

  let best = null;
  for (const entry of merchantIndex()) {
    const m = entry.merchant;
    if (allowedCountries && !allowedCountries.has(m.country)) continue;
    if (entry.notWith.some((nw) => firstIndex(nw, words) !== undefined)) continue;

    for (const alias of entry.aliases) {
      const joined = alias.words.join("");
      // A bare 1–3 letter word (au, DM, BT, ANA) is ordinary text abroad ("AU BON PAIN", "DM AUTO REPAIR"),
      // so a country brand's short alias only counts when the caller says which country the card is from.
      if (joined.length <= 3 && m.country !== "global" && !allowedCountries && /^[a-z0-9]+$/i.test(alias.raw)) continue;
      let start;
      if (joined.length <= 2) {
        // Short aliases (H&M, BT, DM) only count as the statement's first words, where real descriptors put them.
        start = sameWords(words.slice(0, alias.words.length), alias.words) ? 0 : undefined;
      } else if (compact === joined) {
        start = 0;
      } else {
        start = firstIndex(alias.words, words);
      }
      if (start === undefined) continue;

      const length = joined.length;
      const countryBoost = preferredCountry && m.country === preferredCountry ? 1 : 0;
      const mccBoost = hintMcc && m.mccs.includes(hintMcc) ? 1 : 0;
      const score = 1000 - start * 40 + length * 8 + countryBoost * 15 + mccBoost * 25;

      if (!best || score > best.score) {
        best = { merchant: m, matchedAlias: alias.raw, start, length, score };
      }
    }
  }

  if (!best) return null;
  const confidence = Math.min(
    0.99,
    Number((0.78 + Math.min(0.16, best.length * 0.015) + (best.start === 0 ? 0.05 : 0)).toFixed(2))
  );
  const category = getCategory(best.merchant.category) || getCategoryByMcc(hintMcc) || null;

  return {
    merchant: best.merchant,
    category,
    aggregator,
    aggregatorName,
    cleaned,
    matchedAlias: best.matchedAlias,
    country: best.merchant.country,
    region: best.merchant.country,
    confidence,
  };
}
