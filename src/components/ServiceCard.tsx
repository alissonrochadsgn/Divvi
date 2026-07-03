import { useEffect, useMemo, useState } from 'react';
import { Glass } from './Glass';
import { ShareRow } from './ShareRow';
import { TrashIcon } from './Icons';
import { StreamingLogo } from './StreamingLogo';
import { Avatar } from './Avatar';
import { fmtBRL } from '../lib/supabase';
import { divideService } from '../lib/compute';
import { usePrefs } from '../lib/prefs';
import { useVault } from '../lib/vault';
import type { Service, Share, Participant, AccessGrant } from '../types';
import { grantEndDate } from '../types';

interface Props {
  service: Service;
  shares: Share[];
  participants: Participant[];
  grants: AccessGrant[];
  cycleYear: number;
  cycleMonth: number;
  onTogglePaid: (share: Share) => void;
  onAddShare: (serviceId: string) => void;
  onRemoveShare: (share: Share) => void;
  onEditService: (s: Service) => void;
  onDeleteService: (s: Service) => void;
  onManageAccess: (s: Service) => void;
  onCopy: (label: string, text: string) => void;
}

export function ServiceCard({
  service, shares, participants, grants, cycleYear, cycleMonth,
  onTogglePaid, onAddShare, onRemoveShare, onEditService, onDeleteService, onManageAccess, onCopy,
}: Props) {
  const { prefs } = usePrefs();
  const vault = useVault();
  const [open, setOpen] = useState(true);
  const [revealPwd, setRevealPwd] = useState(prefs.revealCredentials);
  const [decPwd, setDecPwd] = useState<string | null>(null);
  const partMap = useMemo(() => new Map(participants.map(p => [p.id, p])), [participants]);

  const pwdEncrypted = vault.isEncrypted(service.login_password);
  const pwdLocked = pwdEncrypted && vault.status !== 'unlocked';

  // Decifra a senha para exibição quando o cofre está desbloqueado.
  useEffect(() => {
    if (!pwdEncrypted || vault.status !== 'unlocked' || !service.login_password) { setDecPwd(null); return; }
    let alive = true;
    vault.decrypt(service.login_password).then(p => { if (alive) setDecPwd(p); }).catch(() => { if (alive) setDecPwd(null); });
    return () => { alive = false; };
  }, [service.login_password, pwdEncrypted, vault.status]); // eslint-disable-line

  // Valor de senha pronto para mostrar/copiar (já decifrado quando aplicável).
  const pwdPlain = pwdEncrypted ? (decPwd ?? '') : (service.login_password ?? '');

  const division = useMemo(
    () => divideService(service, grants, cycleYear, cycleMonth),
    [service, grants, cycleYear, cycleMonth],
  );
  const activeGrants = division.activeGrants;

  const total = shares.reduce((a, s) => a + Number(s.amount), 0);
  const paid = shares.filter(s => s.paid).reduce((a, s) => a + Number(s.amount), 0);
  const pct = total > 0 ? Math.round((paid / total) * 100) : 0;
  const hasCreds = !!(service.login_email || service.login_password);
  const hasActiveAccess = activeGrants.length > 0;

  // Ocupação de vagas (max_slots): livre, lotado ou acima do limite.
  const slots = useMemo(() => {
    const max = service.max_slots != null ? Number(service.max_slots) : null;
    if (max == null || max <= 0) return null;
    const free = max - activeGrants.length;
    if (free < 0) return { label: `${Math.abs(free)} acima do limite`, tone: 'over' as const };
    if (free === 0) return { label: 'lotado', tone: 'full' as const };
    return { label: `${free} ${free === 1 ? 'vaga livre' : 'vagas livres'}`, tone: 'ok' as const };
  }, [service.max_slots, activeGrants.length]);

  // Acesso que termina neste mês ou no próximo conta como "expirando".
  const soonThreshold = cycleYear * 12 + (cycleMonth - 1) + 1;
  const isExpiringSoon = (end: Date | null) =>
    end != null && end.getFullYear() * 12 + end.getMonth() <= soonThreshold;

  return (
    <Glass className="p-4">
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-start">
        <button
          className="flex min-w-0 items-start gap-3 text-left"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
        >
          <StreamingLogo icon={service.icon} name={service.name} size={44} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="truncate text-base font-semibold tracking-tight">{service.name}</div>
              {service.monthly_cost != null && (
                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] tnum text-ink-300">
                  {fmtBRL(Number(service.monthly_cost))}/mês
                </span>
              )}
              {slots && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] tnum ${
                    slots.tone === 'over'
                      ? 'bg-rose-400/15 text-rose-200'
                      : slots.tone === 'full'
                      ? 'bg-amber-300/15 text-amber-100'
                      : 'bg-white/[0.06] text-ink-400'
                  }`}
                  title={`Plano com ${service.max_slots} vagas · ${activeGrants.length} em uso`}
                >
                  {slots.label}
                </span>
              )}
            </div>
            <div className="mt-1 text-xs text-ink-300 tnum">
              {activeGrants.length} {activeGrants.length === 1 ? 'pessoa' : 'pessoas'} com acesso
              {division.people > 0 && service.monthly_cost != null && (
                <span className="text-[var(--accent)]"> · {fmtBRL(division.perPerson)}/pessoa</span>
              )}
            </div>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2 xl:justify-end">
          <button className="btn btn-ghost px-3 py-2 text-xs" onClick={() => onManageAccess(service)}>
            Acessos
          </button>
          <button className="btn btn-ghost px-3 py-2 text-xs" onClick={() => onEditService(service)}>
            Editar
          </button>
          <button className="btn btn-ghost btn-icon text-rose-200" onClick={() => onDeleteService(service)} aria-label="Excluir serviço" title="Excluir">
            <TrashIcon />
          </button>
        </div>
      </div>

      {hasActiveAccess && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {activeGrants.map(g => {
            const p = partMap.get(g.participant_id);
            if (!p) return null;
            const end = grantEndDate(g);
            const label = end
              ? end.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })
              : 'indef.';
            const expiring = isExpiringSoon(end);
            return (
              <span
                key={g.id}
                className={`inline-flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-xs ${
                  expiring
                    ? 'border-amber-300/30 bg-amber-300/[0.08]'
                    : 'border-white/[0.08] bg-white/[0.03]'
                }`}
                title={end ? `${expiring ? 'Expira em breve · ' : ''}Até ${end.toLocaleDateString('pt-BR')}` : 'Acesso indefinido'}
              >
                <Avatar name={p.name} emoji={p.avatar_emoji} size={20} />
                <span>{p.name}</span>
                <span className={expiring ? 'text-amber-200' : 'text-ink-400'}>
                  {expiring && '⚠ '}· {label}
                </span>
              </span>
            );
          })}
        </div>
      )}

      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${pct}%`, background: 'var(--accent)' }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-ink-400 tnum">
        <span>{pct}% pago</span>
        <span>{fmtBRL(paid)} / {fmtBRL(total)}</span>
      </div>

      {open && (
        <div className="mt-4 grid gap-3 xl:grid-cols-[minmax(0,0.85fr)_minmax(18rem,1fr)]">
          <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400">Credenciais</div>
              {!hasCreds && (
                <button className="text-xs text-ink-300 underline-offset-4 hover:underline" onClick={() => onEditService(service)}>
                  adicionar
                </button>
              )}
            </div>
            {hasCreds ? (
              <div className="grid gap-2">
                {service.login_email && (
                  <CredentialRow
                    label="Email"
                    value={service.login_email}
                    onCopy={() => onCopy('email', service.login_email!)}
                  />
                )}
                {service.login_password && (
                  pwdLocked ? (
                    <div className="grid gap-1 rounded-lg bg-white/[0.025] px-3 py-2">
                      <div className="text-[10px] uppercase tracking-[0.16em] text-ink-500">Senha</div>
                      <div className="flex items-center justify-between gap-2 text-sm text-amber-200">
                        <span>🔒 protegida no cofre</span>
                        <span className="text-[11px] text-ink-400">desbloqueie nas Configurações</span>
                      </div>
                    </div>
                  ) : (
                    <CredentialRow
                      label={pwdEncrypted ? 'Senha 🔓' : 'Senha'}
                      value={revealPwd ? pwdPlain : '*'.repeat(Math.min(pwdPlain.length || 8, 12))}
                      mono
                      actionLabel={revealPwd ? 'ocultar' : 'mostrar'}
                      onAction={() => setRevealPwd(v => !v)}
                      onCopy={() => onCopy('senha', pwdPlain)}
                    />
                  )
                )}
              </div>
            ) : (
              <div className="text-sm text-ink-400">Sem email ou senha salvos.</div>
            )}
          </div>

          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400">Cotas do ciclo</div>
              <div className="flex items-center gap-1">
                {shares.some(s => !s.paid) && (
                  <button
                    className="btn btn-ghost px-2.5 py-1.5 text-xs"
                    onClick={() => shares.filter(s => !s.paid).forEach(onTogglePaid)}
                    title="Marcar todas as cotas como pagas"
                  >
                    Marcar todas
                  </button>
                )}
                <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={() => onAddShare(service.id)}>
                  + Cota
                </button>
              </div>
            </div>
            <div className="grid gap-1.5">
              {shares.length === 0 ? (
                <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] py-5 text-center text-sm text-ink-400">
                  Nenhuma cota neste mes.
                  {hasActiveAccess && <span className="mt-1 block text-xs">Use Popular cotas para gerar automaticamente.</span>}
                </div>
              ) : (
                shares.map(s => {
                  const p = partMap.get(s.participant_id);
                  if (!p) return null;
                  return (
                    <ShareRow
                      key={s.id}
                      share={s}
                      participant={p}
                      onTogglePaid={() => onTogglePaid(s)}
                      onRemove={() => onRemoveShare(s)}
                    />
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </Glass>
  );
}

function CredentialRow({
  label,
  value,
  mono,
  actionLabel,
  onAction,
  onCopy,
}: {
  label: string;
  value: string;
  mono?: boolean;
  actionLabel?: string;
  onAction?: () => void;
  onCopy: () => void;
}) {
  return (
    <div className="grid gap-1 rounded-lg bg-white/[0.025] px-3 py-2">
      <div className="text-[10px] uppercase tracking-[0.16em] text-ink-500">{label}</div>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <span className={`truncate text-sm ${mono ? 'font-mono' : ''}`}>{value}</span>
        <div className="flex shrink-0 gap-1">
          {actionLabel && onAction && (
            <button className="btn btn-ghost px-2 py-1 text-xs" onClick={onAction}>{actionLabel}</button>
          )}
          <button className="btn btn-ghost px-2 py-1 text-xs" onClick={onCopy}>copiar</button>
        </div>
      </div>
    </div>
  );
}
