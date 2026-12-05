import { useState, type ReactNode } from "react";
import { Bot, Check, Code2, Copy, PenTool } from "lucide-react";
import { itemByKey, useCopy, type UnifiedItem } from "../lib/catalog";
import { useInView } from "../lib/motion";
import { LogoMark } from "./LogoMark";

const DEMO = itemByKey.get("merchant:starbucks") as UnifiedItem;

const INSTALL_TABS = [
  { id: "npx", label: "npx", cmd: "npx atlaslogo add chase visa groceries" },
  { id: "npm", label: "npm", cmd: "npm install atlaslogo" },
  { id: "shadcn", label: "shadcn", cmd: "npx shadcn@latest add https://atlaslogo.com/r/chase.json" },
  { id: "python", label: "Python", cmd: "pip install atlaslogo" },
  { id: "agent", label: "Agent skill", cmd: "npx atlaslogo skill" },
] as const;

const get = (k: string) => itemByKey.get(k) as UnifiedItem;

function Card({ icon, who, title, points, demo, delay }: { icon: ReactNode; who: string; title: string; points: string[]; demo: ReactNode; delay: number }) {
  return (
    <article className="ma-reveal flex min-w-0 flex-col rounded-lg border border-line bg-sheet p-5 sm:p-6" style={{ ["--d" as string]: `${delay}ms` }}>
      <p className="flex items-center gap-2 font-mono text-[11px] text-mute">
        <span className="text-accent">{icon}</span>
        {who}
      </p>
      <h3 className="mt-3 text-2xl font-bold">{title}</h3>
      <ul className="mt-4 flex-1 space-y-1.5 text-sm text-ink-2">
        {points.map((p) => (
          <li key={p} className="grid grid-cols-[14px_minmax(0,1fr)] gap-2">
            <span className="mt-[0.6em] h-px w-2.5 bg-accent" />
            {p}
          </li>
        ))}
      </ul>
      <div className="mt-6">{demo}</div>
    </article>
  );
}

const codeLine = "block overflow-x-auto whitespace-nowrap rounded-md border border-line bg-well px-3 py-2.5 font-mono text-xs";

export function UseCases() {
  const { copiedKey, copy } = useCopy();
  const [ref, inView] = useInView<HTMLDivElement>(0.15);
  const [tab, setTab] = useState<(typeof INSTALL_TABS)[number]["id"]>("npx");
  const install = INSTALL_TABS.find((t) => t.id === tab) ?? INSTALL_TABS[0];

  return (
    <div ref={ref} className={inView ? "in" : ""}>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Card
          delay={0}
          icon={<PenTool className="h-3.5 w-3.5" />}
          who="Designers"
          title="Drop it into the frame."
          points={["SVG, or PNG up to 2048px on a clear background", "Copy SVG, paste into Figma, Sketch or Keynote", "Brand HEX and RGB, mono variants for banks"]}
          demo={
            <div className="flex gap-2">
              {["network:visa", "network:mastercard", "network:amex"].map((k) => (
                <span key={k} className="flex h-11 flex-1 items-center justify-center rounded-md border border-line bg-plate">
                  <LogoMark item={get(k)} className="h-7 w-7" />
                </span>
              ))}
            </div>
          }
        />
        <Card
          delay={100}
          icon={<Code2 className="h-3.5 w-3.5" />}
          who="Developers"
          title="Own the component."
          points={["Writes standalone React, Vue or Svelte files", "npm and pip, zero runtime dependencies"]}
          demo={
            <div className="flex items-center gap-2">
              <span className="flex h-11 w-[72px] shrink-0 items-center justify-center rounded-md border border-line bg-plate">
                <LogoMark item={DEMO} className="h-[62%] w-[62%] object-contain" />
              </span>
              <code className={`${codeLine} min-w-0 flex-1`}>
                <span className="text-accent">$ </span>npx atlaslogo add {DEMO.id}
              </code>
            </div>
          }
        />
        <Card
          delay={200}
          icon={<Bot className="h-3.5 w-3.5" />}
          who="AI agents"
          title="Ids, never guesses."
          points={["SKILL.md ships in the package", "Every CLI query answers with --json"]}
          demo={
            <code className={codeLine}>
              <span className="text-accent">$ </span>atlaslogo match "SQ *BLUE BOTTLE" --json
            </code>
          }
        />
      </div>

      <div id="install" className="ma-reveal mt-3 grid grid-cols-1 overflow-hidden rounded-lg border border-line-strong bg-sheet md:grid-cols-[auto_minmax(0,1fr)_auto]" style={{ ["--d" as string]: "300ms" }}>
        <div className="flex items-center gap-1 overflow-x-auto border-b border-line p-2 md:border-b-0 md:border-r">
          {INSTALL_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-md px-3 py-1.5 font-mono text-xs ${tab === t.id ? "bg-ink text-paper" : "text-mute hover:text-ink"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <code key={tab} className="ma-slot min-w-0 self-center overflow-x-auto whitespace-nowrap px-5 py-4 font-mono text-sm">
          <span className="mr-3 text-accent">$</span>
          {install.cmd}
        </code>
        <button
          type="button"
          onClick={() => copy(install.cmd, "install")}
          className="inline-flex min-h-12 items-center justify-center gap-2 border-t border-line px-5 text-sm font-bold hover:bg-ink hover:text-paper md:border-l md:border-t-0"
        >
          {copiedKey === "install" ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />}
          {copiedKey === "install" ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
