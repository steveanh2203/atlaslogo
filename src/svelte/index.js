// Svelte 5 helper module for resolving AtlasLogo asset URLs in Svelte apps.
import { getBank, getCategory, getMerchant, getNetwork, logoUrl } from "../index.js";

let globalBaseUrl = "/logos";

export function setLogoBaseUrl(url) {
  globalBaseUrl = String(url || "/logos").replace(/\/+$/, "");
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
