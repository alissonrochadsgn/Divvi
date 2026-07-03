import { useState } from 'react';
import { Brand } from './Brand';
import { Avatar } from './Avatar';
import { CycleSwitcher } from './CycleSwitcher';
import { Glass } from './Glass';
import { navigate } from '../lib/nav';

interface Props {
  year: number;
  month: number;
  onChangeCycle: (year: number, month: number) => void;
  onSignOut: () => void;
  email?: string;
  displayName?: string;
}

export function TopBar({ year, month, onChangeCycle, onSignOut, email, displayName }: Props) {
  const [menu, setMenu] = useState(false);
  const name = displayName || email?.split('@')[0] || 'Você';

  const go = (hash: string) => {
    setMenu(false);
    window.location.hash = hash;
  };

  return (
    <div className="sticky top-0 z-40 px-4 pt-4">
      <Glass variant="pill" className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:px-4">
        <button className="flex min-w-0 flex-1 items-center gap-4" onClick={() => navigate({ name: 'home' })} aria-label="Início">
          <Brand size={26} />
          <div className="hidden h-5 w-px bg-white/[0.08] sm:block" />
          <div className="hidden truncate text-sm text-ink-300 md:block">Painel de assinaturas</div>
        </button>

        <CycleSwitcher year={year} month={month} onChange={onChangeCycle} />

        <div className="relative flex flex-1 justify-end">
          <button
            className="btn btn-ghost gap-2 px-2 py-1.5 sm:px-3"
            onClick={() => setMenu(m => !m)}
            aria-label="Perfil"
          >
            <Avatar name={name} size={28} />
            <span className="hidden max-w-44 truncate text-xs text-ink-300 lg:inline">{name}</span>
          </button>
          {menu && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
              <div
                className="absolute right-0 top-12 z-40 w-60 rounded-2xl border border-white/[0.1] p-2 text-sm shadow-2xl animate-rise"
                style={{ background: 'var(--menu-bg)', backdropFilter: 'blur(12px)' }}
              >
                <div className="px-3 py-2">
                  <div className="truncate text-sm font-medium">{name}</div>
                  <div className="truncate text-xs text-ink-400">{email}</div>
                </div>
                <div className="my-1 h-px bg-white/[0.06]" />
                <MenuItem onClick={() => go('#/')} icon={<HomeIcon />}>Painel</MenuItem>
                <MenuItem onClick={() => go('#/year')} icon={<CalendarIcon />}>Visão anual</MenuItem>
                <MenuItem onClick={() => go('#/people')} icon={<PeopleIcon />}>Pessoas</MenuItem>
                <MenuItem onClick={() => go('#/account')} icon={<UserIcon />}>Meu perfil</MenuItem>
                <MenuItem onClick={() => go('#/settings')} icon={<GearIcon />}>Configurações</MenuItem>
                <div className="my-1 h-px bg-white/[0.06]" />
                <button
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-rose-200 hover:bg-white/[0.06]"
                  onClick={onSignOut}
                >
                  <LogoutIcon /> Sair
                </button>
              </div>
            </>
          )}
        </div>
      </Glass>
    </div>
  );
}

function MenuItem({ children, onClick, icon }: { children: React.ReactNode; onClick: () => void; icon: React.ReactNode }) {
  return (
    <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-white/[0.06]" onClick={onClick}>
      <span className="text-ink-400">{icon}</span>
      {children}
    </button>
  );
}

const ic = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const HomeIcon = () => <svg {...ic}><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></svg>;
const CalendarIcon = () => <svg {...ic}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 9h18M8 3v4M16 3v4" /></svg>;
const PeopleIcon = () => <svg {...ic}><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0" /><path d="M16 5a3 3 0 0 1 0 6M21 20a6 6 0 0 0-5-5.9" /></svg>;
const UserIcon = () => <svg {...ic}><circle cx="12" cy="8" r="3.5" /><path d="M4 20a8 8 0 0 1 16 0" /></svg>;
const GearIcon = () => <svg {...ic}><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.3 1a7 7 0 0 0-1.7-1l-.3-2.5h-4l-.3 2.5a7 7 0 0 0-1.7 1l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 1.7 1l.3 2.5h4l.3-2.5a7 7 0 0 0 1.7-1l2.3 1 2-3.4-2-1.5a7 7 0 0 0 .1-1z" /></svg>;
const LogoutIcon = () => <svg {...ic}><path d="M9 4H5v16h4" /><path d="M16 12H9M14 8l4 4-4 4" /></svg>;
