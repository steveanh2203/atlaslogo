export function BrandLogo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={`shrink-0 ${className}`} aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="8" className="fill-ink/[0.06] stroke-line-strong" strokeWidth="1.2" />
      <circle cx="16" cy="16" r="9.6" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.88" />
      <ellipse cx="16" cy="16" rx="4.7" ry="9.6" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.4" />
      <path d="M6.6 16H25.4" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.4" />
      <path
        d="M11.3 20.8L16 9.4L20.7 20.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M13.1 17.3H18.9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="16" cy="9.4" r="2.2" fill="#FF4F00" />
    </svg>
  );
}
