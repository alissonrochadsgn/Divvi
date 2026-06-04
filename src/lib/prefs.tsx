import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export interface Accent {
  key: string;
  label: string;
  solid: string;   // cor sólida (rgb)
  soft: string;    // versão translúcida
  glow: string;
}

export const ACCENTS: Accent[] = [
  { key: 'emerald', label: 'Esmeralda', solid: '#6ee7b7', soft: 'rgba(110,231,183,0.22)', glow: 'rgba(110,231,183,0.55)' },
  { key: 'violet',  label: 'Violeta',   solid: '#c4b5fd', soft: 'rgba(196,181,253,0.22)', glow: 'rgba(196,181,253,0.55)' },
  { key: 'sky',     label: 'Céu',       solid: '#7dd3fc', soft: 'rgba(125,211,252,0.22)', glow: 'rgba(125,211,252,0.55)' },
  { key: 'amber',   label: 'Âmbar',     solid: '#fcd34d', soft: 'rgba(252,211,77,0.22)',  glow: 'rgba(252,211,77,0.5)' },
  { key: 'rose',    label: 'Rosa',      solid: '#fda4af', soft: 'rgba(253,164,175,0.22)', glow: 'rgba(253,164,175,0.5)' },
];

export type Theme = 'dark' | 'light';

export interface Prefs {
  accent: string;
  theme: Theme;
  density: 'cozy' | 'compact';
  revealCredentials: boolean;
  reduceMotion: boolean;
  autoPopulate: boolean;
}

const DEFAULTS: Prefs = {
  accent: 'emerald',
  theme: 'dark',
  density: 'cozy',
  revealCredentials: false,
  reduceMotion: false,
  autoPopulate: true,
};

const KEY = 'divvi.prefs';

function load(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return DEFAULTS;
}

interface Ctx {
  prefs: Prefs;
  set: <K extends keyof Prefs>(k: K, v: Prefs[K]) => void;
  reset: () => void;
  accent: Accent;
}

const PrefsCtx = createContext<Ctx>({ prefs: DEFAULTS, set: () => {}, reset: () => {}, accent: ACCENTS[0] });
export const usePrefs = () => useContext(PrefsCtx);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(load);
  const accent = ACCENTS.find(a => a.key === prefs.accent) ?? ACCENTS[0];

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(prefs));
    const root = document.documentElement;
    root.style.setProperty('--accent', accent.solid);
    root.style.setProperty('--accent-soft', accent.soft);
    root.style.setProperty('--accent-glow', accent.glow);
    root.dataset.density = prefs.density;
    root.dataset.motion = prefs.reduceMotion ? 'reduce' : 'full';
    root.dataset.theme = prefs.theme;
    // Mantém a barra do navegador/PWA em sintonia com o tema.
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', prefs.theme === 'light' ? '#f4f4f5' : '#000000');
  }, [prefs, accent]);

  const set: Ctx['set'] = (k, v) => setPrefs(p => ({ ...p, [k]: v }));
  const reset = () => setPrefs(DEFAULTS);

  return <PrefsCtx.Provider value={{ prefs, set, reset, accent }}>{children}</PrefsCtx.Provider>;
}
