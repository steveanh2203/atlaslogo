import { Globe, LayoutGrid } from "lucide-react";

interface Props {
  code: string;
  className?: string;
}

/** Crisp, cross-platform SVG country flags (4:3 / 3:2) so Windows/Linux never fall back to raw "US"/"DE" letters. */
export function CountryFlag({ code, className = "h-4 w-6" }: Props) {
  const c = code.toLowerCase();

  if (c === "all") {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center rounded-[3px] border border-line bg-sheet text-ink-2 ${className}`} aria-hidden>
        <LayoutGrid className="h-3 w-3" />
      </span>
    );
  }

  if (c === "global" || c === "gl") {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center rounded-[3px] border border-line bg-sheet text-accent ${className}`} aria-hidden>
        <Globe className="h-3.5 w-3.5" />
      </span>
    );
  }

  const wrap = `inline-block shrink-0 overflow-hidden rounded-[3px] border border-black/15 shadow-[0_0_0_0.5px_rgba(255,255,255,0.08)] ${className}`;

  switch (c) {
    case "de":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="5.34" y="0" fill="#111111" />
          <rect width="24" height="5.34" y="5.33" fill="#DD0000" />
          <rect width="24" height="5.34" y="10.66" fill="#FFCE00" />
        </svg>
      );

    case "fr":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="8" height="16" x="0" fill="#002395" />
          <rect width="8" height="16" x="8" fill="#FFFFFF" />
          <rect width="8" height="16" x="16" fill="#ED2939" />
        </svg>
      );

    case "gb":
    case "uk":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0 L24 16 M24 0 L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
          <path d="M0 0 L24 16 M24 0 L0 16" stroke="#C8102E" strokeWidth="1.4" />
          <path d="M12 0 V16 M0 8 H24" stroke="#FFFFFF" strokeWidth="5" />
          <path d="M12 0 V16 M0 8 H24" stroke="#C8102E" strokeWidth="2.8" />
        </svg>
      );

    case "jp":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#FFFFFF" />
          <circle cx="12" cy="8" r="4.6" fill="#BC002D" />
        </svg>
      );

    case "us":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#FFFFFF" />
          {[0, 2.46, 4.92, 7.38, 9.84, 12.3, 14.76].map((y) => (
            <rect key={y} y={y} width="24" height="1.25" fill="#B22234" />
          ))}
          <rect width="10.5" height="8.6" fill="#3C3B6E" />
          <g fill="#FFFFFF">
            <circle cx="2" cy="2" r="0.55" />
            <circle cx="4.2" cy="2" r="0.55" />
            <circle cx="6.4" cy="2" r="0.55" />
            <circle cx="8.6" cy="2" r="0.55" />
            <circle cx="3.1" cy="4.2" r="0.55" />
            <circle cx="5.3" cy="4.2" r="0.55" />
            <circle cx="7.5" cy="4.2" r="0.55" />
            <circle cx="2" cy="6.4" r="0.55" />
            <circle cx="4.2" cy="6.4" r="0.55" />
            <circle cx="6.4" cy="6.4" r="0.55" />
            <circle cx="8.6" cy="6.4" r="0.55" />
          </g>
        </svg>
      );

    case "kr":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#FFFFFF" />
          <circle cx="12" cy="8" r="3.6" fill="#CD2E3A" />
          <path d="M8.4 8 A3.6 3.6 0 0 0 15.6 8 A1.8 1.8 0 0 0 12 8 A1.8 1.8 0 0 1 8.4 8 Z" fill="#0047A0" />
          <g stroke="#111111" strokeWidth="1" strokeLinecap="round">
            <path d="M4.5 4.5 L6.8 2.8 M4.5 11.5 L6.8 13.2 M19.5 4.5 L17.2 2.8 M19.5 11.5 L17.2 13.2" />
          </g>
        </svg>
      );

    case "sg":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="8" y="0" fill="#EF3340" />
          <rect width="24" height="8" y="8" fill="#FFFFFF" />
          <circle cx="6.2" cy="4" r="2.4" fill="#FFFFFF" />
          <circle cx="7.1" cy="4" r="2.1" fill="#EF3340" />
          <g fill="#FFFFFF">
            <circle cx="8.6" cy="2.6" r="0.45" />
            <circle cx="9.8" cy="3.6" r="0.45" />
            <circle cx="9.3" cy="5.1" r="0.45" />
            <circle cx="7.9" cy="5.1" r="0.45" />
            <circle cx="7.4" cy="3.6" r="0.45" />
          </g>
        </svg>
      );

    case "ca":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="6" height="16" x="0" fill="#FF0000" />
          <rect width="12" height="16" x="6" fill="#FFFFFF" />
          <rect width="6" height="16" x="18" fill="#FF0000" />
          <path d="M12 3.4 L13 6.2 L14.8 5.5 L14 8.2 L15.5 8.8 L12.7 10.6 L12.9 12.6 H11.1 L11.3 10.6 L8.5 8.8 L10 8.2 L9.2 5.5 L11 6.2 Z" fill="#FF0000" />
        </svg>
      );

    case "au":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#00008B" />
          <rect width="11" height="8" fill="#012169" />
          <path d="M0 0 L11 8 M11 0 L0 8" stroke="#FFFFFF" strokeWidth="1.4" />
          <path d="M5.5 0 V8 M0 4 H11" stroke="#FFFFFF" strokeWidth="2.2" />
          <path d="M5.5 0 V8 M0 4 H11" stroke="#C8102E" strokeWidth="1.2" />
          <g fill="#FFFFFF">
            <circle cx="5.5" cy="12" r="1.2" />
            <circle cx="17.5" cy="4" r="0.8" />
            <circle cx="20.5" cy="6.5" r="0.7" />
            <circle cx="15.5" cy="7.5" r="0.7" />
            <circle cx="18" cy="12" r="0.9" />
          </g>
        </svg>
      );

    case "it":
    case "mx":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="8" height="16" fill={c === "it" ? "#009246" : "#006847"} />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#CE2B37" />
          {c === "mx" && <circle cx="12" cy="8" r="2.4" fill="#8C5A2B" />}
        </svg>
      );

    case "nl":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect width="24" height="5.34" fill="#AE1C28" />
          <rect y="10.66" width="24" height="5.34" fill="#21468B" />
        </svg>
      );

    case "es":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#AA151B" />
          <rect y="4" width="24" height="8" fill="#F1BF00" />
        </svg>
      );

    case "ch":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#DA291C" />
          <path d="M10.5 3.5h3v3h3v3h-3v3h-3v-3h-3v-3h3z" fill="#FFFFFF" />
        </svg>
      );

    case "cn":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#EE1C25" />
          <g fill="#FFFF00">
            <path d="M4 1.6l.94 2.9h3.05l-2.47 1.8.94 2.9L4 7.4 1.54 9.2l.94-2.9L0 4.5h3.06z" />
            <circle cx="8.8" cy="1.8" r="0.55" />
            <circle cx="10" cy="3.4" r="0.55" />
            <circle cx="10" cy="5.6" r="0.55" />
            <circle cx="8.8" cy="7.2" r="0.55" />
          </g>
        </svg>
      );

    case "in":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect width="24" height="5.34" fill="#FF9933" />
          <rect y="10.66" width="24" height="5.34" fill="#138808" />
          <circle cx="12" cy="8" r="2" fill="none" stroke="#000080" strokeWidth="0.6" />
        </svg>
      );

    case "br":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#009C3B" />
          <path d="M12 1.8 22 8 12 14.2 2 8z" fill="#FFDF00" />
          <circle cx="12" cy="8" r="3.4" fill="#002776" />
        </svg>
      );

    case "ae":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect width="24" height="5.34" fill="#00732F" />
          <rect y="10.66" width="24" height="5.34" fill="#000000" />
          <rect width="6" height="16" fill="#FF0000" />
        </svg>
      );

    case "sa":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#006C35" />
          <path d="M6 6.2h12M7 7.6h10" stroke="#FFFFFF" strokeWidth="0.9" />
          <path d="M6 11h11.5" stroke="#FFFFFF" strokeWidth="0.8" />
        </svg>
      );

    case "tr":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#E30A17" />
          <circle cx="9" cy="8" r="4" fill="#FFFFFF" />
          <circle cx="10" cy="8" r="3.2" fill="#E30A17" />
          <path d="M11.70 8.00L13.01 7.57L13.01 6.19L13.82 7.31L15.14 6.88L14.33 8.00L15.14 9.12L13.82 8.69L13.01 9.81L13.01 8.43z" fill="#FFFFFF" />
        </svg>
      );

    case "pl":
    case "id":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect y={c === "pl" ? 8 : 0} width="24" height="8" fill={c === "pl" ? "#DC143C" : "#CE1126"} />
        </svg>
      );

    case "se":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#006AA7" />
          <path d="M7.5 0h3v16h-3zM0 6.5h24v3H0z" fill="#FECC00" />
        </svg>
      );

    case "th":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#A51931" />
          <rect y="2.67" width="24" height="10.66" fill="#F4F5F8" />
          <rect y="5.33" width="24" height="5.34" fill="#2D2A4A" />
        </svg>
      );

    case "vn":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#DA251D" />
          <path d="M12.00 3.60L12.99 6.64L16.18 6.64L13.60 8.52L14.59 11.56L12.00 9.68L9.41 11.56L10.40 8.52L7.82 6.64L11.01 6.64z" fill="#FFFF00" />
        </svg>
      );

    case "tw":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#FE0000" />
          <rect width="12" height="8" fill="#000095" />
          <circle cx="6" cy="4" r="2" fill="#FFFFFF" />
        </svg>
      );

    case "hk":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#DE2910" />
          <g fill="#FFFFFF">
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="12" cy="5.6" rx="1.3" ry="2.4" transform={`rotate(${a} 12 8)`} />
            ))}
          </g>
        </svg>
      );

    case "za":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="8" fill="#E03C31" />
          <rect y="8" width="24" height="8" fill="#001489" />
          <path d="M0 0 11 8 0 16" fill="#FFB612" stroke="#FFFFFF" strokeWidth="2.4" />
          <path d="M0 0 11 8 0 16M11 8h13" fill="none" stroke="#007749" strokeWidth="2.6" />
          <path d="M0 2.4 7.6 8 0 13.6z" fill="#000000" />
        </svg>
      );

    case "my":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#FFFFFF" />
          <path d="M0 0h24v1.15H0zM0 2.3h24v1.15H0zM0 4.6h24v1.15H0zM0 6.9h24v1.15H0zM0 9.2h24v1.15H0zM0 11.5h24v1.15H0zM0 13.8h24v1.15H0z" fill="#CC0001" />
          <rect width="12" height="9.2" fill="#010066" />
          <circle cx="5" cy="4.6" r="3" fill="#FFCC00" />
          <circle cx="6" cy="4.6" r="2.5" fill="#010066" />
        </svg>
      );

    case "ph":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="8" fill="#0038A8" />
          <rect y="8" width="24" height="8" fill="#CE1126" />
          <path d="M0 0 13.9 8 0 16z" fill="#FFFFFF" />
          <circle cx="4.6" cy="8" r="1.6" fill="#FCD116" />
        </svg>
      );

    case "ar":
      return (
        <svg viewBox="0 0 24 16" className={wrap} aria-hidden>
          <rect width="24" height="16" fill="#74ACDF" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <circle cx="12" cy="8" r="1.7" fill="#F6B40E" />
        </svg>
      );

    default:
      return (
        <span className={`inline-flex shrink-0 items-center justify-center rounded-[3px] border border-line bg-sheet font-mono text-[10px] text-mute ${className}`}>
          {c.toUpperCase()}
        </span>
      );
  }
}
