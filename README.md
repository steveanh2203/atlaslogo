<p align="center">
  <img src="./logos/brand/atlaslogo-mark.svg" width="64" height="64" alt="AtlasLogo mark" />
</p>

<h1 align="center">AtlasLogo</h1>

<p align="center">
  <strong>Open-source global bank, payment network &amp; merchant logos, offline card statement enrichment (<code>matchMerchant</code>), 16 MIT fintech category icons, and hand-drawn City Atlas seals — organized in Country Packs for the world's largest economies (<code>us</code>, <code>cn</code>, <code>jp</code>, <code>de</code>, <code>in</code>, <code>gb</code>, <code>fr</code>, <code>br</code>, … + <code>global</code>).</strong>
</p>

<p align="center">
  <a href="https://atlaslogo.com">atlaslogo.com</a> ·
  <a href="https://atlaslogo.com/logos">Browse Logos</a> ·
  <a href="https://atlaslogo.com/docs">Docs</a> ·
  <a href="https://atlaslogo.com/sponsor">Sponsor</a>
</p>

<p align="center">
  <a href="https://github.com/steveanh2203/atlaslogo/actions/workflows/ci.yml"><img src="https://github.com/steveanh2203/atlaslogo/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/steveanh2203/atlaslogo/actions/workflows/sandbox.yml"><img src="https://github.com/steveanh2203/atlaslogo/actions/workflows/sandbox.yml/badge.svg" alt="Docker Cloud Sandbox" /></a>
  <a href="https://github.com/steveanh2203/atlaslogo/actions/workflows/codeql.yml"><img src="https://github.com/steveanh2203/atlaslogo/actions/workflows/codeql.yml/badge.svg" alt="CodeQL" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" /></a>
  <a href="https://github.com/steveanh2203/atlaslogo/stargazers"><img src="https://img.shields.io/github/stars/steveanh2203/atlaslogo?style=flat&color=ff4f00" alt="GitHub stars" /></a>
</p>

---

Zero runtime dependencies. One source of truth compiled for **Node/TS (ESM & CJS)**, **React / Vue / Svelte**, **shadcn/ui registry**, **Python**, **AI Coding Agents (`SKILL.md`)**, **Cloudflare Workers**, and **Docker**.

## Highlights

- **Free MIT Core, Forever (Open Core)**: Logos, statement matching, SDKs, the CLI, category icons, and hand-drawn City Atlas artwork are never paywalled. Funded today by community and fintech sponsors ([Polar.sh](https://polar.sh/atlaslogo)); a hosted Match API and Pro packs of original icons are planned on top of the free core. See [How AtlasLogo is funded](#how-atlaslogo-is-funded).
- **Offline Card Statement Enrichment**: Turns raw bank descriptors like `SQ *BLUE BOTTLE COFFEE SAN FRANCISCO CA`, `PAYPAL *SPOTIFY 4029357733`, or `CRV*PRET A MANGER` into clean merchant identities, payment aggregators (`square`, `toast`, `paypal`, `curve`, `doordash`, ...), ISO 18245 MCC codes, spend categories, and brand hex colors — **0ms latency, 0 API keys**.
- **Modular Country Packs**: Ship only what you need: one pack per country (`us`, `gb`, `fr`, `de`, `jp`, `cn`, `in`, `kr`, `br`, `mx`, `ca`, `au`, …; `npx atlaslogo help` lists every code), plus `global` networks/merchants/icons.
- **Hand-Drawn Original MIT City Atlas**: 5 flagship cities (`new-york`, `london`, `paris`, `berlin`, `tokyo`) in 3 styles (`line`, `duotone`, and `200×200` `seal`) — MIT licensed for commercial projects.
- **Zero-Install Copy-Paste CLI & shadcn Registry**: `npx atlaslogo add chase amazon visa groceries` or `npx shadcn@latest add https://atlaslogo.com/r/chase.json`.
- **AI Agent-Native**: Ships with `AGENTS.md`, `CLAUDE.md`, `skills/atlaslogo/SKILL.md`, `.claude-plugin/`, and deterministic `--json` CLI output so coding agents never hallucinate IDs or SVGs.
- **Docker Cloud Sandbox + Full CI/CD**: Multi-stage `Dockerfile`, `.devcontainer/`, `docker-compose.yml`, and GitHub Actions workflows for automated verification, Cloudflare Workers deployment, and npm/PyPI releases.

---

## Quick Start

### 1. Copy-paste standalone components (React / Vue / Svelte)
```bash
npx atlaslogo add chase amazon visa groceries
```

### 2. Install the zero-dependency package (JS / TS)
```bash
npm install atlaslogo
npx atlaslogo copy public/logos   # the SVG files the components load, served from /logos
```
```tsx
import { matchMerchant, getBank, getCountryPack } from "atlaslogo";
import { AtlasLogoProvider, BankLogo, MerchantTile, CategoryIcon } from "atlaslogo/react";

const hit = matchMerchant("SQ *BLUE BOTTLE COFFEE SAN FRANCISCO CA", { country: "us" });
// => { merchant: { id: "blue-bottle", ... }, aggregator: "square", category: { id: "coffee", ... }, confidence: 0.99 }

<BankLogo bank="chase" height={24} />
<MerchantTile merchant={hit.merchant.id} size={40} />
```
The components render `<img>` tags pointing at `/logos/...`, so copy the files once into the folder your app serves
statically (`public/` in Vite, Next.js, and Create React App). Prefer not to copy files? Point them at the CDN instead:
```tsx
<AtlasLogoProvider baseUrl="https://cdn.jsdelivr.net/npm/atlaslogo@0.1/logos">
  <BankLogo bank="chase" height={24} />
</AtlasLogoProvider>
```
Pass the cardholder's `country` whenever you know it. It ranks local brands first, and a local brand's 1–3 letter
code (`au`, `DM`, `BT`, `ANA`) only matches when that country is given, so `AU BON PAIN` is never read as Japan's au.
Country codes are `us`, `gb`, `fr`, `de`, `jp` (`uk` is accepted for `gb`).

### 3. Install Python SDK (100% offline parity)
```bash
python3 -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install atlaslogo
```
```python
from atlaslogo import match_merchant, get_bank

hit = match_merchant("PAYPAL *SPOTIFY 4029357733", country="us")
print(hit["merchant"]["id"], hit["aggregator"])  # spotify paypal

# The SVG ships inside the package: embed it in HTML emails, PDFs, or notebooks.
from atlaslogo import data_uri
src = data_uri(get_bank("chase"))  # "data:image/svg+xml;base64,..."
```

### 4. Install AI Agent Skill
```bash
npx atlaslogo skill   # writes .claude/skills/atlaslogo/SKILL.md (--global for ~/.claude, --dir <path> elsewhere)
```

### CLI reference
```bash
npx atlaslogo list [query] [--country <code>] [--banks|--merchants|--networks|--categories|--atlas] [--json]
npx atlaslogo info <id...> [--json]
npx atlaslogo match "<statement>" [--country <code>] [--mcc <code>] [--json]
npx atlaslogo add <id...> [--react|--vue|--svelte] [--ts|--js] [--dir <path>] [--overwrite]
npx atlaslogo copy <dir> [--banks|--merchants|--networks|--categories] [--overwrite]
npx atlaslogo skill [--dir <path>] [--global] [--overwrite]
```
Full guide, Vue/Svelte setup, data schema, and the HTTP API: [atlaslogo.com/docs](https://atlaslogo.com/docs).

---

## Repository Structure

```text
data/
  global/       aggregators.json, networks.json, categories.json, merchants.json, atlas.json
  countries/    us/, gb/, fr/, de/, jp/ (each with country.json, banks.json, merchants.json)
  fixtures/     statements.json (shared JS + Python accuracy fixtures)
  removed.json  trademark takedown blocklist enforced by CI
logos/          brand/, categories/ (MIT), atlas/ (MIT), banks/, merchants/, networks/
extra/          sources.json (provenance ledger) & sponsor/tiers.json (sponsor options) & pricing.json (Pro packs, hosted Match API)
src/            core.js (zero-dep matcher/lookups) + react.js, vue.js, svelte/
bin/            atlaslogo CLI & standalone component generator
python/         zero-dependency Python SDK & unittest parity suite
registry/       auto-generated shadcn/ui registry items + registry.json
web/            Vite + React 19 + Tailwind v4 storefront (atlaslogo.com)
worker/         Cloudflare Worker (static storefront + /api/health + /api/match + /api/webhooks/polar)
scripts/        build, test, registry, web-assets, py-bundle, sync-logos, seed-assets, server
.devcontainer/  Docker Cloud Sandbox / GitHub Codespaces definition
.github/        CI/CD workflows (ci.yml, deploy.yml, release.yml) & issue templates
handoff.md      Engineering, deployment & launch handoff guide
kaban.md        Project Kanban board (Done, Ready to Launch, Backlog, Roadmap)
```

---

## Local & Docker Workflow

```bash
# Run full verification (JS core, CLI, shadcn registry, Python parity, Web build)
npm run verify

# Start local storefront dev server
npm run web:dev

# Run inside Docker Cloud Sandbox
docker compose run --rm sandbox

# Run production storefront + /api/match container locally on :8080
docker compose up --build app
```

---

## How AtlasLogo is funded

AtlasLogo is **open core**: the core is MIT and stays free forever. Paid products only add hosting or new original artwork on top of it.

| | Free forever (MIT) | Paid (planned) |
| --- | --- | --- |
| Brand logos | Every bank, network, and merchant mark in this repo | Never sold: third-party marks are not ours to sell |
| Statement matcher | npm, Python, CLI, and self-hosted `/api/match` (Cloudflare Worker or Docker) | Hosted Match API with API keys, usage quotas, and an uptime commitment |
| Icons & artwork | 16 category icons and 15 City Atlas artworks | Pro icon packs drawn in AtlasLogo's own style, under a commercial license |
| Support | Issues, pull requests, and sponsor tiers on Polar.sh / GitHub Sponsors | — |

Two rules hold this together: anything released under MIT stays MIT, and Pro packs contain only original artwork made for AtlasLogo, never third-party marks or redrawn versions of them.

---

## Star History

<a href="https://www.star-history.com/#steveanh2203/atlaslogo&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=steveanh2203/atlaslogo&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=steveanh2203/atlaslogo&type=Date" />
   <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=steveanh2203/atlaslogo&type=Date" />
 </picture>
</a>

---

## License & Trademarks

- Code, data, statement matcher, 16 category icons (`logos/categories/`), and 15 City Atlas artworks (`logos/atlas/`): **MIT License** ([LICENSE](LICENSE)).
- Bank, payment network, and merchant marks belong to their respective owners and are included purely for identification ([TRADEMARKS.md](TRADEMARKS.md)). Brand owners can request edits or removal anytime via GitHub Issues.
