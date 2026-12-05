import { Fragment, type ReactNode } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import { useCopy } from "../lib/catalog";

interface Props {
  code: string;
  lang: string;
  id: string;
  title?: string;
}

const LANG_META: Record<string, { label: string; accent: string }> = {
  bash: { label: "SHELL", accent: "#10b981" },
  sh: { label: "SHELL", accent: "#10b981" },
  npx: { label: "CLI", accent: "#10b981" },
  shadcn: { label: "SHADCN", accent: "#ff4f00" },
  ts: { label: "TYPESCRIPT", accent: "#38bdf8" },
  tsx: { label: "TSX · REACT", accent: "#38bdf8" },
  react: { label: "REACT", accent: "#38bdf8" },
  vue: { label: "VUE 3", accent: "#34d399" },
  svelte: { label: "SVELTE 5", accent: "#ff6b35" },
  python: { label: "PYTHON", accent: "#f59e0b" },
  html: { label: "HTML", accent: "#f472b6" },
  json: { label: "JSON", accent: "#a855f7" },
};

const JS_KEYWORDS = new Set([
  "import",
  "from",
  "export",
  "default",
  "const",
  "let",
  "var",
  "function",
  "return",
  "if",
  "else",
  "async",
  "await",
  "new",
  "type",
  "interface",
  "true",
  "false",
  "null",
]);

const PY_KEYWORDS = new Set([
  "from",
  "import",
  "def",
  "return",
  "if",
  "else",
  "for",
  "in",
  "print",
  "True",
  "False",
  "None",
  "as",
]);

const BASH_CMDS = new Set(["npx", "npm", "pnpm", "yarn", "bunx", "pip", "python", "curl", "docker", "git", "atlaslogo"]);

/** Lightweight zero-dependency tokenizer for clear, high-contrast syntax colours in Dark & Light modes. */
function highlightLine(line: string, lang: string): ReactNode[] {
  const l = lang.toLowerCase();
  const trimmed = line.trimStart();

  // Whole-line comments
  if (
    ((l === "bash" || l === "sh" || l === "python" || l === "npx" || l === "shadcn") && trimmed.startsWith("#")) ||
    ((l === "ts" || l === "tsx" || l === "react" || l === "vue" || l === "svelte") && trimmed.startsWith("//"))
  ) {
    return [
      <span key="c" className="ma-tok-comment italic">
        {line}
      </span>,
    ];
  }

  // Split inline comment at end of line (only outside quotes)
  let mainPart = line;
  let trailingComment = "";
  const commentToken = l === "python" || l === "bash" || l === "sh" ? " #" : " //";
  let inQuote: string | null = null;
  for (let i = 0; i < line.length - 1; i++) {
    const ch = line[i];
    if (inQuote) {
      if (ch === inQuote && line[i - 1] !== "\\") inQuote = null;
    } else if (ch === '"' || ch === "'" || ch === "`") {
      inQuote = ch;
    } else if (line.slice(i, i + commentToken.length) === commentToken) {
      mainPart = line.slice(0, i);
      trailingComment = line.slice(i);
      break;
    }
  }

  const out: ReactNode[] = [];
  const tokenRegex =
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|<\/?[A-Za-z][A-Za-z0-9.-]*|--?[a-zA-Z][a-zA-Z0-9-]*|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = tokenRegex.exec(mainPart)) !== null) {
    if (match.index > lastIndex) {
      out.push(<Fragment key={`p${k++}`}>{mainPart.slice(lastIndex, match.index)}</Fragment>);
    }
    const tok = match[0];
    const nextChar = mainPart[match.index + tok.length];

    if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith("`")) {
      out.push(
        <span key={`s${k++}`} className="ma-tok-str">
          {tok}
        </span>
      );
    } else if (tok.startsWith("<")) {
      out.push(
        <span key={`t${k++}`} className="ma-tok-tag font-semibold">
          {tok}
        </span>
      );
    } else if (tok.startsWith("--") || (tok.startsWith("-") && (l === "bash" || l === "npx" || l === "shadcn"))) {
      out.push(
        <span key={`f${k++}`} className="ma-tok-flag">
          {tok}
        </span>
      );
    } else if (/^\d/.test(tok)) {
      out.push(
        <span key={`n${k++}`} className="ma-tok-num">
          {tok}
        </span>
      );
    } else if (
      (l === "python" && PY_KEYWORDS.has(tok)) ||
      ((l === "ts" || l === "tsx" || l === "react" || l === "vue" || l === "svelte") && JS_KEYWORDS.has(tok)) ||
      ((l === "bash" || l === "sh" || l === "npx" || l === "shadcn") && BASH_CMDS.has(tok))
    ) {
      out.push(
        <span key={`k${k++}`} className="ma-tok-kw font-semibold">
          {tok}
        </span>
      );
    } else if (nextChar === "(") {
      out.push(
        <span key={`fn${k++}`} className="ma-tok-fn">
          {tok}
        </span>
      );
    } else if (/^[A-Z][A-Za-z0-9]+$/.test(tok)) {
      out.push(
        <span key={`tp${k++}`} className="ma-tok-tag">
          {tok}
        </span>
      );
    } else {
      out.push(<Fragment key={`w${k++}`}>{tok}</Fragment>);
    }
    lastIndex = match.index + tok.length;
  }

  if (lastIndex < mainPart.length) {
    out.push(<Fragment key={`e${k++}`}>{mainPart.slice(lastIndex)}</Fragment>);
  }
  if (trailingComment) {
    out.push(
      <span key="tc" className="ma-tok-comment italic">
        {trailingComment}
      </span>
    );
  }
  return out;
}

export function CodeBlock({ code, lang, id, title }: Props) {
  const { copiedKey, copy } = useCopy();
  const meta = LANG_META[lang.toLowerCase()] ?? { label: lang.toUpperCase(), accent: "#ff4f00" };
  const lines = code.replace(/\n$/, "").split("\n");
  const isShell = ["bash", "sh", "npx", "shadcn"].includes(lang.toLowerCase());

  return (
    <div
      className="ma-code-card group relative my-4 overflow-hidden rounded-2xl border border-line-strong"
      style={{ ["--code-accent" as string]: meta.accent }}
    >
      {/* Signature coloured left accent rail */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-[3.5px]"
        style={{ backgroundColor: meta.accent }}
      />

      {/* Crisp Editorial Header */}
      <div className="ma-code-head flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 pl-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider"
            style={{
              backgroundColor: `color-mix(in srgb, ${meta.accent} 16%, transparent)`,
              color: meta.accent,
              border: `1px solid color-mix(in srgb, ${meta.accent} 32%, transparent)`,
            }}
          >
            {isShell && <Terminal className="h-3 w-3" />}
            {meta.label}
          </span>
          {title && <span className="truncate font-mono text-xs text-mute">{title}</span>}
        </div>

        <button
          type="button"
          onClick={() => copy(code, id)}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-all ${
            copiedKey === id
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
              : "border-line-strong bg-sheet/60 text-ink-2 hover:border-ink hover:text-ink"
          }`}
        >
          {copiedKey === id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedKey === id ? "Copied" : "Copy"}
        </button>
      </div>

      {/* Syntax-Highlighted Code Body with Line Gutter */}
      <div className="overflow-x-auto py-3.5 pl-3 pr-4">
        <pre className="font-mono text-[13px] leading-[1.7] text-ink">
          {lines.map((line, idx) => (
            <div key={idx} className="ma-code-row flex rounded px-2">
              <span
                aria-hidden
                className="mr-4 inline-block w-6 shrink-0 select-none text-right text-[11px] tabular-nums text-mute/65"
              >
                {isShell && line.trim() && !line.trimStart().startsWith("#") && !line.trimStart().startsWith("https://")
                  ? "$"
                  : String(idx + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1 whitespace-pre">{line ? highlightLine(line, lang) : " "}</span>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}

export function HighlightedPre({ code, lang }: { code: string; lang: string }) {
  const lines = code.replace(/\n$/, "").split("\n");
  return (
    <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-[1.7] text-ink">
      {lines.map((line, idx) => (
        <div key={idx} className="whitespace-pre">
          {line ? highlightLine(line, lang) : " "}
        </div>
      ))}
    </pre>
  );
}
