// Bank mono SVGs for banks Simple Icons doesn't carry: the official colour wordmark repainted in currentColor.
// Offline (reads logos/banks/*.svg only). Run by sync-logos.mjs after it syncs, or alone: node scripts/derive-mono.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcesPath = join(root, "extra/sources.json");
const sources = JSON.parse(readFileSync(sourcesPath, "utf8"));

const PAINT = /(fill|stroke)(=\s*["']|:\s*)(?!none|url)(#[0-9a-f]{3,8}|rgba?\([^)]*\)|[a-z]+)/gi;

// Light paints (white, yellow) are lettering knocked out of a darker box, or a light box behind dark lettering:
// repainted in one colour either collapses into a solid block.
function isLight(paint) {
  if (/^white$/i.test(paint)) return true;
  const hex = paint.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (!hex) return false;
  const [r, g, b] = (hex.length === 3 ? [...hex].map((c) => c + c) : hex.match(/../g)).map((c) => parseInt(c, 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.7;
}

function deriveMono(colorSvg) {
  const paints = [...colorSvg.matchAll(PAINT)].map((m) => m[3]);
  if (paints.some(isLight)) return null;
  const out = colorSvg.replace(PAINT, (_, prop, sep) => `${prop}${sep}currentColor`);
  // Unpainted shapes default to black: give the root a currentColor fill so they follow the text colour too.
  return /<svg\b[^>]*\sfill=/.test(out) ? out : out.replace("<svg ", '<svg fill="currentColor" ');
}

const made = [];
const skipped = [];
for (const [rel, src] of Object.entries(sources)) {
  if (src.kind !== "bank-mono" || src.provider === "simple-icons") continue;
  const colorRel = rel.replace("-mono.svg", ".svg");
  const color = sources[colorRel];
  if (color?.status !== "official") continue;
  const mono = deriveMono(readFileSync(join(root, colorRel), "utf8"));
  if (!mono) { skipped.push(src.id); continue; }
  writeFileSync(join(root, rel), mono);
  sources[rel] = { ...src, status: "official", provider: color.provider, derivedFrom: colorRel, sourceUrl: color.sourceUrl };
  made.push(src.id);
}
writeFileSync(sourcesPath, JSON.stringify(sources, null, 2) + "\n");
console.log(`Derived ${made.length} bank mono SVGs${skipped.length ? `; kept placeholders for logos with light boxes or lettering: ${skipped.join(", ")}` : ""}.`);
