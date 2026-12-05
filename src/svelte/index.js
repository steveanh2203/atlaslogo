// Svelte 5 helper module for resolving AtlasLogo asset URLs in Svelte apps.
import { getBank, getCategory, getMerchant, getNetwork, logoUrl } from "../index.js";

let globalBaseUrl = "/logos";

export function setLogoBaseUrl(url) {
  // A loop, not /\/+$/, which backtracks quadratically on long runs of "/".
  let s = String(url || "/logos");
  while (s.endsWith("/")) s = s.slice(0, -1);
  globalBaseUrl = s;
}

export function getLogoBaseUrl() {
  return globalBaseUrl;
}

export function resolveBankUrl(id, variant = "color") {
  return logoUrl(typeof id === "string" ? getBank(id) : id, globalBaseUrl, variant);
}

export function resolveMerchantUrl(id) {
  return logoUrl(typeof id === "string" ? getMerchant(id) : id, globalBaseUrl);
}

export function resolveNetworkUrl(id) {
  return logoUrl(typeof id === "string" ? getNetwork(id) : id, globalBaseUrl);
}

export function resolveCategoryUrl(id) {
  return logoUrl(typeof id === "string" ? getCategory(id) : id, globalBaseUrl);
}
