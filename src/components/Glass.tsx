import { type ReactNode, type CSSProperties } from 'react';

interface GlassProps {
  children: ReactNode;
  className?: string;
  variant?: 'soft' | 'strong' | 'pill';
  hoverable?: boolean;
  style?: CSSProperties;
  onClick?: () => void;
}

export function Glass({ children, className = '', variant = 'soft', hoverable, style, onClick }: GlassProps) {
  const base =
    variant === 'pill' ? 'glass-pill' :
    variant === 'strong' ? 'glass-strong' :
    'glass';
  const cls = `${base} ${hoverable ? 'glass-hoverable' : ''} ${className}`;
  return (
    <div className={cls} style={style} onClick={onClick} role={onClick ? 'button' : undefined}>
      {children}
    </div>
  );
}

export function Sheen({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`sheen ${className}`}>{children}</div>;
}
