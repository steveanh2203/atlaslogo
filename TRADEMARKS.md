# Trademarks & Asset Licensing

AtlasLogo strictly separates **open-source code & original icons** from **third-party brand marks**.

## What is covered by what

| Path / Asset | Rights & License |
| --- | --- |
| `src/`, `bin/`, `scripts/`, `python/`, `data/` | **MIT License** |
| `logos/categories/` (24px Fintech Category Line Icons) | **MIT License** — drawn originally for AtlasLogo |
| `logos/banks/`, `logos/merchants/`, `logos/networks/` | **Trademark of each respective owner** (nominative fair use only; placeholder monograms are MIT until replaced with official brand press-kit files) |
| **AtlasLogo Pro Packs** (sold separately via Polar.sh) | **Commercial License** — 100% original illustrated icons & UI kits. **No third-party trademarks are ever bundled or sold in Pro Packs.** |

## Permitted use of third-party brand marks

Third-party bank, payment network, and merchant logos are included solely for **nominative identification** inside financial applications (for example: next to a card transaction, connected bank account, or payment selector).

You must **not**:
1. Imply partnership, endorsement, or sponsorship by any bank or brand.
2. Modify, distort, or rebrand a third-party mark (except applying a single UI tint to official `*-mono.svg` masks).
3. Use any third-party mark in phishing, deceptive login screens, or impersonation flows.
4. Resell third-party brand marks as part of a paid icon pack, theme, or stock bundle.

## Sourcing & provenance

Every official third-party mark must come from the owner's official press kit, brand guidelines, official app store icon, or Wikimedia Commons, and its source URL must be recorded in `extra/sources.json`.

## Removal requests (Fast-track takedown)

If you represent a trademark owner and want a mark updated or removed, open a [Trademark Removal Request](.github/ISSUE_TEMPLATE/removal.yml).
Within **7 days**:
1. The asset is deleted from `main` and the website.
2. Its `id` is permanently added to `data/removed.json` (enforced by CI so it cannot be re-added).
3. A new npm and PyPI release is published without the asset, and older versions are deprecated where applicable.
