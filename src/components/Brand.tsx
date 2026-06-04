interface BrandProps { size?: number; showText?: boolean }

export function Brand({ size = 28, showText = true }: BrandProps) {
  return (
    <div className="flex items-center gap-2.5">
      <DivviMark size={size} />
      {showText && (
        <span
          className="font-semibold tracking-tight text-ink-50"
          style={{ fontSize: size * 0.85, letterSpacing: '-0.025em' }}
        >
          Divvi
        </span>
      )}
    </div>
  );
}

export function DivviMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-label="Divvi">
      <defs>
        <linearGradient id="dg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#a1a1aa" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="#0a0a0a" />
      <rect x="0.5" y="0.5" width="31" height="31" rx="8.5" fill="none" stroke="url(#dg)" strokeOpacity="0.4" />
      <g fill="#fafafa">
        <circle cx="11" cy="11" r="2.4" />
        <circle cx="11" cy="21" r="2.4" />
        <rect x="9" y="14" width="14" height="2.2" rx="1.1" />
      </g>
    </svg>
  );
}
