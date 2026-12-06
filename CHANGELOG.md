# Changelog

All notable changes to the `atlaslogo` npm and PyPI packages. Versions follow [Semantic Versioning](https://semver.org/).

## 0.1.3 — 2026-12-06

### Fixed
- **CLI:** `atlaslogo add --vue` / `--svelte` now prints a default import (`import ChaseLogo from "./ChaseLogo.vue"`);
  the named import it printed before doesn't exist in a `.vue` or `.svelte` file.

### Docs
- The npm and Python install commands are separate blocks, and Python installs into a virtual environment.

## 0.1.2 — 2026-12-06

### Fixed
- **Matcher:** a country brand's 1–3 letter alias (`au`, `DM`, `BT`, `ANA`) only matches when you pass the cardholder's
  `country`. Before, `AU BON PAIN` or `DM AUTO REPAIR` resolved to Japan's au or dm-drogerie markt. Same rule in JS and Python.
- **CLI:** `atlaslogo copy` now copies the City Atlas artwork too (and takes `--atlas`). The help lists the real country
  codes (`us`, `gb`, `fr`, `de`, `jp`) and the `--atlas` filter.

### Changed
- **Logos:** official Greggs and Blue Bottle tiles replace their monogram placeholders. Doutor and Trainline are framed
  larger. 16 bank mono logos (BNP Paribas, Qonto, Chime, Société Générale, Crédit Agricole, SMBC, PayPay, Postbank,
  comdirect, Volksbank, LCL, NatWest, U.S. Bank, PNC, SoFi, Schwab) are now derived from the official colour files
  instead of placeholders.
- Derived mono SVGs use their own ids and class names, so the colour and mono logo can be inlined on one page.

### Docs
- The install guide now includes the `npx atlaslogo copy public/logos` step the React, Vue, and Svelte components need,
  and the CDN `baseUrl` alternative.

## 0.1.1 — 2026-12-06

- First release published from CI with trusted publishing (npm provenance, PyPI). Fixes the PyPI upload folder.

## 0.1.0 — 2026-12-06

- First public release: bank, network, and merchant logos in Country Packs (`us`, `gb`, `fr`, `de`, `jp`, `global`),
  the offline statement matcher (JS and Python), the CLI, React/Vue/Svelte components, the shadcn registry, 16 MIT
  category icons, and 5 City Atlas artworks.
