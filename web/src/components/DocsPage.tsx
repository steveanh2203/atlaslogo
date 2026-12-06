import { useEffect, useState, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { allItems } from "../lib/catalog";
import { data } from "../lib/matcher";
import { Link } from "../lib/route";
import { CodeBlock } from "./CodeBlock";

const GITHUB_URL =
  (import.meta.env as Record<string, string | undefined>).VITE_GITHUB_URL ||
  "https://github.com/steveanh2203/atlaslogo";

const GROUPS: Array<{ title: string; links: Array<[string, string]> }> = [
  {
    title: "Start",
    links: [
      ["quick-start", "Quick start"],
      ["country-packs", "Country packs"],
    ],
  },
  {
    title: "CLI & Frameworks",
    links: [
      ["cli", "The npx CLI"],
      ["frameworks", "React, Vue & Svelte"],
      ["shadcn", "shadcn registry"],
    ],
  },
  {
    title: "Data & Enrichment",
    links: [
      ["matcher", "Statement matching"],
      ["data", "Data schema & API"],
      ["artwork", "City artwork & icons"],
    ],
  },
  {
    title: "Other Stacks",
    links: [
      ["python", "Python SDK"],
      ["api-cdn", "Edge API & CDN"],
      ["agents", "AI coding agents"],
    ],
  },
  {
    title: "Project",
    links: [
      ["contributing", "Contributing"],
      ["trademarks", "Trademarks & license"],
    ],
  },
];

const ALL_IDS = GROUPS.flatMap((g) => g.links.map(([id]) => id));

function DocSection({ id, n, title, children }: { id: string; n: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-line py-10 first:border-t-0 first:pt-0">
      <p className="font-mono text-xs text-accent">{n}</p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
      <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-ink-2">{children}</div>
    </section>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: Array<Array<ReactNode>> }) {
  return (
    <div className="my-4 overflow-x-auto rounded-xl border border-line">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-line bg-sheet font-mono text-xs text-mute">
            {headers.map((h) => (
              <th key={h} className="px-4 py-2.5 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line last:border-b-0">
              {r.map((cell, j) => (
                <td key={j} className="px-4 py-2.5 align-top text-ink-2">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const ic = "rounded bg-well px-1.5 py-0.5 font-mono text-[13px] text-ink";

export function DocsPage() {
  const [active, setActive] = useState<string>("quick-start");

  useEffect(() => {
    const prev = document.title;
    document.title = "Docs · AtlasLogo";
    return () => {
      document.title = prev;
    };
  }, []);

  useEffect(() => {
    const els = ALL_IDS.map((id) => document.getElementById(id)).filter((x): x is HTMLElement => Boolean(x));
    if (els.length === 0 || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target.id) setActive(visible.target.id);
      },
      { rootMargin: "-15% 0px -70% 0px", threshold: 0 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="mx-auto grid min-h-[calc(100svh-56px)] max-w-[1400px] grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)]">
      {/* Sticky Left Docs Rail */}
      <aside className="hidden border-r border-line lg:block">
        <div className="sticky top-14 h-[calc(100svh-56px)] overflow-y-auto px-5 py-7">
          <p className="font-mono text-xs text-mute">AtlasLogo v{data.version}</p>
          <nav aria-label="Documentation sections" className="mt-5 space-y-6">
            {GROUPS.map((g) => (
              <div key={g.title}>
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-mute">{g.title}</p>
                <ul className="mt-2 space-y-0.5 border-l border-line">
                  {g.links.map(([id, label]) => {
                    const on = active === id;
                    return (
                      <li key={id}>
                        <a
                          href={`#${id}`}
                          onClick={() => setActive(id)}
                          className={`-ml-px block border-l-2 py-1.5 pl-3.5 text-sm transition-colors ${
                            on
                              ? "border-accent font-bold text-ink"
                              : "border-transparent text-ink-2 hover:border-line-strong hover:text-ink"
                          }`}
                        >
                          {label}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </aside>

      {/* Main Docs Content */}
      <main className="min-w-0 px-4 py-10 sm:px-8 lg:px-12 lg:py-12">
        <div className="mx-auto max-w-[820px]">
          {/* Mobile Section Chips */}
          <div className="mb-8 flex gap-1.5 overflow-x-auto pb-2 lg:hidden">
            {GROUPS.flatMap((g) => g.links).map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  active === id ? "border-ink bg-ink text-paper" : "border-line-strong text-ink-2"
                }`}
              >
                {label}
              </a>
            ))}
          </div>

          <header className="mb-10 border-b border-line pb-8">
            <p className="font-mono text-xs text-accent">DOCUMENTATION · v{data.version}</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">AtlasLogo Docs</h1>
            <p className="mt-4 text-base leading-relaxed text-ink-2 sm:text-lg">
              Everything you need to install {allItems.length} international bank, payment network and merchant marks, run offline
              card statement matching across {data.countries.length} countries, or wire AtlasLogo into React, Vue, Svelte, shadcn,
              Python, and AI coding agents. Zero runtime dependencies.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-sm">
              <Link href="/logos" className="inline-flex items-center gap-1.5 font-bold text-ink underline decoration-accent decoration-2 underline-offset-4">
                Browse the logo library <ArrowUpRight className="h-4 w-4" />
              </Link>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-ink-2 hover:text-ink"
              >
                View source on GitHub <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </header>

          {/* 01 Quick Start */}
          <DocSection id="quick-start" n="01" title="Quick start">
            <p>
              Pick whichever workflow fits your stack. For quick UI work, write standalone components directly into your codebase
              with zero install — the SVG travels inside the file:
            </p>
            <CodeBlock
              id="qs-cli"
              lang="bash"
              code={`npx atlaslogo add chase mufg visa lawson tokyo groceries`}
            />
            <p>
              Or install the zero-dependency package when you need runtime lookups, Country Packs, or offline card statement
              enrichment:
            </p>
            <CodeBlock
              id="qs-npm"
              lang="bash"
              code={`npm install atlaslogo\nnpx atlaslogo copy public/logos   # the SVGs the React, Vue & Svelte components load`}
            />
            <p>For Python, install into a virtual environment (macOS and recent Linux block a global pip install):</p>
            <CodeBlock
              id="qs-pip"
              lang="bash"
              code={`python3 -m venv .venv && source .venv/bin/activate   # Windows: .venv\\Scripts\\activate\npip install atlaslogo`}
            />
            <CodeBlock
              id="qs-usage"
              lang="tsx"
              code={`import { getBank, matchMerchant } from "atlaslogo";
import { BankLogo, MerchantTile, CategoryIcon } from "atlaslogo/react";

const hit = matchMerchant("SQ *BLUE BOTTLE COFFEE SAN FRANCISCO CA", { country: "us" });
// => { merchant: { id: "blue-bottle", ... }, aggregator: "square", category: { id: "coffee" }, confidence: 0.99 }

getBank("chase")?.color; // "#117ACA"

<BankLogo bank="chase" height={24} />
<MerchantTile merchant="lawson" size={40} />
<CategoryIcon category="groceries" size={20} />`}
            />
          </DocSection>

          {/* 02 Country Packs */}
          <DocSection id="country-packs" n="02" title="Country packs">
            <p>
              AtlasLogo separates global payment rails &amp; cross-border brands (<code className={ic}>global</code>) from
              country-specific banks, local merchants, and city artwork. This keeps statement matching accurate and lets you load
              only the markets your app serves.
            </p>
            <Table
              headers={["Code", "Country", "Currency", "Included banks & local brands"]}
              rows={data.countries.map((c) => [
                <code key="c" className={ic}>
                  {c.code}
                </code>,
                <span key="n" className="font-semibold text-ink">
                  {c.name}
                </span>,
                <span key="cur" className="font-mono text-xs">
                  {c.currency}
                </span>,
                `${data.banks.filter((b) => b.country === c.code).length} banks · ${data.merchants.filter((m) => m.country === c.code).length} local merchants${c.flagshipCity ? ` · ${c.flagshipCity} artwork` : ""}`,
              ])}
            />
            <CodeBlock
              id="cp-code"
              lang="ts"
              code={`import { getCountryPack, getCountry } from "atlaslogo";
import jpPackJson from "atlaslogo/countries/jp.json";

getCountry("jp"); // { code: "jp", name: "Japan", currency: "JPY", ... }
const jp = getCountryPack("jp");
// jp.banks     -> MUFG, SMBC, Mizuho, Rakuten Bank, PayPay
// jp.merchants -> global merchants + 7-Eleven, Lawson, FamilyMart, UNIQLO, MUJI, Rakuten, ANA
// jp.atlas     -> Tokyo (line, duotone, seal)`}
            />
          </DocSection>

          {/* 03 The npx CLI */}
          <DocSection id="cli" n="03" title="The npx CLI">
            <p>
              Works with <code className={ic}>npx</code>, <code className={ic}>pnpm dlx</code>,{" "}
              <code className={ic}>yarn dlx</code>, and <code className={ic}>bunx</code>. Every query command supports{" "}
              <code className={ic}>--json</code> for scripting and AI coding agents.
            </p>
            <Table
              headers={["Command", "What it does"]}
              rows={[
                [
                  <code key="add" className={ic}>
                    atlaslogo add &lt;id...&gt;
                  </code>,
                  "Writes standalone React, Vue, or Svelte components (auto-detected from package.json; override with --react, --vue, --svelte, --ts, --js, --dir <path>, --overwrite).",
                ],
                [
                  <code key="list" className={ic}>
                    atlaslogo list [query]
                  </code>,
                  `Search IDs, names, aliases, categories, and MCCs. Filter with --country <${data.countries.map((c) => c.code).join("|")}>, --banks, --merchants, --networks, --categories, --atlas, --json.`,
                ],
                [
                  <code key="info" className={ic}>
                    atlaslogo info &lt;id...&gt;
                  </code>,
                  "Print full metadata, hex colours, MCCs, aliases, and pinned jsDelivr CDN URLs (--json).",
                ],
                [
                  <code key="match" className={ic}>
                    atlaslogo match &quot;&lt;text&gt;&quot;
                  </code>,
                  "Test offline statement enrichment directly from your terminal (--country <iso2>, --mcc <code>, --json).",
                ],
                [
                  <code key="copy" className={ic}>
                    atlaslogo copy &lt;dir&gt;
                  </code>,
                  "Copy raw SVG assets into a public folder such as public/logos (--banks, --merchants, --networks, --categories, --atlas, --overwrite).",
                ],
                [
                  <code key="skill" className={ic}>
                    atlaslogo skill
                  </code>,
                  "Install the AtlasLogo Agent Skill into .claude/skills/atlaslogo/ (or --global / --dir <path>).",
                ],
              ]}
            />
            <CodeBlock
              id="cli-ex"
              lang="bash"
              code={`npx atlaslogo list --country jp --banks --json
npx atlaslogo match "LAWSON SHIBUYA TOKYO JP" --country jp --json
npx atlaslogo add chase amazon tokyo --vue --dir src/components/logos
npx atlaslogo copy public/logos`}
            />
          </DocSection>

          {/* 04 React, Vue & Svelte */}
          <DocSection id="frameworks" n="04" title="React, Vue & Svelte">
            <p>
              When loading assets dynamically at runtime (for example, rendering transaction feeds or bank pickers), copy the static
              assets once with <code className={ic}>npx atlaslogo copy public/logos</code> and configure your base URL. To skip
              the copy, set <code className={ic}>baseUrl</code> to the CDN instead:{" "}
              <code className={ic}>{`https://cdn.jsdelivr.net/npm/atlaslogo@${data.version}/logos`}</code>.
            </p>
            <CodeBlock
              id="fw-react"
              lang="tsx"
              code={`// React (atlaslogo/react)
import { AtlasLogoProvider, BankLogo, MerchantTile, NetworkBadge, CategoryIcon } from "atlaslogo/react";

export function App() {
  return (
    <AtlasLogoProvider baseUrl="/logos">
      <BankLogo bank="chase" height={24} variant="mono" />
      <MerchantTile merchant="spotify" size={44} radius={12} />
      <NetworkBadge network="visa" height={24} />
      <CategoryIcon category="coffee" size={20} color="currentColor" />
    </AtlasLogoProvider>
  );
}`}
            />
            <CodeBlock
              id="fw-vue-svelte"
              lang="ts"
              code={`// Vue 3 (atlaslogo/vue)
import { atlaslogoPlugin, BankLogo, MerchantTile } from "atlaslogo/vue";
app.use(atlaslogoPlugin, { baseUrl: "/logos" });

// Svelte 5 (atlaslogo/svelte)
import { setLogoBaseUrl, resolveBankUrl, resolveMerchantUrl } from "atlaslogo/svelte";
setLogoBaseUrl("/logos");
const src = resolveBankUrl("monzo", "mono"); // "/logos/banks/monzo-mono.svg"`}
            />
          </DocSection>

          {/* 05 shadcn registry */}
          <DocSection id="shadcn" n="05" title="shadcn registry">
            <p>
              All {allItems.length} banks, merchants, payment networks, MIT category icons, and City Atlas artworks are published as
              ready-to-install <code className={ic}>shadcn/ui</code> registry items (<code className={ic}>registry.json</code> and{" "}
              <code className={ic}>/r/&lt;id&gt;.json</code>).
            </p>
            <CodeBlock
              id="shadcn-cmd"
              lang="bash"
              code={`npx shadcn@latest add https://atlaslogo.com/r/chase.json
npx shadcn@latest add https://atlaslogo.com/r/visa.json
npx shadcn@latest add https://atlaslogo.com/r/tokyo.json`}
            />
          </DocSection>

          {/* 06 Statement matching */}
          <DocSection id="matcher" n="06" title="Statement matching">
            <p>
              <code className={ic}>matchMerchant()</code> runs 100% offline in O(N) microseconds with zero API keys. It follows a
              deterministic 5-stage pipeline shared identically between JavaScript and Python:
            </p>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Strip payment aggregators</strong>: detects prefixes like{" "}
                <code className={ic}>SQ *</code>, <code className={ic}>TST*</code>, <code className={ic}>PAYPAL *</code>,{" "}
                <code className={ic}>STRIPE*</code>, <code className={ic}>CRV*</code>, <code className={ic}>DD *</code>,{" "}
                <code className={ic}>KLARNA*</code> and preserves the detected channel in <code className={ic}>aggregator</code>.
              </li>
              <li>
                <strong className="text-ink">Normalize &amp; tokenize</strong>: strips diacritics (NFD), lowercases, splits on
                punctuation and symbols.
              </li>
              <li>
                <strong className="text-ink">Guard exclusions</strong>: enforces <code className={ic}>notWith</code> rules (e.g.{" "}
                <code className={ic}>UBER *EATS</code> never mis-matches <code className={ic}>uber</code>, and{" "}
                <code className={ic}>AMAZON WEB SERVICES</code> resolves cleanly to <code className={ic}>aws</code>).
              </li>
              <li>
                <strong className="text-ink">Score whole-word aliases</strong>: prioritizes earliest token match, longest alias,
                requested <code className={ic}>country</code> pack, and optional ISO 18245 <code className={ic}>mcc</code> hint.
              </li>
              <li>
                <strong className="text-ink">Attach enrichment</strong>: returns merchant metadata, brand colours, spend category,
                MCC list, matched alias, and a normalized confidence score.
              </li>
            </ol>
            <CodeBlock
              id="match-code"
              lang="ts"
              code={`import { matchMerchant, stripAggregator } from "atlaslogo";

stripAggregator("SQ *BLUE BOTTLE COFFEE SAN FRANCISCO CA");
// => { aggregator: "square", aggregatorName: "Square", cleaned: "BLUE BOTTLE COFFEE SAN FRANCISCO CA" }

matchMerchant("CRV*PRET A MANGER CANARY WHARF", { country: "gb", mcc: "5814" });
// => {
//   merchant: { id: "pret", name: "Pret A Manger", mccs: ["5814"], ... },
//   category: { id: "coffee", name: "Coffee & Bakery", ... },
//   aggregator: "curve",
//   country: "gb",
//   confidence: 0.99
// }`}
            />
          </DocSection>

          {/* 07 Data schema & API */}
          <DocSection id="data" n="07" title="Data schema & API">
            <p>
              All exports ship with full TypeScript declarations (<code className={ic}>.d.ts</code> &amp;{" "}
              <code className={ic}>.d.cts</code>) for both ESM and CommonJS.
            </p>
            <Table
              headers={["Export / Function", "Description"]}
              rows={[
                [<code key="1" className={ic}>countries, banks, merchants, networks, categories, atlas</code>, "Full immutable catalog arrays."],
                [<code key="2" className={ic}>getBank(id), getMerchant(id), getNetwork(id), getCategory(id), getAtlas(id)</code>, "O(1) Map lookups by kebab-case ID."],
                [<code key="3" className={ic}>getCountry(code), getCountryPack(code)</code>, "Country metadata and filtered banks + merchants + city artwork."],
                [<code key="4" className={ic}>getCategoryByMcc(mcc)</code>, "Map a 4-digit ISO 18245 MCC string (e.g. \"5411\") to its canonical spend category."],
                [<code key="5" className={ic}>logoUrl(entry, baseUrl?, variant?)</code>, "Build asset URLs; variant accepts \"color\" | \"mono\" for banks, or \"line\" | \"duotone\" | \"seal\" for city artwork."],
                [<code key="6" className={ic}>atlaslogo/meta.json</code>, "Complete catalog as static JSON for any language or build pipeline."],
              ]}
            />
          </DocSection>

          {/* 08 City artwork & icons */}
          <DocSection id="artwork" n="08" title="City artwork & MIT icons">
            <p>
              AtlasLogo ships two 100% original MIT-licensed artwork collections drawn from scratch — completely free for commercial
              products, dashboards, and landing pages:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">5 Flagship City Artworks</strong> (<code className={ic}>new-york</code>,{" "}
                <code className={ic}>london</code>, <code className={ic}>paris</code>, <code className={ic}>berlin</code>,{" "}
                <code className={ic}>tokyo</code>), each available in <code className={ic}>line</code>,{" "}
                <code className={ic}>duotone</code>, and 200×200 GPS <code className={ic}>seal</code> variants.
              </li>
              <li>
                <strong className="text-ink">16 Fintech Category Icons</strong> (24×24 grid,{" "}
                <code className={ic}>stroke=&quot;currentColor&quot;</code>, mapped to ISO 18245 MCC codes).
              </li>
            </ul>
            <CodeBlock
              id="art-code"
              lang="ts"
              code={`import { getAtlas, logoUrl } from "atlaslogo";

const tokyo = getAtlas("tokyo");
logoUrl(tokyo, "/logos", "line");    // "/logos/atlas/tokyo-line.svg"
logoUrl(tokyo, "/logos", "duotone"); // "/logos/atlas/tokyo-duotone.svg"
logoUrl(tokyo, "/logos", "seal");    // "/logos/atlas/tokyo-seal.svg"`}
            />
          </DocSection>

          {/* 09 Python SDK */}
          <DocSection id="python" n="09" title="Python SDK">
            <p>
              Built for fintech backends, data notebooks, and AI pipelines on Python 3.10+. Zero dependencies, offline-first, and
              tested against the exact same statement fixture suite as the JS engine.
            </p>
            <CodeBlock
              id="py-code"
              lang="python"
              code={`from atlaslogo import (
    match_merchant,
    get_country_pack,
    get_atlas,
    logo_url,
    data_uri,
    inline_svg,
)

hit = match_merchant("SNCF CONNECT PARIS GARE DE LYON", country="fr")
print(hit["merchant"]["id"], hit["category"]["name"])  # sncf Transport

pack = get_country_pack("jp")
tokyo = get_atlas("tokyo")
print(logo_url(tokyo, variant="seal"))  # /logos/atlas/tokyo-seal.svg

# Embed directly into PDF reports, HTML emails, or Jupyter notebooks
uri = data_uri(hit["merchant"])
svg = inline_svg(tokyo, variant="duotone")`}
            />
          </DocSection>

          {/* 10 Edge API & CDN */}
          <DocSection id="api-cdn" n="10" title="Edge API & CDN">
            <p>
              Need an HTTP endpoint or a zero-build CDN link? The repository includes a Cloudflare Worker (and matching Node Docker
              container) serving both static assets and a live statement enrichment API:
            </p>
            <CodeBlock
              id="api-curl"
              lang="bash"
              code={`# Live Edge Statement Enrichment API
curl "https://atlaslogo.com/api/match?q=LAWSON%20SHIBUYA%20TOKYO%20JP&country=jp"

# Health & available country packs
curl "https://atlaslogo.com/api/health"

# Static jsDelivr CDN (pinned to version)
https://cdn.jsdelivr.net/npm/atlaslogo@${data.version}/logos/networks/visa.svg
https://cdn.jsdelivr.net/npm/atlaslogo@${data.version}/dist/meta.json`}
            />
          </DocSection>

          {/* 11 AI Coding Agents */}
          <DocSection id="agents" n="11" title="AI coding agents">
            <p>
              AtlasLogo is engineered to be agent-native. Install the official Agent Skill so Claude Code, Cursor, Codex, or
              Antigravity always queries real IDs via CLI instead of guessing or fabricating SVGs:
            </p>
            <CodeBlock
              id="agent-cmd"
              lang="bash"
              code={`npx atlaslogo skill                  # installs into .claude/skills/atlaslogo/SKILL.md
npx atlaslogo list --country de --json
npx atlaslogo info deutsche-bank --json`}
            />
          </DocSection>

          {/* 12 Contributing */}
          <DocSection id="contributing" n="12" title="Contributing">
            <p>
              Contributions of new banks, local merchants, statement aliases, and entire Country Packs are welcome. Only verified
              official SVG sources (press kits, brand guidelines, Wikimedia Commons, or Simple Icons) are accepted, and every file
              must be logged in <code className={ic}>extra/sources.json</code>.
            </p>
            <CodeBlock
              id="contrib-cmd"
              lang="bash"
              code={`# Run full local or Docker Cloud Sandbox verification
npm run verify

# Or inside the isolated Docker sandbox:
docker compose run --rm sandbox npm run verify`}
            />
            <p>
              CI automatically validates kebab-case IDs, uppercase <code className={ic}>#RRGGBB</code> hex colours, SVG security
              (no scripts or event handlers), <code className={ic}>data/removed.json</code> takedown compliance, JS/Python parity,
              shadcn registry freshness, and the web build.
            </p>
          </DocSection>

          {/* 13 Trademarks & License */}
          <DocSection id="trademarks" n="13" title="Trademarks & license">
            <p>
              <strong className="text-ink">MIT License</strong> covers all source code, data catalogs, the statement matcher, the 16
              category icons, and all 5 hand-drawn City Atlas artworks (Line, Duotone &amp; Passport Seals).
            </p>
            <p>
              Bank, payment network, and merchant logos remain the trademarks of their respective owners and are provided strictly
              for nominative identification inside financial interfaces. Brand owners can open a removal or update request on GitHub
              and we honour all requests within 7 days by removing the asset and permanently adding its ID to{" "}
              <code className={ic}>data/removed.json</code>.
            </p>
          </DocSection>
        </div>
      </main>
    </div>
  );
}
