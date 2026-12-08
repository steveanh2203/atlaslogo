# AtlasLogo

AtlasLogo is a global collection of verified logos for banks, merchants, and payment networks. Use the original artwork in transaction lists, merchant directories, payment interfaces, and design files.

[Browse the website](https://atlaslogo.com/logos) · [Download the collection](https://github.com/steveanh2203/atlaslogo/archive/refs/heads/main.zip) · [Read the JSON catalog](data/catalog.json)

[![AtlasLogo homepage with its Browse the library button and logo gallery](docs/images/atlaslogo-home.jpg)](https://atlaslogo.com/)

## What's in this GitHub snapshot

| Collection | Entries | Artwork files |
| --- | ---: | ---: |
| [Banks](logos/banks/) | 209 | 277 |
| [Merchants](logos/merchants/) | 1,292 | 1,292 |
| [Payment networks](logos/networks/) | 14 | 14 |
| **Total** | **1,515** | **1,583** |

The catalog covers **27 countries** and includes a global collection. Artwork counts include available variants, such as verified monochrome bank marks.

| [Techcombank](logos/banks/techcombank.svg) | [n8n](logos/merchants/n8n.svg) | [Telegram](logos/merchants/telegram.svg) | [Visa](logos/networks/visa.svg) |
| --- | --- | --- | --- |
| <img src="logos/banks/techcombank.svg" width="100" alt="Techcombank"> | <img src="logos/merchants/n8n.svg" width="100" alt="n8n"> | <img src="logos/merchants/telegram.svg" width="36" alt="Telegram"> | <img src="logos/networks/visa.svg" width="65" alt="Visa"> |

[![AtlasLogo catalog filtered to Vietnamese banks](docs/images/atlaslogo-catalog.jpg)](https://atlaslogo.com/logos?country=vn&type=bank)

## For developers

### Use a single logo

Open a file under [`logos/`](logos/) and download it into your app, or use the SVG URL directly. This example pins the asset to a specific Git commit so later catalog updates leave the URL's content stable.

```html
<img
  src="https://cdn.jsdelivr.net/gh/steveanh2203/atlaslogo@0f41769ab825d3eeebc29f384deadaa6d3943eb0/logos/banks/techcombank.svg"
  alt="Techcombank"
  width="150"
  height="21"
  style="object-fit: contain"
/>
```

Use the brand name as alternative text when the image identifies the brand on its own. If matching text already sits next to the image, use `alt=""`.

### Look up a logo from the catalog

[`data/catalog.json`](data/catalog.json) exposes `countries`, `banks`, `merchants`, and `networks`. Banks use `logos.color` and may include `logos.mono`. Merchants and networks use `logo`. Asset `file` paths are relative to the repository's `logos/` directory. Entries also include brand names, IDs, and available palette colors.

```js
const repo = "https://raw.githubusercontent.com/steveanh2203/atlaslogo/main/";
const response = await fetch(new URL("data/catalog.json", repo));
if (!response.ok) throw new Error(`AtlasLogo catalog returned ${response.status}`);

const { banks } = await response.json();
const bank = banks.find(({ id, country }) => id === "techcombank" && country === "vn");
if (!bank) throw new Error("Techcombank is missing from the catalog");

const logo = new URL(`logos/${bank.logos.color.file}`, repo).href;
console.log({ label: bank.name, logo });
```

Fetch the catalog once and reuse it across logo lookups. Keep the catalog and asset paths on the same Git ref when pinning a snapshot.

## For designers

1. Open the [logo catalog](https://atlaslogo.com/logos) and search by brand name or filter by country.
2. Open a logo to compare preview backgrounds, check the available variants, and see the palette.
3. Download the SVG. Drag the file onto your Figma canvas to keep its vectors, or use **Copy SVG** in the preview and paste it into the canvas. For raster deliverables, export the imported artwork at the desired size in your design tool.
4. Keep the original proportions and use the appropriate official variant for your background. Check the source before using an asset in a published design.

[![Techcombank asset preview showing background controls, downloads, and palette](docs/images/atlaslogo-asset.jpg)](https://atlaslogo.com/logos?q=Techcombank&logo=bank%3Atechcombank)

## Sources and trademark terms

[`extra/sources.json`](extra/sources.json) records the origin of each artwork file. [`extra/verified-logos.json`](extra/verified-logos.json) records the primary source, verification date, and SHA-256 hash.

AtlasLogo's original catalog material is covered by the [MIT license](LICENSE). Third-party logos remain the property of their owners and are included for identification. Follow the applicable brand guidelines and [trademark terms](TRADEMARKS.md).

To report a missing or outdated logo, [open an issue](https://github.com/steveanh2203/atlaslogo/issues/new) with the brand name, country, and a link to its official artwork or brand guidelines.
