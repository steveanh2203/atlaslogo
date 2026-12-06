---
name: atlaslogo
description: Find and add international bank logos, payment network marks, global/regional merchant logos, MIT fintech category icons, and offline card statement matching (matchMerchant) from AtlasLogo to any React, Vue, Svelte, or Python app. Use when the user asks for bank logos (Chase, Revolut, Monzo, N26...), merchant logos (Amazon, Stripe, Uber, Starbucks...), payment badges (Visa, Mastercard, Apple Pay...), spend category icons, MCC lookup, or cleaning raw bank statement strings like "SQ *BLUE BOTTLE COFFEE SF".
---

# AtlasLogo Skill

Use the `atlaslogo` CLI (`npx atlaslogo ...`) to inspect IDs, test statement enrichment, and install zero-dependency components. Never guess an ID — always query the CLI first.

## 1. Search and inspect (machine-readable JSON)

```bash
npx atlaslogo list <query> --json                 # search across banks, merchants, networks, categories, city atlas
npx atlaslogo list --country us --banks --json    # filter by country pack (any pack code, e.g. us, gb, jp, cn, in, br; `npx atlaslogo help` lists all; global items always included) and kind
npx atlaslogo info chase amazon --json            # metadata, colors, MCCs, aliases, files, and CDN URLs
npx atlaslogo match "SQ *BLUE BOTTLE COFFEE SF" --country us --json
```

## 2. Add to the user's project

Pick the best integration path for the user's stack:

1. **React / Vue / Svelte (copy-paste standalone component, zero install)**:
   ```bash
   npx atlaslogo add chase amazon visa dining
   ```
   Auto-detects React, Vue, or Svelte from `package.json` (override with `--react`, `--vue`, `--svelte`, `--ts`, `--js`, `--dir <path>`).
2. **shadcn/ui registry**:
   ```bash
   npx shadcn@latest add https://atlaslogo.com/r/chase.json
   ```
3. **Runtime library & statement matching (Node/TS)**:
   ```bash
   npm install atlaslogo
   npx atlaslogo copy public/logos   # the components load SVGs from /logos; skip this if you use the CDN baseUrl below
   ```
   ```tsx
   import { matchMerchant, getBank, getCategory } from "atlaslogo";
   import { AtlasLogoProvider, MerchantTile, BankLogo, CategoryIcon } from "atlaslogo/react";

   const hit = matchMerchant("PAYPAL *SPOTIFY 4029357733", { country: "us" });
   // { merchant: { id: "spotify", ... }, aggregator: "paypal", confidence: 0.94 }

   // Without copied files, serve the SVGs from the CDN:
   <AtlasLogoProvider baseUrl="https://cdn.jsdelivr.net/npm/atlaslogo/logos">…</AtlasLogoProvider>
   ```
   Always pass the cardholder's `country` when known: a local brand's 1–3 letter code (`au`, `DM`, `BT`) only matches with it.
4. **Python fintech / AI pipelines (100% offline)**:
   ```bash
   python3 -m venv .venv && source .venv/bin/activate   # a global pip install is blocked on macOS / recent Linux
   pip install atlaslogo
   ```
   ```python
   from atlaslogo import match_merchant, get_bank

   hit = match_merchant("AMZN MKTP US*2K9X81", country="us")
   ```

## 3. Rights & guardrails

- Code, data, statement matcher, and `categories` line icons are **MIT**.
- Bank, network, and merchant logos are trademarks of their owners — use only for nominative identification in UI (next to transactions, cards, or bank accounts). Never alter marks or imply endorsement.
- AtlasLogo is open core: everything in this package stays free and MIT. Planned paid products sit on top of it: a hosted Match API (API keys, quotas) and Pro packs of original icons drawn in AtlasLogo's own style, sold via Polar.sh and never bundled in the OSS repository. Self-hosting `/api/match` stays free.
