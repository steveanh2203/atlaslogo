// Unified view of the generated catalog for the storefront: items, search, asset export, snippets.
import { useState } from "react";
import { data } from "./matcher";

export type AssetKind = "bank" | "merchant" | "network" | "category" | "atlas";

export interface UnifiedItem {
  key: string;
  kind: AssetKind;
  id: string;
  name: string;
  country: string;
  logoFile: string;
  monoFile?: string;
  primaryColor: string;
  secondaryColor?: string;
  category?: string;
  mccs: string[];
  aliases: string[];
  domain?: string;
  website?: string;
  description?: string;
  search: string;
}

export const KIND_LABEL: Record<AssetKind, string> = {
  bank: "Bank",
  merchant: "Merchant",
  network: "Network",
  category: "Icon",
  atlas: "Artwork",
};

export const COUNTRY_LABEL: Record<string, string> = {
  global: "Global",
  ...Object.fromEntries(data.countries.map((c) => [c.code, c.name])),
};
export const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(data.categories.map((c) => [c.id, c.name]));
/** Country packs first, then marks that work everywhere. */
export const COUNTRY_ORDER = [...data.countries.map((c) => c.code), "global"];
export const countryCode = (c: string) => (c === "all" ? "··" : c === "global" ? "GL" : c.toUpperCase());

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();
}

function item(base: Omit<UnifiedItem, "key" | "search">): UnifiedItem {
  const search = normalize(
    [
      base.id,
      base.name,
      base.country,
      COUNTRY_LABEL[base.country],
      base.category,
      base.category ? CATEGORY_LABEL[base.category] : undefined,
      base.domain,
      ...base.aliases,
      ...base.mccs,
    ]
      .filter(Boolean)
      .join(" ")
  );
  return { ...base, key: `${base.kind}:${base.id}`, search };
}

export const allItems: UnifiedItem[] = [
  ...data.banks.map((b) =>
    item({
      kind: "bank",
      id: b.id,
      name: b.name,
      country: b.country,
      logoFile: b.logos.color.file,
      monoFile: b.logos.mono?.file,
      primaryColor: b.color,
      secondaryColor: b.accent,
      category: "finance",
      website: b.website,
      mccs: [],
      aliases: [],
    })
  ),
  ...data.merchants.map((m) =>
    item({
      kind: "merchant",
      id: m.id,
      name: m.name,
      country: m.country,
      logoFile: m.logo.file,
      primaryColor: m.background,
      secondaryColor: m.foreground,
      category: m.category,
      mccs: m.mccs,
      aliases: m.aliases,
      domain: m.domain,
    })
  ),
  ...data.networks.map((n) =>
    item({
      kind: "network",
      id: n.id,
      name: n.name,
      country: "global",
      logoFile: n.logo.file,
      primaryColor: n.color,
      secondaryColor: n.accent,
      category: "finance",
      website: n.website,
      mccs: [],
      aliases: [],
    })
  ),
  ...data.categories.map((c) =>
    item({
      kind: "category",
      id: c.id,
      name: c.name,
      country: "global",
      logoFile: c.logo.file,
      primaryColor: c.color,
      category: c.id,
      mccs: c.mccs,
      aliases: [],
      description: c.description,
    })
  ),
  ...data.atlas.map((a) =>
    item({
      kind: "atlas",
      id: a.id,
      name: a.name,
      country: a.country,
      logoFile: a.logos.seal.file,
      primaryColor: a.accent,
      category: "travel",
      mccs: [],
      aliases: [],
      description: `${a.description} · ${a.coordinates}`,
    })
  ),
];

/** Active industries that have at least one brand, bank, network, or icon, sorted by total count. */
export const INDUSTRIES = data.categories
  .map((c) => ({
    ...c,
    total: allItems.filter((it) => it.category === c.id).length,
  }))
  .filter((c) => c.total > 0)
  .sort((a, b) => b.total - a.total);

export const itemByKey = new Map(allItems.map((it) => [it.key, it]));

export const logoSrc = (file: string) => `/logos/${file}`;

export const fileName = (file: string) => file.split("/").pop() || file;

export function hexToRgb(hex: string): string {
  const n = parseInt(hex.replace("#", ""), 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

export async function fetchSvg(file: string): Promise<string> {
  const res = await fetch(logoSrc(file));
  if (!res.ok) throw new Error(`Could not load ${file}`);
  return res.text();
}

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Rasterises the SVG in the browser so the repo never has to store PNGs. `width` is the long edge. */
export async function downloadPng(file: string, width: number, background?: string): Promise<void> {
  const svg = await fetchSvg(file);
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("SVG failed to render"));
      img.src = url;
    });
    const ratio = (img.naturalHeight || 1) / (img.naturalWidth || 1);
    const w = ratio > 1 ? Math.round(width / ratio) : width;
    const h = ratio > 1 ? width : Math.round(width * ratio);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("PNG export failed");
    saveBlob(blob, fileName(file).replace(/\.svg$/, `-${width}.png`));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export type SnippetTab = "npx" | "react" | "vue" | "svelte" | "shadcn" | "python" | "html";

export function snippets(it: UnifiedItem): Record<SnippetTab, string> {
  const comp = { bank: "BankLogo", merchant: "MerchantTile", network: "NetworkBadge", category: "CategoryIcon", atlas: "" }[it.kind];
  const svelteFn = { bank: "resolveBankUrl", merchant: "resolveMerchantUrl", network: "resolveNetworkUrl", category: "resolveCategoryUrl", atlas: "" }[it.kind];
  const prop = `${it.kind}="${it.id}"`;
  const pkgUsage = (pkg: string) =>
    it.kind === "atlas"
      ? `// City artwork ships as standalone components via the CLI\nnpx atlaslogo add ${it.id}`
      : `import { ${comp} } from "atlaslogo/${pkg}";\n\n<${comp} ${prop} />`;
  return {
    npx: `npx atlaslogo add ${it.id}`,
    react: pkgUsage("react"),
    vue: it.kind === "atlas" ? pkgUsage("vue") : `<script setup>\nimport { ${comp} } from "atlaslogo/vue";\n</script>\n\n<${comp} ${prop} />`,
    svelte:
      it.kind === "atlas"
        ? pkgUsage("svelte")
        : `<script>\n  import { ${svelteFn} } from "atlaslogo/svelte";\n</script>\n\n<img src={${svelteFn}("${it.id}")} alt="${it.name}" height="40" />`,
    shadcn: `npx shadcn@latest add https://atlaslogo.com/r/${it.id}.json`,
    python: `from atlaslogo import get_${it.kind === "atlas" ? "atlas" : it.kind}, logo_url\n\nitem = get_${it.kind === "atlas" ? "atlas" : it.kind}("${it.id}")\nprint(logo_url(item))`,
    html: `<img src="https://cdn.jsdelivr.net/npm/atlaslogo@${data.version}/logos/${it.logoFile}"\n     alt="${it.name}" height="40">`,
  };
}

export function useCopy() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600);
  };
  return { copiedKey, copy };
}

export function envUrl(envKey: string, fallback: string): string {
  const env = import.meta.env as Record<string, string | undefined>;
  return env[envKey] || fallback;
}
