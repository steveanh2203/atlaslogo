// Copies built catalog, logos, sponsor options, pricing, and shadcn registry into web/ for static build.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const webPublic = join(root, "web/public");
const webGen = join(root, "web/src/generated");

mkdirSync(join(webPublic, "logos"), { recursive: true });
mkdirSync(join(webPublic, "r"), { recursive: true });
mkdirSync(webGen, { recursive: true });

cpSync(join(root, "logos"), join(webPublic, "logos"), { recursive: true });
if (existsSync(join(root, "registry"))) {
  cpSync(join(root, "registry"), join(webPublic, "r"), { recursive: true });
}
if (existsSync(join(root, "registry.json"))) {
  cpSync(join(root, "registry.json"), join(webPublic, "r/registry.json"));
}

const meta = JSON.parse(readFileSync(join(root, "dist/meta.json"), "utf8"));
const sponsor = JSON.parse(readFileSync(join(root, "extra/sponsor/tiers.json"), "utf8"));
const pricing = JSON.parse(readFileSync(join(root, "extra/pricing.json"), "utf8"));
const fixtures = JSON.parse(readFileSync(join(root, "data/fixtures/statements.json"), "utf8"));

writeFileSync(join(webGen, "catalog.json"), JSON.stringify(meta, null, 2) + "\n");
writeFileSync(join(webGen, "sponsor.json"), JSON.stringify(sponsor, null, 2) + "\n");
writeFileSync(join(webGen, "pricing.json"), JSON.stringify(pricing, null, 2) + "\n");
writeFileSync(join(webGen, "fixtures.json"), JSON.stringify(fixtures, null, 2) + "\n");

console.log("Synced AtlasLogo Country Packs, City Atlas, Sponsor tiers, and shadcn registry into web/.");
