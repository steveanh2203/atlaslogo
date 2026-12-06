// Bank mono SVGs for banks Simple Icons doesn't carry: the official colour wordmark printed in one colour (currentColor).
// Offline (reads logos/banks/*.svg only). Run by sync-logos.mjs after it syncs, or alone: node scripts/derive-mono.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcesPath = join(root, "extra/sources.json");
const sources = JSON.parse(readFileSync(sourcesPath, "utf8"));

const PAINT = /(fill|stroke)(=\s*["']|:\s*)(?!none|url)(#[0-9a-f]{3,8}|rgba?\([^)]*\)|[a-z]+)/gi;
const URL_PAINT = /(fill|stroke)(=\s*["']|:\s*)url\(["']?#([^)"']+)["']?\)/gi;

// Light paints (white, yellow) are usually lettering knocked out of a darker box: repainted in one colour, the
// box and its lettering would collapse into a solid block.
const isLight = (paint) => lightness(paint) > 0.7;

const lightness = (paint) => {
  if (/^white$/i.test(paint)) return 1;
  if (/^black$/i.test(paint)) return 0;
  // rgb(255,0,0) and the rgb(100%,0%,0%) that PDF-converted SVGs use.
  const rgb = paint.match(/^rgba?\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+%?)/i);
  const hex = paint.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (!hex && !rgb) return 0;
  const [r, g, b] = rgb
    ? rgb.slice(1, 4).map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : parseFloat(v) / 255))
    : (hex.length === 3 ? [...hex].map((c) => c + c) : hex.match(/../g)).map((c) => parseInt(c, 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// Logos whose light colours are part of the mark (not lettering cut out of a box): print those in ink too.
const LIGHT_IS_INK = { smbc: ["#b3d056"], commbank: ["#ffcc00"] };
// The reverse: mid-tone colours knocked out of a darker box, just under the lightness cut-off.
const KNOCKOUT = { scb: ["#feac00"] };

function deriveMono(colorSvg, id) {
  // Own ids and class names, so a page that inlines both the colour and the mono SVG doesn't cross-wire them.
  colorSvg = colorSvg
    .replace(/\b(id="|href="#|url\(#)([\w.-]+)/g, "$1$2-mono")
    .replace(/class="([^"]+)"/g, (_, c) => `class="${c.trim().split(/\s+/).map((k) => `${k}-mono`).join(" ")}"`)
    .replace(/<style\b[\s\S]*?<\/style>/gi, (css) => css.replace(/\.([a-z_][\w-]*)(?=[^{}]*\{)/gi, ".$1-mono"));
  // A gradient counts as light or dark by the mean lightness of its stops.
  const gradients = new Map([...colorSvg.matchAll(/<(linear|radial)Gradient\b([^>]*)>([\s\S]*?)<\/\1Gradient>/gi)].map(([, , attrs, body]) => {
    const stops = [...body.matchAll(/stop-color(?:=\s*["']|:\s*)([^"';\s/>]+)/gi)].map((m) => lightness(m[1]));
    return [attrs.match(/\bid="([^"]+)"/)?.[1], stops.reduce((a, b) => a + b, 0) / stops.length];
  }));
  const isLightUrl = (ref) => gradients.get(ref) > 0.7;
  const inkLight = new Set((LIGHT_IS_INK[id] ?? []).map((p) => p.toLowerCase()));
  const knockout = new Set((KNOCKOUT[id] ?? []).map((p) => p.toLowerCase()));
  const light = (paint) => isLight(paint) || knockout.has(paint.toLowerCase());
  const lights = [
    ...[...colorSvg.matchAll(PAINT)].map((m) => light(m[3])),
    ...[...colorSvg.matchAll(URL_PAINT)].map((m) => isLightUrl(m[3])),
  ];
  if (!lights.some(Boolean) || lights.every(Boolean)) {
    const out = colorSvg.replace(PAINT, (_, prop, sep) => `${prop}${sep}currentColor`).replace(URL_PAINT, (_, prop, sep) => `${prop}${sep}currentColor`);
    // Unpainted shapes default to black: give the root a currentColor fill so they follow the text colour too.
    return /<svg\b[^>]*\sfill=/.test(out) ? out : out.replace("<svg ", '<svg fill="currentColor" ');
  }
  // Light lettering on a darker box: print it the way a one-colour press would. Dark paints become ink, light
  // paints become paper (a hole in the ink), through a luminance mask that keeps the logo's own drawing order.
  const open = colorSvg.match(/<svg\b[^>]*>/i)[0];
  const [x, y, w, h] = open.match(/viewBox="([^"]+)"/i)[1].trim().split(/[\s,]+/).map(Number);
  const inner = colorSvg.slice(colorSvg.indexOf(open) + open.length, colorSvg.lastIndexOf("</svg>"));
  const toMask = inner
    .replace(PAINT, (_, prop, sep, paint) => `${prop}${sep}${light(paint) && !inkLight.has(paint.toLowerCase()) ? "#000" : "#fff"}`)
    .replace(URL_PAINT, (_, prop, sep, ref) => `${prop}${sep}${isLightUrl(ref) ? "#000" : "#fff"}`);
  const mask = `mono-${id}`;
  return `${open.replace(/\sfill="[^"]*"/i, "")}
<mask id="${mask}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><g fill="#fff">${toMask}</g></mask>
<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="currentColor" mask="url(#${mask})"/>
</svg>
`;
}

const made = [];
const skipped = [];
for (const [rel, src] of Object.entries(sources)) {
  if (src.kind !== "bank-mono" || src.provider === "simple-icons") continue;
  const colorRel = rel.replace("-mono.svg", ".svg");
  const color = sources[colorRel];
  if (color?.status !== "official") continue;
  const mono = deriveMono(readFileSync(join(root, colorRel), "utf8"), src.id);
  if (!mono) { skipped.push(src.id); continue; }
  writeFileSync(join(root, rel), mono);
  sources[rel] = { ...src, status: "official", provider: color.provider, derivedFrom: colorRel, sourceUrl: color.sourceUrl };
  made.push(src.id);
}
writeFileSync(sourcesPath, JSON.stringify(sources, null, 2) + "\n");
console.log(`Derived ${made.length} bank mono SVGs${skipped.length ? `; kept placeholders for logos with light boxes or lettering: ${skipped.join(", ")}` : ""}.`);
