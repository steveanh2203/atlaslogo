import { useMemo, useState } from "react";
import { ArrowDown, Check, Copy } from "lucide-react";
import { matchMerchantLive } from "../lib/matcher";
import { COUNTRY_LABEL, itemByKey, useCopy } from "../lib/catalog";
import { useScramble } from "../lib/motion";
import { LogoMark } from "./LogoMark";

const SAMPLES = [
  { label: "Starbucks", text: "STARBUCKS STORE 08812 SEATTLE WA", country: "us" },
  { label: "Blue Bottle", text: "SQ *BLUE BOTTLE COFFEE SAN FRANCISCO CA", country: "us" },
  { label: "Spotify", text: "PAYPAL *SPOTIFY 4029357733", country: "us" },
  { label: "Pret", text: "CRV*PRET A MANGER CANARY WHARF", country: "gb" },
  { label: "REWE", text: "REWE SAGT DANKE MUNICH DE", country: "de" },
  { label: "SNCF", text: "SNCF CONNECT PARIS GARE DE LYON", country: "fr" },
  { label: "Lawson", text: "LAWSON SHIBUYA TOKYO JP", country: "jp" },
];

/** Before → after: one raw statement line in, one recognised merchant out. */
export function Matcher() {
  const { copiedKey, copy } = useCopy();
  const [input, setInput] = useState(SAMPLES[0].text);
  // Samples match within their own country; typed lines search every pack.
  const [country, setCountry] = useState(SAMPLES[0].country);
  const [showJson, setShowJson] = useState(false);
  const hit = useMemo(() => matchMerchantLive(input, country), [input, country]);
  const name = useScramble(hit?.merchant.name ?? "No match");
  const merchantItem = hit ? itemByKey.get(`merchant:${hit.merchant.id}`) : undefined;
  const categoryItem = hit?.category ? itemByKey.get(`category:${hit.category.id}`) : undefined;
  const runKey = `${input}|${country}`;

  const json = hit && {
    id: hit.merchant.id,
    name: hit.merchant.name,
    country: hit.country,
    aggregator: hit.aggregator,
    category: hit.category?.id ?? null,
    mccs: hit.merchant.mccs,
    confidence: hit.confidence,
  };

  const facts = hit
    ? [
        hit.aggregatorName ? `via ${hit.aggregatorName}` : "Paid direct",
        hit.category?.name ?? "Other",
        `MCC ${hit.merchant.mccs.join(" · ")}`,
        COUNTRY_LABEL[hit.country] ?? hit.country,
      ]
    : [];

  return (
    <div className="mx-auto max-w-[880px]">
      {/* Before */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm text-mute">Try a line:</span>
        {SAMPLES.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => {
              setInput(s.text);
              setCountry(s.country);
            }}
            aria-pressed={input === s.text}
            className={`min-h-9 rounded-full border px-3.5 text-sm transition-colors ${
              input === s.text ? "border-ink bg-ink font-bold text-paper" : "border-line-strong text-ink-2 hover:border-ink hover:text-ink"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      <label className="mt-4 block">
        <span className="sr-only">Raw statement line</span>
        <span className="relative block overflow-hidden rounded-xl border border-line-strong bg-well focus-within:border-ink">
          <input
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setCountry("all");
            }}
            spellCheck={false}
            placeholder="Paste a line from your card statement"
            className="h-16 w-full bg-transparent px-5 font-mono text-sm text-ink outline-none placeholder:text-mute sm:text-base"
          />
          <span key={runKey} aria-hidden className="ma-beam pointer-events-none absolute inset-y-0 w-0.5 bg-accent" />
        </span>
      </label>

      <ArrowDown aria-hidden className="mx-auto my-4 h-5 w-5 text-accent" />

      {/* After */}
      <div className="rounded-xl border border-line bg-sheet p-5 sm:p-7">
        {showJson ? (
          <pre className="overflow-auto font-mono text-xs leading-relaxed text-ink">{JSON.stringify(json, null, 2)}</pre>
        ) : (
          <>
            <div className="flex items-center gap-4 sm:gap-6">
              <span
                key={hit?.merchant.id ?? "none"}
                className="ma-pop flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-plate sm:h-20 sm:w-20">
                {merchantItem ? <LogoMark item={merchantItem} className="h-3/4 w-3/4" /> : <span className="font-mono text-2xl text-black/40">?</span>}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[clamp(26px,3.6vw,44px)] font-bold leading-none tracking-tight">{name}</p>
                <p className="mt-2 truncate font-mono text-xs text-mute">{hit ? hit.merchant.domain : "Not in the catalog yet"}</p>
              </div>
              {hit && (
                <p className="hidden shrink-0 text-right sm:block">
                  <span className="block font-display text-3xl font-bold tabular-nums">{Math.round(hit.confidence * 100)}%</span>
                  <span className="text-xs text-mute">confidence</span>
                </p>
              )}
            </div>
            {hit ? (
              <ul key={runKey} className="mt-6 flex flex-wrap gap-2">
                {facts.map((f, i) => (
                  <li key={f} className="ma-pop inline-flex min-h-8 items-center gap-2 rounded-full border border-line px-3 text-sm" style={{ animationDelay: `${i * 80}ms` }}>
                    {i === 1 && categoryItem && <LogoMark item={categoryItem} className="h-4 w-4" />}
                    {f}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-6 text-sm text-ink-2">No merchant recognised. Try one of the sample lines above.</p>
            )}
          </>
        )}
        {hit && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
            <button
              type="button"
              onClick={() => copy(`npx atlaslogo add ${hit.merchant.id}`, "add")}
              className="inline-flex min-h-9 items-center gap-2 font-mono text-xs text-ink-2 hover:text-ink"
            >
              <span className="text-accent">$</span> npx atlaslogo add {hit.merchant.id}
              {copiedKey === "add" ? <Check className="h-3.5 w-3.5 text-accent" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
            <button type="button" onClick={() => setShowJson((v) => !v)} className="min-h-9 text-mute underline-offset-4 hover:text-ink hover:underline">
              {showJson ? "Show card" : "Show JSON"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
