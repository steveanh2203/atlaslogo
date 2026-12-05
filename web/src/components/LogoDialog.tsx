import { useEffect, useRef, useState, type Ref } from "react";
import { Check, ChevronDown, Copy, Download, X } from "lucide-react";
import {
  COUNTRY_LABEL,
  KIND_LABEL,
  downloadPng,
  fetchSvg,
  fileName,
  hexToRgb,
  logoSrc,
  snippets,
  useCopy,
  type SnippetTab,
  type UnifiedItem,
} from "../lib/catalog";
import { data } from "../lib/matcher";
import { HighlightedPre } from "./CodeBlock";
import { LogoMark } from "./LogoMark";

type Stage = "white" | "paper" | "ink" | "clear";
const STAGES: Array<[Stage, string]> = [
  ["white", "White"],
  ["paper", "Paper"],
  ["ink", "Ink"],
  ["clear", "Clear"],
];
const STAGE_CLASS: Record<Stage, string> = {
  white: "bg-white",
  paper: "bg-[#f3f3f1]",
  ink: "bg-[#0b0b0b]",
  clear: "ma-checker",
};
const PNG_SIZES = [256, 512, 1024, 2048];
const TABS: SnippetTab[] = ["npx", "react", "vue", "svelte", "shadcn", "python", "html"];

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  dark = false,
}: {
  value: T;
  options: Array<[T, string]>;
  onChange: (v: T) => void;
  label: string;
  dark?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className={`inline-flex border ${dark ? "border-white/25" : "border-line-strong"}`}>
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`min-h-9 px-3 text-[13px] transition-colors ${
            value === v ? (dark ? "bg-white text-ink" : "bg-ink text-paper") : dark ? "text-white/70 hover:text-white" : "text-ink-2 hover:text-ink"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** Preview, downloads, colours and code for one logo. Lays out in two columns when its container is wide (dialog), one when narrow (side panel). */
export function LogoDetails({ item, onClose, closeRef }: { item: UnifiedItem; onClose: () => void; closeRef?: Ref<HTMLButtonElement> }) {
  const { copiedKey, copy } = useCopy();
  const [stage, setStage] = useState<Stage>("white");
  const [variant, setVariant] = useState<"color" | "mono">("color");
  const [pngSize, setPngSize] = useState(512);
  const [tab, setTab] = useState<SnippetTab>("npx");
  const [error, setError] = useState<string | null>(null);

  const file = variant === "mono" && item.monoFile ? item.monoFile : item.logoFile;
  const snips = snippets(item);
  const category = item.category ? data.categories.find((c) => c.id === item.category) : null;
  const onDark = stage === "ink";

  const run = async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  };

  const colors = [
    ["Primary", item.primaryColor],
    ...(item.secondaryColor && item.secondaryColor !== item.primaryColor ? [["Secondary", item.secondaryColor]] : []),
  ];

  return (
    <div className="@container">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 font-mono text-xs text-mute">
          <span className="min-w-0 truncate">
            {KIND_LABEL[item.kind]} · {COUNTRY_LABEL[item.country] ?? item.country} · logos/{file}
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 flex h-9 w-9 items-center justify-center text-ink hover:bg-paper"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          {/* Preview */}
          <div className="border-b border-line p-5 @2xl:border-r @2xl:border-b-0">
            <div className={`relative flex aspect-[4/3] items-center justify-center ${STAGE_CLASS[stage]}`}>
              {(["left-3 top-3", "right-3 top-3", "left-3 bottom-3", "right-3 bottom-3"] as const).map((pos) => (
                <span key={pos} className={`ma-reg absolute ${pos} ${onDark ? "text-white/40" : "text-black/30"}`} />
              ))}
              <LogoMark
                item={item}
                file={file}
                className={`${item.kind === "bank" ? "h-auto w-3/5" : "h-1/2 w-1/2"} ${variant === "mono" && onDark ? "invert" : ""}`}
                tint={item.kind === "category" ? (onDark ? "#ffffff" : variant === "mono" ? "#0b0b0b" : item.primaryColor) : undefined}
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Segmented label="Preview background" value={stage} options={STAGES} onChange={setStage} />
              {item.monoFile && (
                <Segmented
                  label="Variant"
                  value={variant}
                  options={[
                    ["color", "Colour"],
                    ["mono", "Mono"],
                  ]}
                  onChange={setVariant}
                />
              )}
            </div>
          </div>

          {/* Details */}
          <div className="p-5 @md:p-6">
            <h2 id="logo-dialog-title" className="text-3xl font-bold @2xl:text-4xl">
              {item.name}
            </h2>
            <p className="mt-2 font-mono text-xs text-mute">id: {item.id}</p>
            {item.description && <p className="mt-3 text-sm text-ink-2">{item.description}</p>}

            <h3 className="mt-6 text-xs font-bold uppercase tracking-[0.08em] text-mute">Download</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              <a
                href={logoSrc(file)}
                download={fileName(file)}
                className="inline-flex min-h-11 items-center gap-2 bg-ink px-4 text-sm font-bold text-paper hover:bg-accent hover:text-white"
              >
                <Download className="h-4 w-4" /> SVG
              </a>
              <div className="inline-flex border border-line-strong">
                <div className="relative inline-flex items-center">
                  <select
                    aria-label="PNG width"
                    value={pngSize}
                    onChange={(e) => setPngSize(Number(e.target.value))}
                    className="min-h-11 cursor-pointer appearance-none bg-transparent pl-3 pr-7 font-mono text-sm"
                  >
                    {PNG_SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s}px
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-ink-2" aria-hidden />
                </div>
                <button
                  type="button"
                  onClick={() => run(() => downloadPng(file, pngSize))}
                  className="inline-flex items-center gap-2 border-l border-line-strong px-4 text-sm font-bold hover:bg-paper"
                >
                  <Download className="h-4 w-4" /> PNG
                </button>
              </div>
              <button
                type="button"
                onClick={() => run(async () => copy(await fetchSvg(file), "svg"))}
                className="inline-flex min-h-11 items-center gap-2 border border-line-strong px-4 text-sm font-bold hover:bg-paper"
              >
                {copiedKey === "svg" ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />}
                {copiedKey === "svg" ? "Copied, paste into Figma" : "Copy SVG"}
              </button>
            </div>
            <p className="mt-2 text-xs text-mute">PNG has a transparent background and keeps the logo's proportions.</p>
            {error && <p className="mt-2 text-sm text-accent">{error}</p>}

            <h3 className="mt-6 text-xs font-bold uppercase tracking-[0.08em] text-mute">Colour</h3>
            <div className="mt-2 grid gap-2">
              {colors.map(([label, hex]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => copy(hex, `hex-${label}`)}
                  className="grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3 border border-line px-2 py-2 text-left hover:border-line-strong"
                >
                  <span className="h-9 w-9 border border-line" style={{ backgroundColor: hex }} />
                  <span className="text-sm">
                    {label}
                    <span className="block text-xs text-mute">{copiedKey === `hex-${label}` ? "Copied" : "Click to copy HEX"}</span>
                  </span>
                  <span className="text-right font-mono text-xs leading-5">
                    {hex}
                    <br />
                    <span className="text-mute">RGB {hexToRgb(hex)}</span>
                  </span>
                </button>
              ))}
            </div>

            {(item.mccs.length > 0 || item.aliases.length > 0 || category) && (
              <dl className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2 text-sm">
                {category && (
                  <>
                    <dt className="text-mute">Category</dt>
                    <dd>{category.name}</dd>
                  </>
                )}
                {item.mccs.length > 0 && (
                  <>
                    <dt className="text-mute">MCC</dt>
                    <dd className="font-mono">{item.mccs.join("  ")}</dd>
                  </>
                )}
                {item.aliases.length > 0 && (
                  <>
                    <dt className="text-mute">On statements</dt>
                    <dd className="font-mono text-xs leading-5">{item.aliases.join(" · ")}</dd>
                  </>
                )}
              </dl>
            )}

            <details className="mt-6 border-t border-line pt-4">
              <summary className="cursor-pointer text-sm font-bold">For developers</summary>
              <div className="ma-code-card mt-3 overflow-hidden rounded-xl border border-line-strong text-ink">
                <div className="ma-code-head flex items-center gap-1 overflow-x-auto border-b border-line p-1.5">
                  {TABS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTab(t)}
                      className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-xs transition-colors ${tab === t ? "bg-accent font-bold text-white" : "text-mute hover:text-ink"}`}
                    >
                      {t}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => copy(snips[tab], "snip")}
                    className="ml-auto shrink-0 rounded-md px-2.5 py-1 font-mono text-xs font-semibold text-ink hover:text-accent"
                  >
                    {copiedKey === "snip" ? "Copied" : "Copy"}
                  </button>
                </div>
                <HighlightedPre code={snips[tab]} lang={tab} />
              </div>
            </details>
          </div>
        </div>
    </div>
  );
}

export function LogoDialog({ item, onClose }: { item: UnifiedItem; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="logo-dialog-title"
    >
      <div
        className="ma-pop max-h-[92svh] w-full max-w-5xl overflow-y-auto rounded-t-2xl border border-line-strong bg-sheet shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <LogoDetails key={item.key} item={item} onClose={onClose} closeRef={closeRef} />
      </div>
    </div>
  );
}
