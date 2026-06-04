interface Props {
  name: string;
  emoji?: string | null;
  size?: number;
  className?: string;
}

// Gera um par de cores determinístico a partir do nome.
function gradientFor(name: string): [string, string] {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  const h2 = (h + 40) % 360;
  return [`hsl(${h} 62% 52%)`, `hsl(${h2} 64% 38%)`];
}

export function Avatar({ name, emoji, size = 32, className = '' }: Props) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('') || '?';
  // Emoji legado (não vazio e não-letra latina) ainda é mostrado.
  const isEmoji = !!emoji && !/^[a-zA-Z]/.test(emoji) && emoji.length <= 4;
  const [c1, c2] = gradientFor(name || initials);

  return (
    <div
      className={`grid shrink-0 place-items-center font-semibold ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        color: isEmoji ? 'var(--ink-50)' : '#fff',
        fontSize: Math.round(size * 0.4),
        background: isEmoji ? 'rgb(var(--c-fg) / 0.08)' : `linear-gradient(135deg, ${c1}, ${c2})`,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25), 0 1px 4px rgba(0,0,0,0.3)',
      }}
      aria-label={name}
      title={name}
    >
      {isEmoji ? <span style={{ fontSize: Math.round(size * 0.5) }}>{emoji}</span> : initials}
    </div>
  );
}
