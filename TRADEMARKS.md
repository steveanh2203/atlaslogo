# Trademarks & Asset Licensing

AtlasLogo strictly separates **open-source code & original icons** from **third-party brand marks**.

## What is covered by what

| Path / Asset | Rights & License |
| --- | --- |
| `src/`, `bin/`, `scripts/`, `python/`, `data/` | **MIT License** |
| `logos/categories/` (24px Fintech Category Line Icons) | **MIT License** — drawn originally for AtlasLogo |
| `logos/banks/`, `logos/merchants/`, `logos/networks/` | **Trademark of each respective owner** (nominative fair use only; placeholder monograms are MIT until replaced with a sourced official file) |
| `logos/atlas/` (City Atlas artwork) | **MIT License** — drawn originally for AtlasLogo |
| **AtlasLogo Pro Packs** (planned, sold separately via Polar.sh) | **Commercial License** — original icons & UI kits drawn for AtlasLogo in its own style. **Never contain third-party marks, or redrawn/restyled versions of them.** Nothing already released under MIT moves into a Pro Pack. |

## Permitted use of third-party brand marks

Third-party bank, payment network, and merchant logos are included solely for **nominative identification** inside financial applications (for example: next to a card transaction, connected bank account, or payment selector).

You must **not**:
1. Imply partnership, endorsement, or sponsorship by any bank or brand.
2. Modify, distort, or rebrand a third-party mark (except applying a single UI tint to official `*-mono.svg` masks).
3. Use any third-party mark in phishing, deceptive login screens, or impersonation flows.
4. Resell third-party brand marks as part of a paid icon pack, theme, or stock bundle. Redrawing a mark in another style does not change this: the result is still the owner's trademark.

## Sourcing & provenance

Every third-party mark must come from one of these sources, in order of preference, with its provider and source URL recorded in `extra/sources.json`:

1. The owner's own press kit, brand guidelines, official app store icon, or the logo file served on the brand's own website.
2. Wikimedia Commons.
3. Public vector libraries that track official marks: Simple Icons, svgl, and vectorlogo.zone.

When an owner's own file becomes available, it replaces a file from a lower source. A source file's own license (for example CC-BY-SA on some Commons files) still applies alongside the owner's trademark. If no source can be verified, the brand keeps a placeholder monogram tile.

## Removal requests (Fast-track takedown)

If you represent a trademark owner and want a mark updated or removed, open a [Trademark Removal Request](.github/ISSUE_TEMPLATE/removal.yml).
Within **7 days**:
1. The asset is deleted from `main` and the website.
2. Its `id` is permanently added to `data/removed.json` (enforced by CI so it cannot be re-added).
3. A new npm and PyPI release is published without the asset, and older versions are deprecated where applicable.
