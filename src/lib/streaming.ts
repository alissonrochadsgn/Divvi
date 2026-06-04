// Catálogo de serviços de streaming conhecidos.
// `key` é o identificador salvo em services.icon (ex: "logo:netflix").
// `color` é a cor de marca usada no fundo do logo.

export interface StreamingDef {
  key: string;
  label: string;
  color: string;     // cor de fundo da marca
  fg?: string;       // cor do desenho (padrão branco)
  aliases?: string[]; // nomes que mapeiam pra esse serviço
}

export const STREAMING_CATALOG: StreamingDef[] = [
  { key: 'netflix',   label: 'Netflix',          color: '#E50914', aliases: ['netflix'] },
  { key: 'disney',    label: 'Disney+',          color: '#0B1C5C', aliases: ['disney', 'disney+', 'disney plus'] },
  { key: 'max',       label: 'Max',              color: '#0033FF', aliases: ['max', 'hbo', 'hbo max', 'hbomax'] },
  { key: 'prime',     label: 'Prime Video',      color: '#0A2540', fg: '#1FB6FF', aliases: ['prime', 'prime video', 'amazon', 'amazon prime', 'primevideo'] },
  { key: 'spotify',   label: 'Spotify',          color: '#1DB954', fg: '#000000', aliases: ['spotify'] },
  { key: 'youtube',   label: 'YouTube Premium',  color: '#FF0000', aliases: ['youtube', 'youtube premium', 'yt'] },
  { key: 'appletv',   label: 'Apple TV+',        color: '#000000', aliases: ['apple tv', 'apple tv+', 'appletv', 'apple'] },
  { key: 'applemusic',label: 'Apple Music',      color: '#FA243C', aliases: ['apple music', 'applemusic'] },
  { key: 'paramount', label: 'Paramount+',       color: '#0064FF', aliases: ['paramount', 'paramount+', 'paramount plus'] },
  { key: 'globoplay', label: 'Globoplay',        color: '#F23030', aliases: ['globoplay', 'globo play', 'globo'] },
  { key: 'crunchyroll',label: 'Crunchyroll',     color: '#F47521', aliases: ['crunchyroll', 'crunchy'] },
  { key: 'deezer',    label: 'Deezer',           color: '#0F1217', fg: '#A238FF', aliases: ['deezer'] },
  { key: 'star',      label: 'Star+',            color: '#122E5E', fg: '#1CE783', aliases: ['star', 'star+', 'star plus'] },
  { key: 'telecine',  label: 'Telecine',         color: '#111827', fg: '#22D3EE', aliases: ['telecine'] },
  { key: 'mubi',      label: 'MUBI',             color: '#0A0A0A', aliases: ['mubi'] },
  { key: 'twitch',    label: 'Twitch',           color: '#9146FF', aliases: ['twitch'] },
  { key: 'generic',   label: 'Outro',            color: '#3F3F46', aliases: [] },
];

const byKey = new Map(STREAMING_CATALOG.map(s => [s.key, s]));

function norm(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
}

// Resolve um service.icon + nome para uma definição de logo.
export function resolveStreaming(icon: string | null, name: string | null): StreamingDef {
  // 1) icon explícito "logo:key"
  if (icon && icon.startsWith('logo:')) {
    const k = icon.slice(5);
    if (byKey.has(k)) return byKey.get(k)!;
  }
  // 2) deriva do nome
  if (name) {
    const n = norm(name);
    for (const def of STREAMING_CATALOG) {
      if (def.key === 'generic') continue;
      if (def.aliases?.some(a => n.includes(norm(a)))) return def;
    }
  }
  return byKey.get('generic')!;
}

// True se o icon ainda é um emoji legado (não "logo:" nem vazio).
export function isLegacyEmoji(icon: string | null): boolean {
  return !!icon && !icon.startsWith('logo:') && !/^[a-z]/.test(icon);
}

export function streamingKeyToIcon(key: string): string {
  return `logo:${key}`;
}

export function getStreamingDef(key: string): StreamingDef | undefined {
  return byKey.get(key);
}
