# Contributing to AtlasLogo

Thank you for helping expand AtlasLogo across regions and payment ecosystems.

## Adding a bank, merchant, or region pack

1. **Choose a clean kebab-case `id`** (lowercase ASCII, no accents): e.g. `chase`, `blue-bottle`, `monzo`.
2. **Place data in the right scope**:
   - Global payment rails → `data/global/networks.json`
   - Global multi-country merchants → `data/global/merchants.json`
   - Region-specific banks or merchants → `data/regions/<iso2>/banks.json` or `merchants.json`
3. **Add the asset file**:
   - `logos/banks/<id>.svg` (preferred) or `.png`
   - `logos/merchants/<id>.svg` (square tile) or `.png` (512×512)
   - `logos/networks/<id>.svg`
   - `logos/categories/<id>.svg` (24×24 `currentColor`, stroke `1.75` — original MIT artwork only)
4. **Record provenance** in `extra/sources.json` (official press kit, brand guidelines, official app store icon, the brand's own website, or Wikimedia Commons).
5. **Run full verification**:
   ```bash
   npm run verify
   ```
   CI rejects missing files, malformed hex colors, duplicate IDs, removed IDs (`data/removed.json`), or unsafe SVG elements (`<script>`, `on*=` attributes, external `http://` links).

## Adding a new Region Pack (e.g. `jp`, `sg`, `ca`, `au`)

1. Create `data/regions/<iso2>/banks.json` and `data/regions/<iso2>/merchants.json`.
2. Add realistic anonymized statement test cases to `data/fixtures/statements.json`.
3. Run `npm run verify` — the build script automatically discovers and compiles the new region pack into `dist/regions/<iso2>.json`, the CLI, the Python SDK, and the web explorer.
