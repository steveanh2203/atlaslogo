// Generates shadcn/ui compatible registry.json and registry/<id>.json items (including Open City Atlas).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderComponent } from "../bin/component.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const meta = JSON.parse(readFileSync(join(root, "dist/meta.json"), "utf8"));
const regDir = join(root, "registry");

rmSync(regDir, { recursive: true, force: true });
mkdirSync(regDir, { recursive: true });

const all = [
  ...meta.banks.map((b) => ({ kind: "bank", item: b })),
  ...meta.merchants.map((m) => ({ kind: "merchant", item: m })),
  ...meta.networks.map((n) => ({ kind: "network", item: n })),
  ...meta.categories.map((c) => ({ kind: "category", item: c })),
  ...meta.atlas.map((a) => ({ kind: "atlas", item: a })),
];

const indexItems = [];

for (const { kind, item } of all) {
  const rendered = renderComponent({
    item,
    kind,
    rootDir: root,
    framework: "react",
    typescript: true,
  });

  const registryItem = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: item.id,
    type: "registry:component",
    title: item.name,
    description: `${item.name} (${kind}${item.country ? `, ${item.country}` : ""}) component from AtlasLogo.`,
    files: [
      {
        path: `components/logos/${rendered.filename}`,
        type: "registry:component",
        content: rendered.code,
      },
    ],
  };

  writeFileSync(join(regDir, `${item.id}.json`), JSON.stringify(registryItem, null, 2) + "\n");
  indexItems.push({
    name: item.id,
    type: "registry:component",
    title: item.name,
    description: registryItem.description,
    files: [{ path: `components/logos/${rendered.filename}`, type: "registry:component" }],
  });
}

const registryIndex = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "atlaslogo",
  homepage: "https://atlaslogo.com",
  items: indexItems,
};

writeFileSync(join(root, "registry.json"), JSON.stringify(registryIndex, null, 2) + "\n");
console.log(`Generated shadcn registry: ${indexItems.length} items in registry/ and registry.json.`);
