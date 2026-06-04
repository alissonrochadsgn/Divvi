import { resolveStreaming, type StreamingDef } from '../lib/streaming';

interface Props {
  icon: string | null;
  name: string | null;
  size?: number;
  rounded?: number;
  className?: string;
}

// Marca de streaming: fundo com a cor de marca + glifo simplificado.
export function StreamingLogo({ icon, name, size = 44, rounded, className = '' }: Props) {
  const def = resolveStreaming(icon, name);
  const r = rounded ?? Math.round(size * 0.28);
  const fg = def.fg ?? '#ffffff';
  return (
    <div
      className={`relative grid shrink-0 place-items-center overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: r,
        background: def.color,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 8px rgba(0,0,0,0.35)',
      }}
      aria-label={def.label}
      title={def.label}
    >
      <Glyph def={def} fg={fg} size={Math.round(size * 0.62)} fallbackName={name} />
    </div>
  );
}

function Glyph({ def, fg, size, fallbackName }: { def: StreamingDef; fg: string; size: number; fallbackName: string | null }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none' as const };
  switch (def.key) {
    case 'netflix':
      return (
        <svg {...p}>
          <path d="M7 3h3.2l4 11.5V3H17.5v18H14.3l-4-11.4V21H7V3z" fill={fg} />
        </svg>
      );
    case 'disney':
      return (
        <svg {...p}>
          <text x="12" y="16.5" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="11" fontStyle="italic" fontWeight="700" fill={fg}>D</text>
          <path d="M16.2 8.2h3M17.7 6.7v3" stroke={fg} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'max':
      return (
        <svg {...p}>
          <text x="12" y="16" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontSize="9.5" fontWeight="800" letterSpacing="-0.5" fill={fg}>max</text>
        </svg>
      );
    case 'prime':
      return (
        <svg {...p}>
          <text x="12" y="13" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontSize="6.2" fontWeight="800" fill="#fff">prime</text>
          <path d="M5.5 16.5c4 2.2 9 2.2 13 0" stroke={fg} strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <path d="M17 14.8l1.8 1.5-1.9 1.4" stroke={fg} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'spotify':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="11" fill={fg === '#000000' ? '#000' : fg} />
          <g stroke="#1DB954" strokeWidth="1.7" strokeLinecap="round" fill="none">
            <path d="M6.5 9.2c3.6-1 7.6-.7 10.8 1" />
            <path d="M7 12.4c3-.8 6.2-.5 8.8.9" />
            <path d="M7.5 15.3c2.4-.6 4.8-.4 6.8.7" />
          </g>
        </svg>
      );
    case 'youtube':
      return (
        <svg {...p}>
          <rect x="2" y="5.5" width="20" height="13" rx="4" fill={fg} />
          <path d="M10 9.2l5 2.8-5 2.8V9.2z" fill={def.color} />
        </svg>
      );
    case 'appletv':
      return (
        <svg {...p}>
          <path d="M9.5 3.5c-.2 1-.7 1.9-1.5 2.3-.1-1 .5-2 1.5-2.3z" fill={fg} />
          <text x="12" y="17" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontSize="8.5" fontWeight="800" fill={fg}>tv</text>
        </svg>
      );
    case 'applemusic':
      return (
        <svg {...p}>
          <path d="M14.5 5.5l-5 1.2v8.1a2.3 2.3 0 1 1-1.4-2.1V8l6.4-1.5v6.2a2.3 2.3 0 1 1-1.4-2.1V5.5z" fill={fg} />
        </svg>
      );
    case 'paramount':
      return (
        <svg {...p}>
          <path d="M12 4l2 5.5L19.5 8 14.8 12l4.7 4-5.5-1.5L12 20l-2-5.5L4.5 16 9.2 12 4.5 8 10 9.5 12 4z" fill={fg} opacity="0.25" />
          <path d="M12 5l1.3 6.5L19 12l-5.7.5L12 19l-1.3-6.5L5 12l5.7-.5L12 5z" fill={fg} />
        </svg>
      );
    case 'globoplay':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" stroke={fg} strokeWidth="2.4" fill="none" />
          <path d="M10.5 8.8l4.5 3.2-4.5 3.2V8.8z" fill={fg} />
        </svg>
      );
    case 'crunchyroll':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9.5" stroke={fg} strokeWidth="2.2" fill="none" />
          <path d="M16.5 12a4.5 4.5 0 1 1-4.5-4.5c.6 0 .6.7 0 .8A3.7 3.7 0 1 0 15.7 12c.1-.6.8-.6.8 0z" fill={fg} />
          <circle cx="14.8" cy="9.4" r="1.1" fill={fg} />
        </svg>
      );
    case 'deezer':
      return (
        <svg {...p}>
          <g fill={fg}>
            <rect x="3" y="14.5" width="3.5" height="3" rx="0.6" />
            <rect x="7.7" y="14.5" width="3.5" height="3" rx="0.6" />
            <rect x="12.4" y="14.5" width="3.5" height="3" rx="0.6" />
            <rect x="17.1" y="14.5" width="3.5" height="3" rx="0.6" />
            <rect x="7.7" y="10.8" width="3.5" height="3" rx="0.6" />
            <rect x="12.4" y="10.8" width="3.5" height="3" rx="0.6" />
            <rect x="17.1" y="10.8" width="3.5" height="3" rx="0.6" />
            <rect x="12.4" y="7.1" width="3.5" height="3" rx="0.6" />
            <rect x="17.1" y="7.1" width="3.5" height="3" rx="0.6" />
            <rect x="17.1" y="3.4" width="3.5" height="3" rx="0.6" />
          </g>
        </svg>
      );
    case 'star':
      return (
        <svg {...p}>
          <path d="M12 3.5l2.4 5.6 6.1.5-4.6 4 1.4 6L12 16.4 6.7 19.6l1.4-6-4.6-4 6.1-.5L12 3.5z" fill={fg} />
        </svg>
      );
    case 'telecine':
      return (
        <svg {...p}>
          <rect x="3.5" y="6" width="17" height="12" rx="2.2" stroke={fg} strokeWidth="1.8" fill="none" />
          <path d="M10.5 9.4l4.2 2.6-4.2 2.6V9.4z" fill={fg} />
        </svg>
      );
    case 'mubi':
      return (
        <svg {...p}>
          <g fill={fg}>
            <rect x="3.5" y="8" width="3" height="8" rx="1" />
            <rect x="8" y="6" width="3" height="12" rx="1" />
            <rect x="12.5" y="8" width="3" height="8" rx="1" />
            <rect x="17" y="10" width="3" height="4" rx="1" />
          </g>
        </svg>
      );
    case 'twitch':
      return (
        <svg {...p}>
          <path d="M5 4h14v9.5L14.5 18H11l-2.5 2.5H6.5V18H5V4z" fill="#fff" />
          <path d="M7 6v8h2v2l2-2h3l3-3V6H7z" fill={def.color} />
          <rect x="12" y="8.5" width="1.6" height="3.5" fill="#fff" />
          <rect x="15" y="8.5" width="1.6" height="3.5" fill="#fff" />
        </svg>
      );
    default: {
      const letter = (fallbackName?.trim()?.[0] ?? '?').toUpperCase();
      return (
        <svg {...p}>
          <text x="12" y="16.5" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontSize="13" fontWeight="800" fill={fg}>{letter}</text>
        </svg>
      );
    }
  }
}
