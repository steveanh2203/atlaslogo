# Changelog

All notable changes to the `atlaslogo` npm and PyPI packages. Versions follow [Semantic Versioning](https://semver.org/).

## Unreleased

### Added
- Official logos replace 38 monogram placeholders across banks, networks and merchants:
  - **Banks:** RBC, CIBC, NAB, DBS, EQ Bank, bunq, Nubank, stc bank, Kotak Mahindra Bank, Techcombank, ASN Bank,
    LINE BK, Emirates NBD, Yapı Kredi, Yuh, Wio Bank (plus derived mono variants).
  - **Networks:** WeChat Pay.
  - **Merchants:** Lieferando, Thuisbezorgd, Pyszne.pl, 99, Empik, Blibli, TotalEnergies, Loblaws, Accor, bp,
    Luckin Coffee, Ampol, StarHub, Conad, Al-Othaim, PX Mart, THSR, migrolino, k kiosk, Transport for NSW, Cold Storage.

### Changed
- Upgraded 15 logos to their latest official rebrands, full emblems, or pure-vector files (eliminating raster-embedded SVGs):
  - **2021–2024 rebrands:** PayPal (2024), Decathlon (2024 Orbit), Wise (2023), Lloyds Bank (2024), HK Express (2023), Viettel (2021).
  - **Full emblem + wordmark upgrades:** Vietnam Airlines (Golden Lotus from `vietnamairlines.com`), FamilyMart (full striped mark), Deutsche Bank, NatWest, Swedbank.
  - **Pure vector replacing raster-embedded SVGs:** Google Pay, KT (746 KB → 1.1 KB), Garanti BBVA, IDFC First Bank.

### Fixed
- Logo sync reads UTF-16 SVGs from Wikimedia Commons instead of rejecting them as invalid.
- Logo sync applies `recolor` to root `<svg fill="...">` attributes and inlines `<style>` fill classes on Wikimedia merchant tiles so inlined SVGs never clash.

## 0.1.4 — 2026-12-06

### Added
- **22 new Country Packs** (27 in all): `ae`, `au`, `br`, `ca`, `ch`, `cn`, `es`, `hk`, `id`, `in`, `it`, `kr`, `mx`, `nl`,
  `pl`, `sa`, `se`, `sg`, `th`, `tr`, `tw`, `vn` — the top retail banks and the merchants that show up on local card
  statements, with matching statement fixtures.
- **More global coverage:** UnionPay, Diners Club, Maestro, girocard, Samsung Pay, Cartes Bancaires, Alipay and
  WeChat Pay networks, plus ~70 global and US/UK merchants (streaming, software, travel, fuel, retail).
- Logos come only from official sources (Wikimedia Commons, Simple Icons, vectorlogo.zone, the brand's own site);
  brands without one get a labelled monogram placeholder, recorded as `placeholder` in `extra/sources.json`.

### Fixed
- Derived bank mono logos now read `rgb()` colours, so lettering knocked out of a box stays visible.
- Logo sync accepts a `viewBox` override for Commons files whose artwork spills past their own viewBox.
- Logo sync inlines DOCTYPE entities from Illustrator exports instead of leaving the SVG broken.
- `atlaslogo help` lists every pack code instead of a fixed five.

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
