import { useId } from "react";

/** The AtlasLogo mark: a white ribbon folded into an "A" on an orange tile. Same drawing as /favicon.svg. */
export function BrandLogo({ className = "h-7 w-7" }: { className?: string }) {
  const clip = useId();
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden>
      <defs>
        <clipPath id={clip}>
          <rect width="64" height="64" rx="13" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="64" height="64" fill="#FF4F00" />
        <path d="M-2 35H16L28 15H42L75 70H61L47.2 47H-2Z" fill="#F4F4F2" />
        <path d="M35 26.7L22.8 47H47.2Z" fill="#111215" />
      </g>
    </svg>
  );
}
