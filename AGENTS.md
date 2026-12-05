# AGENTS.md — AI Agent Engineering Guide for AtlasLogo

This repository follows an **AI Agentic Engineering** layout so autonomous coding agents (Claude Code, Codex, Cursor, Antigravity, Copilot) can navigate, validate, and extend **AtlasLogo** (`atlaslogo.com`) deterministically without breaking build or legal invariants.

## Architecture at a glance

- **Single Source of Truth**: `data/` (JSON catalogs) + `logos/` (SVG assets).
- **Zero Runtime Dependencies**: Core JS (`src/`, `bin/`, `scripts/`) and Python SDK (`python/src/atlaslogo/`) must stay 100% dependency-free.
- **Multi-Country Packs**:
  - `data/global/aggregators.json` — payment aggregator descriptor prefixes (`SQ *`, `PAYPAL *`, `CRV*`, `TST*`, ...)
  - `data/global/networks.json` — global card networks & payment rails
  - `data/global/merchants.json` — global merchants appearing on statements worldwide
  - `data/global/categories.json` — 16 canonical spend categories mapped to ISO 18245 MCC codes + MIT line icons
  - `data/global/atlas.json` — 5 flagship hand-drawn MIT City Atlas artwork sets (`line`, `duotone`, `seal`)
  - `data/countries/<iso2>/` — country metadata (`country.json`), `banks.json`, and local `merchants.json` (`us`, `gb`, `fr`, `de`, `jp`, ...)
  - `data/fixtures/statements.json` — shared card statement fixtures verified by both JS and Python
  - `data/removed.json` — permanently blocked trademark IDs (CI fails if re-introduced)
- **Generated Artifacts** (never hand-edit):
  - `dist/` — built by `npm run build` (`scripts/build.mjs`)
  - `registry.json` & `registry/` — built by `npm run registry` (`scripts/registry.mjs`)
  - `web/src/generated/`, `web/public/logos/`, `web/public/r/` — built by `npm run web:assets`

## Mandatory verification loop

Before finishing any edit, run locally or inside the Docker sandbox:

```bash
npm run verify
```

This executes:
1. `npm run test` — validates all JSON schemas, `#RRGGBB` uppercase colors, kebab-case IDs, `removed.json` blocklist, SVG security (no `<script>`, `on*=` handlers, or external `http:` refs), ESM/CJS parity, `matchMerchant()` accuracy suite, and CLI generation.
2. `npm run registry` — regenerates and verifies the shadcn registry (`registry.json` + `registry/*.json`).
3. `npm run py:test` — verifies Python SDK parity against the exact same statement fixtures (`data/fixtures/statements.json`).
4. `npm run web:build` — verifies TypeScript types and builds the static storefront (`web/dist/`).

## Rules for agents editing this repo

1. **Never fabricate or AI-generate trademarked logos.** Use an approved source (see `TRADEMARKS.md` › Sourcing & provenance) with its URL logged in `extra/sources.json`, or leave `"status": "placeholder"` monogram tiles until an official source is verified.
2. **Keep JS and Python `matchMerchant` / `match_merchant` 100% identical.** Both engines are tested against `data/fixtures/statements.json`.
3. **Never add runtime dependencies** to root `package.json` or `pyproject.toml`.
4. **Open core: the core is free & MIT forever.** Never paywall logos, matcher rules, SDKs/CLI, self-hosted `/api/match`, category icons, or City Atlas artwork, and never relicense anything already released under MIT. Paid offerings are limited to (a) a hosted Match API (API keys, quotas, uptime) and (b) Pro icon packs of original artwork drawn in AtlasLogo's own style. Never put third-party marks, or restyled/redrawn versions of them, into any paid product. Sponsorship tiers live in `extra/sponsor/tiers.json`.
5. **CLI JSON contract**: Every CLI query command (`list`, `info`, `match`) must support `--json` with stable, machine-parseable output for downstream coding agents.
