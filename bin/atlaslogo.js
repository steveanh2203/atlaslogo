#!/usr/bin/env node
// AtlasLogo CLI — zero dependencies, agent-ready (--json on all query commands).
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderComponent } from "./component.js";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distPath = join(rootDir, "dist/index.js");
if (!existsSync(distPath)) {
  console.error("AtlasLogo is not built yet. Run `npm run build` first.");
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(join(rootDir, "package.json"), "utf8"));
const api = await import(distPath);

const args = process.argv.slice(2);
const cmd = args[0];

function parseFlags(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      if (["country", "region", "dir", "mcc"].includes(key) && argv[i + 1] && !argv[i + 1].startsWith("--")) {
        flags[key] = argv[++i];
      } else {
        flags[key] = true;
      }
    } else {
      positional.push(a);
    }
  }
  return { flags, positional };
}

function allEntries() {
  return [
    ...api.banks.map((b) => ({ kind: "bank", ...b })),
    ...api.merchants.map((m) => ({ kind: "merchant", ...m })),
    ...api.networks.map((n) => ({ kind: "network", ...n })),
    ...api.categories.map((c) => ({ kind: "category", ...c })),
    ...api.atlas.map((a) => ({ kind: "atlas", ...a })),
  ];
}

function findEntry(id, preferredKind) {
  const all = allEntries();
  if (preferredKind) {
    const exact = all.find((e) => e.id === id && e.kind === preferredKind);
    if (exact) return exact;
  }
  return all.find((e) => e.id === id);
}

function detectProject(cwd) {
  let framework = "react";
  let typescript = existsSync(join(cwd, "tsconfig.json"));
  let defaultDir = "src/components/logos";
  const pkgFile = join(cwd, "package.json");
  if (existsSync(pkgFile)) {
    try {
      const p = JSON.parse(readFileSync(pkgFile, "utf8"));
      const deps = { ...p.dependencies, ...p.devDependencies };
      if (deps.svelte) {
        framework = "svelte";
        defaultDir = deps["@sveltejs/kit"] ? "src/lib/components/logos" : "src/components/logos";
      } else if (deps.vue) {
        framework = "vue";
      }
      if (deps.typescript) typescript = true;
    } catch {}
  }
  return { framework, typescript, defaultDir };
}

function help() {
  const codes = api.countries.map((c) => c.code).join("|");
  console.log(`atlaslogo v${pkg.version} — Global bank, merchant & payment marks + offline statement matcher

Commands:
  atlaslogo list [query] [--country <${codes}>] [--banks|--merchants|--networks|--categories|--atlas] [--json]
  atlaslogo info <id...> [--json]
  atlaslogo match "<statement>" [--country <${codes}>] [--mcc <code>] [--json]
  atlaslogo add <id...> [--react|--vue|--svelte] [--ts|--js] [--dir <path>] [--overwrite]
  atlaslogo copy <dir> [--banks|--merchants|--networks|--categories|--atlas] [--overwrite]
  atlaslogo skill [--dir <path>] [--global] [--overwrite]

--region is accepted as an alias of --country, and uk as an alias of gb.
`);
}

if (!cmd || cmd === "-h" || cmd === "--help") {
  help();
  process.exit(0);
}

const { flags, positional } = parseFlags(args.slice(1));

if (cmd === "list") {
  const query = positional.join(" ").trim().toLowerCase();
  const kindFilter = flags.banks
    ? "bank"
    : flags.merchants
      ? "merchant"
      : flags.networks
        ? "network"
        : flags.categories
          ? "category"
          : flags.atlas
            ? "atlas"
            : null;
  const rawCountry = flags.country || flags.region;
  const countryFilter = rawCountry ? (String(rawCountry).toLowerCase() === "uk" ? "gb" : String(rawCountry).toLowerCase()) : null;

  let items = allEntries();
  if (kindFilter) items = items.filter((e) => e.kind === kindFilter);
  if (countryFilter) items = items.filter((e) => !e.country || e.country === countryFilter || e.country === "global");
  if (query) {
    items = items.filter((e) => {
      const hay = [
        e.id,
        e.name,
        e.region || "",
        e.category || "",
        e.domain || "",
        ...(e.aliases || []),
        ...(e.mccs || []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(query);
    });
  }

  if (flags.json) {
    console.log(
      JSON.stringify(
        items.map((e) => ({
          kind: e.kind,
          id: e.id,
          name: e.name,
          region: e.region || "global",
          category: e.category || null,
          mccs: e.mccs || [],
          add: `npx atlaslogo add ${e.id}`,
        })),
        null,
        2
      )
    );
  } else {
    for (const e of items) {
      console.log(`${e.kind.padEnd(10)} ${(e.region || "global").padEnd(7)} ${e.id.padEnd(18)} ${e.name}`);
    }
    console.log(`\nTotal: ${items.length} entries`);
  }
  process.exit(0);
}

if (cmd === "info") {
  if (positional.length === 0) {
    console.error("Usage: atlaslogo info <id...> [--json]");
    process.exit(1);
  }
  const results = [];
  for (const id of positional) {
    const entry = findEntry(id);
    if (!entry) {
      console.error(`Unknown id: "${id}". Run "atlaslogo list ${id}" to search.`);
      process.exit(1);
    }
    const cdnBase = `https://cdn.jsdelivr.net/npm/atlaslogo@${pkg.version}/logos`;
    const files = {};
    if (entry.logos) {
      for (const [k, v] of Object.entries(entry.logos)) {
        files[k] = { file: v.file, cdnUrl: `${cdnBase}/${v.file}` };
      }
    } else if (entry.logo) {
      files.default = { file: entry.logo.file, cdnUrl: `${cdnBase}/${entry.logo.file}` };
    }
    results.push({ ...entry, files });
  }
  console.log(JSON.stringify(results.length === 1 ? results[0] : results, null, 2));
  process.exit(0);
}

if (cmd === "match") {
  const statement = positional.join(" ").trim();
  if (!statement) {
    console.error('Usage: atlaslogo match "SQ *BLUE BOTTLE COFFEE SF" [--country us] [--mcc 5814] [--json]');
    process.exit(1);
  }
  const hit = api.matchMerchant(statement, { country: flags.country || flags.region, mcc: flags.mcc });
  if (flags.json) {
    console.log(JSON.stringify({ statement, match: hit }, null, 2));
  } else if (!hit) {
    console.log(`No merchant match found for: ${statement}`);
  } else {
    console.log(`Merchant:   ${hit.merchant.name} (${hit.merchant.id})`);
    console.log(`Region:     ${hit.region}`);
    console.log(`Category:   ${hit.category ? hit.category.name : "n/a"}`);
    console.log(`Aggregator: ${hit.aggregatorName || "direct"}`);
    console.log(`MCCs:       ${hit.merchant.mccs.join(", ")}`);
    console.log(`Confidence: ${Math.round(hit.confidence * 100)}%`);
  }
  process.exit(0);
}

if (cmd === "add") {
  if (positional.length === 0) {
    console.error("Usage: atlaslogo add <id...> [--react|--vue|--svelte] [--ts|--js] [--dir <path>]");
    process.exit(1);
  }
  const cwd = process.cwd();
  const detected = detectProject(cwd);
  const framework = flags.vue ? "vue" : flags.svelte ? "svelte" : flags.react ? "react" : detected.framework;
  const typescript = flags.js ? false : flags.ts ? true : detected.typescript;
  const outDir = resolve(cwd, flags.dir || detected.defaultDir);
  mkdirSync(outDir, { recursive: true });

  const written = [];
  for (const id of positional) {
    const entry = findEntry(id);
    if (!entry) {
      console.error(`Unknown id: "${id}"`);
      process.exit(1);
    }
    const { filename, exportName, code } = renderComponent({
      item: entry,
      kind: entry.kind,
      rootDir,
      framework,
      typescript,
    });
    const dest = join(outDir, filename);
    if (existsSync(dest) && !flags.overwrite) {
      console.log(`Skipped (exists): ${dest} (pass --overwrite to replace)`);
      continue;
    }
    writeFileSync(dest, code);
    written.push({ id: entry.id, kind: entry.kind, exportName, file: dest });
    // .vue and .svelte files export the component as their default; .tsx/.jsx use a named export.
    const hint = /\.(vue|svelte)$/.test(filename)
      ? `import ${exportName} from "./${filename}"`
      : `import { ${exportName} } from "./${filename.replace(/\.(tsx|jsx)$/, "")}"`;
    console.log(`Wrote ${dest}  ->  ${hint}`);
  }
  if (flags.json) console.log(JSON.stringify(written, null, 2));
  process.exit(0);
}

if (cmd === "copy") {
  const destRoot = positional[0];
  if (!destRoot) {
    console.error("Usage: atlaslogo copy <dir> [--banks|--merchants|--networks|--categories|--atlas]");
    process.exit(1);
  }
  const kinds = flags.banks
    ? ["bank"]
    : flags.merchants
      ? ["merchant"]
      : flags.networks
        ? ["network"]
        : flags.categories
          ? ["category"]
          : flags.atlas
            ? ["atlas"]
            : ["bank", "merchant", "network", "category", "atlas"];
  const entries = allEntries().filter((e) => kinds.includes(e.kind));
  let copied = 0;
  for (const e of entries) {
    const files = e.logos ? Object.values(e.logos).map((l) => l.file) : e.logo ? [e.logo.file] : [];
    for (const rel of files) {
      const src = join(rootDir, "logos", rel);
      const dst = join(resolve(process.cwd(), destRoot), rel);
      mkdirSync(dirname(dst), { recursive: true });
      if (!existsSync(dst) || flags.overwrite) {
        copyFileSync(src, dst);
        copied++;
      }
    }
  }
  console.log(`Copied ${copied} files to ${destRoot}`);
  process.exit(0);
}

if (cmd === "skill") {
  const targetDir = flags.dir
    ? resolve(process.cwd(), flags.dir)
    : flags.global
      ? join(homedir(), ".claude/skills/atlaslogo")
      : resolve(process.cwd(), ".claude/skills/atlaslogo");
  mkdirSync(targetDir, { recursive: true });
  const dst = join(targetDir, "SKILL.md");
  if (existsSync(dst) && !flags.overwrite) {
    console.log(`Skill already exists at ${dst} (pass --overwrite to update).`);
  } else {
    copyFileSync(join(rootDir, "skills/atlaslogo/SKILL.md"), dst);
    console.log(`Installed AtlasLogo Agent Skill to ${dst}`);
  }
  process.exit(0);
}

console.error(`Unknown command: ${cmd}`);
help();
process.exit(1);
