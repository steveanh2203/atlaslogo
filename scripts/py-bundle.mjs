// Bundles dist/meta.json and logos/ into python/src/atlaslogo/_data/ right before building a PyPI wheel.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "python/src/atlaslogo/_data");

rmSync(target, { recursive: true, force: true });
mkdirSync(join(target, "logos"), { recursive: true });
cpSync(join(root, "dist/meta.json"), join(target, "meta.json"));
cpSync(join(root, "logos"), join(target, "logos"), { recursive: true });

console.log("Bundled catalog + logos into python/src/atlaslogo/_data/ for PyPI packaging.");
