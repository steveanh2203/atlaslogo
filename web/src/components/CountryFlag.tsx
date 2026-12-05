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

    default:
      return (
        <span className={`inline-flex shrink-0 items-center justify-center rounded-[3px] border border-line bg-sheet font-mono text-[10px] text-mute ${className}`}>
          {c.toUpperCase()}
        </span>
      );
  }
}
