// Ícones utilitários no mesmo traço dos ícones do TopBar (stroke 1.8, cantos redondos).
// Substituem os glifos de texto (⚙, ×) que variavam de peso conforme a fonte do sistema.

const ic = {
  width: 15,
  height: 15,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

export const PencilIcon = () => (
  <svg {...ic}><path d="M17 3l4 4L8 20l-5 1 1-5L17 3z" /></svg>
);

export const TrashIcon = () => (
  <svg {...ic}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
);

export const XIcon = () => (
  <svg {...ic}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
