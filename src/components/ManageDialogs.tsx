import { useEffect, useMemo, useState } from 'react';
import { Modal } from './Modal';
import { supabase, fmtBRL } from '../lib/supabase';
import { useToast } from './Toast';
import { useVault } from '../lib/vault';
import { StreamingLogo } from './StreamingLogo';
import { Avatar } from './Avatar';
import { STREAMING_CATALOG, streamingKeyToIcon, resolveStreaming } from '../lib/streaming';
import type { Service, Participant, Share, UUID, AccessGrant } from '../types';

/* ============ Service dialog ============ */
export function ServiceDialog({
  open, onClose, householdId, service, onSaved,
}: {
  open: boolean; onClose: () => void; householdId: UUID;
  service: Service | null; onSaved: () => void;
}) {
  const { push } = useToast();
  const vault = useVault();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('logo:generic');
  const [notes, setNotes] = useState('');
  const [email, setEmail] = useState('');
  const [pwd, setPwd] = useState('');
  const [origPwd, setOrigPwd] = useState('');
  const [lockedSecret, setLockedSecret] = useState(false); // senha cifrada mas cofre bloqueado
  const [revealPwd, setRevealPwd] = useState(false);
  const [cost, setCost] = useState<string>('');
  const [slots, setSlots] = useState<string>('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setName(service?.name ?? '');
    setIcon(service?.icon ?? 'logo:generic');
    setNotes(service?.notes ?? '');
    setEmail(service?.login_email ?? '');
    setCost(service?.monthly_cost != null ? String(service.monthly_cost) : '');
    setSlots(service?.max_slots != null ? String(service.max_slots) : '');
    setRevealPwd(false);

    const raw = service?.login_password ?? '';
    setOrigPwd(raw);
    if (vault.isEncrypted(raw)) {
      if (vault.status === 'unlocked') {
        setLockedSecret(false);
        setPwd('');
        vault.decrypt(raw).then(setPwd).catch(() => { setPwd(''); setLockedSecret(true); });
      } else {
        setPwd('');
        setLockedSecret(true);
      }
    } else {
      setPwd(raw);
      setLockedSecret(false);
    }
  }, [service, open]); // eslint-disable-line

  const pickLogo = (key: string, label: string) => {
    setIcon(streamingKeyToIcon(key));
    if (!name.trim() && key !== 'generic') setName(label);
  };
  const currentKey = resolveStreaming(icon, name).key;

  const save = async () => {
    if (!name.trim()) return push('Dê um nome', 'err');
    const costNum = cost.trim() ? Number(cost.replace(',', '.')) : null;
    if (costNum != null && (!Number.isFinite(costNum) || costNum < 0)) return push('Custo inválido', 'err');
    const slotsNum = slots.trim() ? Number(slots) : null;
    if (slotsNum != null && (!Number.isInteger(slotsNum) || slotsNum < 1)) return push('Slots inválidos', 'err');

    setBusy(true);
    try {
      // Resolve a senha a gravar respeitando o cofre.
      let pwdToStore: string | null;
      if (lockedSecret && pwd === '') {
        pwdToStore = origPwd || null; // mantém o texto cifrado intacto
      } else if (pwd) {
        if (vault.status === 'unlocked') {
          pwdToStore = await vault.encrypt(pwd);
        } else {
          pwdToStore = pwd; // cofre desativado, ou bloqueado e usuário digitou nova senha
          if (vault.status === 'locked') push('Cofre bloqueado: senha salva sem criptografia.', 'err');
        }
      } else {
        pwdToStore = null;
      }

      const payload = {
        name: name.trim(),
        icon,
        notes: notes || null,
        login_email: email || null,
        login_password: pwdToStore,
        monthly_cost: costNum,
        max_slots: slotsNum,
      };
      if (service) {
        const { error } = await supabase.from('services').update(payload).eq('id', service.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('services').insert({ household_id: householdId, ...payload });
        if (error) throw error;
      }
      push(service ? 'Serviço atualizado' : 'Serviço criado');
      onSaved(); onClose();
    } catch (e: any) {
      push(e?.message ?? 'Erro', 'err');
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={service ? 'Editar serviço' : 'Novo serviço'} maxWidth="32rem">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <StreamingLogo icon={icon} name={name} size={52} />
          <input
            className="field flex-1"
            placeholder="Nome (ex: Netflix)"
            value={name}
            onChange={e => setName(e.target.value)}
          />
        </div>

        <div>
          <label className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Logo do serviço</label>
          <div className="mt-1.5 grid grid-cols-6 gap-1.5 sm:grid-cols-8">
            {STREAMING_CATALOG.map(s => {
              const active = currentKey === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => pickLogo(s.key, s.label)}
                  className={`grid place-items-center rounded-xl p-1 transition ${active ? 'ring-2 ring-white/70' : 'ring-1 ring-white/[0.06] hover:ring-white/30'}`}
                  title={s.label}
                  aria-label={s.label}
                >
                  <StreamingLogo icon={streamingKeyToIcon(s.key)} name={s.label} size={32} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Custo mensal total</label>
            <input
              className="field tnum mt-1"
              type="number" inputMode="decimal" step="0.01"
              placeholder="55,90"
              value={cost}
              onChange={e => setCost(e.target.value)}
            />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Vagas (opcional)</label>
            <input
              className="field tnum mt-1"
              type="number" inputMode="numeric" min={1}
              placeholder="ex: 4"
              value={slots}
              onChange={e => setSlots(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[var(--accent-soft)] bg-[var(--accent-soft)] px-3 py-2 text-xs text-ink-100">
          {(() => {
            const c = cost.trim() ? Number(cost.replace(',', '.')) : 0;
            const sNum = slots.trim() ? Number(slots) : 0;
            if (!c) return 'Informe só o valor total — o Divvi divide automaticamente entre quem você atribuir.';
            if (sNum > 0) return `Com ${sNum} vaga(s) ocupadas, cada pessoa paga ${fmtBRL(c / sNum)}. O valor real se ajusta conforme você atribui pessoas.`;
            return `O custo será dividido entre as pessoas atribuídas. Ex.: 4 pessoas → ${fmtBRL(c / 4)} cada.`;
          })()}
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Credenciais (opcional)</span>
            {vault.status === 'unlocked' && <span className="text-[10px] text-[var(--accent)]">🔓 cofre ativo · senha criptografada</span>}
            {vault.status === 'locked' && <span className="text-[10px] text-amber-200">🔒 cofre bloqueado</span>}
          </div>
          <input
            className="field"
            type="email" autoComplete="off"
            placeholder="login (email)"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
          <div className="mt-2 flex gap-2">
            <input
              className="field flex-1"
              type={revealPwd ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder={lockedSecret ? '🔒 senha no cofre — deixe vazio p/ manter' : 'senha'}
              value={pwd}
              onChange={e => setPwd(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setRevealPwd(v => !v)}
              aria-label={revealPwd ? 'Ocultar senha' : 'Mostrar senha'}
            >
              {revealPwd ? '🙈' : '👁'}
            </button>
          </div>
        </div>

        <textarea
          className="field min-h-[60px]"
          placeholder="Observações (opcional)"
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />

        <div className="mt-2 flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary sheen" disabled={busy} onClick={save}>Salvar</button>
        </div>
      </div>
    </Modal>
  );
}

/* ============ Participant dialog ============ */
export function ParticipantDialog({
  open, onClose, householdId, participant, onSaved,
}: {
  open: boolean; onClose: () => void; householdId: UUID;
  participant: Participant | null; onSaved: () => void;
}) {
  const { push } = useToast();
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('');
  const [pix, setPix] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setName(participant?.name ?? '');
    setEmoji(participant?.avatar_emoji ?? '');
    setPix(participant?.pix_key ?? '');
    setPhone(participant?.phone ?? '');
  }, [participant, open]);

  const save = async () => {
    if (!name.trim()) return push('Dê um nome', 'err');
    setBusy(true);

    const base = { name: name.trim(), avatar_emoji: emoji || null, pix_key: pix || null };
    // Inclui phone quando a coluna existir; se ainda não houver migração, refaz sem ela.
    const run = (withPhone: boolean) => {
      const payload = withPhone ? { ...base, phone: phone.trim() || null } : base;
      return participant
        ? supabase.from('participants').update(payload).eq('id', participant.id)
        : supabase.from('participants').insert({ household_id: householdId, ...payload });
    };
    const missingPhoneColumn = (e: any) =>
      typeof e?.message === 'string' && /phone/i.test(e.message) && /column|schema/i.test(e.message);

    try {
      let { error } = await run(true);
      if (error && missingPhoneColumn(error)) {
        ({ error } = await run(false));
        if (!error && phone.trim()) {
          push('Telefone ignorado: rode a migração de banco para habilitá-lo.', 'err');
        }
      }
      if (error) throw error;
      push(participant ? 'Pessoa atualizada' : 'Pessoa adicionada');
      onSaved(); onClose();
    } catch (e: any) {
      push(e?.message ?? 'Erro', 'err');
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={participant ? 'Editar pessoa' : 'Nova pessoa'}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Avatar name={name || '?'} emoji={emoji} size={52} />
          <input
            className="field flex-1"
            placeholder="Nome"
            value={name}
            onChange={e => setName(e.target.value)}
          />
        </div>
        <div>
          <label className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Emoji (opcional)</label>
          <input
            className="field mt-1 w-full"
            placeholder="Deixe vazio para usar as iniciais"
            value={emoji}
            onChange={e => setEmoji(e.target.value.slice(0, 4))}
          />
        </div>
        <div>
          <label className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Chave Pix (opcional)</label>
          <input
            className="field mt-1"
            placeholder="email, telefone, CPF ou aleatória"
            value={pix}
            onChange={e => setPix(e.target.value)}
          />
        </div>
        <div>
          <label className="text-[11px] uppercase tracking-[0.18em] text-ink-400">WhatsApp (opcional)</label>
          <input
            className="field tnum mt-1"
            type="tel" inputMode="tel"
            placeholder="(11) 98888-7777"
            value={phone}
            onChange={e => setPhone(e.target.value)}
          />
          <div className="mt-1 text-[10px] text-ink-400">Usado para abrir a cobrança direto na conversa da pessoa.</div>
        </div>
        <div className="mt-2 flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary sheen" disabled={busy} onClick={save}>Salvar</button>
        </div>
      </div>
    </Modal>
  );
}

/* ============ Share dialog (cota avulsa) ============ */
export function ShareDialog({
  open, onClose, cycleId, serviceId, participants, existing, onSaved,
}: {
  open: boolean; onClose: () => void;
  cycleId: UUID; serviceId: UUID;
  participants: Participant[];
  existing: Share[];
  onSaved: () => void;
}) {
  const { push } = useToast();
  const [participantId, setParticipantId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const takenIds = new Set(existing.map(s => s.participant_id));
  const available = participants.filter(p => !takenIds.has(p.id));

  useEffect(() => {
    if (open) {
      setParticipantId(available[0]?.id ?? '');
      setAmount('');
    }
  }, [open]); // eslint-disable-line

  const save = async () => {
    if (!participantId || !amount) return push('Pessoa e valor obrigatórios', 'err');
    const value = Number(String(amount).replace(',', '.'));
    if (!Number.isFinite(value) || value < 0) return push('Valor inválido', 'err');
    setBusy(true);
    try {
      const { error } = await supabase.from('shares').insert({
        cycle_id: cycleId, service_id: serviceId,
        participant_id: participantId, amount: value,
      });
      if (error) throw error;
      push('Cota adicionada');
      onSaved(); onClose();
    } catch (e: any) {
      push(e?.message ?? 'Erro', 'err');
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Adicionar cota">
      {available.length === 0 ? (
        <div className="text-sm text-ink-300">Todos os participantes já têm cota nesse serviço.</div>
      ) : (
        <div className="flex flex-col gap-3">
          <select
            className="field"
            value={participantId}
            onChange={e => setParticipantId(e.target.value)}
          >
            {available.map(p => (
              <option key={p.id} value={p.id} style={{ background: 'var(--bg-2)', color: 'var(--ink-50)' }}>{p.name}</option>
            ))}
          </select>
          <input
            className="field tnum"
            type="number"
            inputMode="decimal"
            step="0.01"
            placeholder="Valor (R$)"
            value={amount}
            onChange={e => setAmount(e.target.value)}
          />
          <div className="mt-2 flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary sheen" disabled={busy} onClick={save}>Adicionar</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ============ Access dialog — gerenciar quem tem acesso ao serviço ============ */
export function ServiceAccessDialog({
  open, onClose, householdId, service, participants, grants, onSaved,
}: {
  open: boolean; onClose: () => void;
  householdId: UUID; service: Service | null;
  participants: Participant[];
  grants: AccessGrant[];
  onSaved: () => void;
}) {
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  type Row = { participantId: UUID; enabled: boolean; months: string; indefinite: boolean; existingId?: UUID; startsOn: string };
  const today = new Date().toISOString().slice(0, 10);
  const [rows, setRows] = useState<Row[]>([]);

  const byPart = useMemo(() => {
    const m = new Map<UUID, AccessGrant>();
    if (service) for (const g of grants) if (g.service_id === service.id) m.set(g.participant_id, g);
    return m;
  }, [grants, service]);

  useEffect(() => {
    if (!open || !service) return;
    setRows(participants.map(p => {
      const g = byPart.get(p.id);
      return {
        participantId: p.id,
        enabled: !!g,
        months: g?.months != null ? String(g.months) : '',
        indefinite: g ? g.months == null : true,
        existingId: g?.id,
        startsOn: g?.starts_on ?? today,
      };
    }));
  }, [open, service, participants, byPart, today]);

  const toggle = (pid: UUID) => setRows(rs => rs.map(r => r.participantId === pid
    ? { ...r, enabled: !r.enabled, indefinite: !r.enabled ? true : r.indefinite, months: !r.enabled ? '' : r.months }
    : r));
  const setMonths = (pid: UUID, v: string) => setRows(rs => rs.map(r => r.participantId === pid ? { ...r, months: v, indefinite: false } : r));
  const setIndef = (pid: UUID, v: boolean) => setRows(rs => rs.map(r => r.participantId === pid ? { ...r, indefinite: v, months: v ? '' : r.months } : r));
  const enableAll = () => setRows(rs => rs.map(r => ({ ...r, enabled: true, indefinite: true, months: '' })));
  const clearAll = () => setRows(rs => rs.map(r => ({ ...r, enabled: false })));
  const setPresetMonths = (months: number) => setRows(rs => rs.map(r => r.enabled ? { ...r, months: String(months), indefinite: false } : r));

  const save = async () => {
    if (!service) return;
    setBusy(true);
    try {
      const toUpsert = rows
        .filter(r => r.enabled)
        .map(r => {
          const months = r.indefinite ? null : (r.months.trim() ? Number(r.months) : null);
          if (months != null && (!Number.isInteger(months) || months < 1)) {
            throw new Error(`Meses inválidos para uma das pessoas`);
          }
          return {
            id: r.existingId,
            household_id: householdId,
            service_id: service.id,
            participant_id: r.participantId,
            starts_on: r.startsOn,
            months,
          };
        });

      const toDelete = rows.filter(r => !r.enabled && r.existingId).map(r => r.existingId!);

      if (toDelete.length) {
        const { error } = await supabase.from('access_grants').delete().in('id', toDelete);
        if (error) throw error;
      }

      const inserts = toUpsert.filter(r => !r.id).map(({ id, ...rest }) => rest);
      const updates = toUpsert.filter(r => r.id);

      if (inserts.length) {
        const { error } = await supabase.from('access_grants').insert(inserts);
        if (error) throw error;
      }
      for (const u of updates) {
        const { id, ...rest } = u;
        const { error } = await supabase.from('access_grants').update(rest).eq('id', id!);
        if (error) throw error;
      }

      push('Acessos atualizados');
      onSaved(); onClose();
    } catch (e: any) {
      push(e?.message ?? 'Erro', 'err');
    } finally { setBusy(false); }
  };

  if (!service) return null;
  return (
    <Modal open={open} onClose={onClose} title={`Acessos — ${service.name}`} maxWidth="36rem">
      {participants.length === 0 ? (
        <div className="text-sm text-ink-300">Cadastre pessoas antes de gerenciar acessos.</div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="text-xs text-ink-400">
            Marque quem tem acesso. Defina por quantos meses (a partir do início) ou deixe indefinido.
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={enableAll}>Todos</button>
            <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={() => setPresetMonths(1)}>1 mês</button>
            <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={() => setPresetMonths(3)}>3 meses</button>
            <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={() => setPresetMonths(12)}>12 meses</button>
            <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={clearAll}>Limpar</button>
          </div>
          <div className="mt-1 grid gap-1.5">
            {rows.map(r => {
              const p = participants.find(x => x.id === r.participantId);
              if (!p) return null;
              return (
                <div
                  key={p.id}
                  className={`grid gap-3 rounded-lg border px-3 py-2.5 transition sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center ${r.enabled ? 'border-white/15 bg-white/[0.05]' : 'border-white/[0.05] bg-white/[0.01]'}`}
                >
                  <label className="flex min-w-0 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-white"
                      checked={r.enabled}
                      onChange={() => toggle(p.id)}
                    />
                    <Avatar name={p.name} emoji={p.avatar_emoji} size={28} />
                    <span className="truncate text-sm">{p.name}</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <input
                      type="number" min={1}
                      className="field tnum w-20 px-2 py-1.5 text-sm"
                      placeholder="meses"
                      disabled={!r.enabled || r.indefinite}
                      value={r.months}
                      onChange={e => setMonths(p.id, e.target.value)}
                    />
                    <label className="flex items-center gap-1 text-xs text-ink-300 select-none cursor-pointer">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-white"
                        disabled={!r.enabled}
                        checked={r.indefinite}
                        onChange={e => setIndef(p.id, e.target.checked)}
                      />
                      indefinido
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary sheen" disabled={busy} onClick={save}>Salvar acessos</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ============ Person access dialog — gerenciar a quais serviços a pessoa tem acesso ============ */
export function PersonAccessDialog({
  open, onClose, householdId, participant, services, grants, onSaved,
}: {
  open: boolean; onClose: () => void;
  householdId: UUID; participant: Participant | null;
  services: Service[];
  grants: AccessGrant[];
  onSaved: () => void;
}) {
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  type Row = { serviceId: UUID; enabled: boolean; months: string; indefinite: boolean; existingId?: UUID; startsOn: string };
  const today = new Date().toISOString().slice(0, 10);
  const [rows, setRows] = useState<Row[]>([]);

  const bySvc = useMemo(() => {
    const m = new Map<UUID, AccessGrant>();
    if (participant) for (const g of grants) if (g.participant_id === participant.id) m.set(g.service_id, g);
    return m;
  }, [grants, participant]);

  useEffect(() => {
    if (!open || !participant) return;
    setRows(services.map(s => {
      const g = bySvc.get(s.id);
      return {
        serviceId: s.id,
        enabled: !!g,
        months: g?.months != null ? String(g.months) : '',
        indefinite: g ? g.months == null : true,
        existingId: g?.id,
        startsOn: g?.starts_on ?? today,
      };
    }));
  }, [open, participant, services, bySvc, today]);

  const toggle = (sid: UUID) => setRows(rs => rs.map(r => r.serviceId === sid
    ? { ...r, enabled: !r.enabled, indefinite: !r.enabled ? true : r.indefinite, months: !r.enabled ? '' : r.months }
    : r));
  const setMonths = (sid: UUID, v: string) => setRows(rs => rs.map(r => r.serviceId === sid ? { ...r, months: v, indefinite: false } : r));
  const setIndef = (sid: UUID, v: boolean) => setRows(rs => rs.map(r => r.serviceId === sid ? { ...r, indefinite: v, months: v ? '' : r.months } : r));
  const enableAll = () => setRows(rs => rs.map(r => ({ ...r, enabled: true, indefinite: true, months: '' })));
  const clearAll = () => setRows(rs => rs.map(r => ({ ...r, enabled: false })));
  const setPresetMonths = (months: number) => setRows(rs => rs.map(r => r.enabled ? { ...r, months: String(months), indefinite: false } : r));

  const save = async () => {
    if (!participant) return;
    setBusy(true);
    try {
      const toUpsert = rows.filter(r => r.enabled).map(r => {
        const months = r.indefinite ? null : (r.months.trim() ? Number(r.months) : null);
        if (months != null && (!Number.isInteger(months) || months < 1)) {
          throw new Error(`Meses inválidos`);
        }
        return {
          id: r.existingId,
          household_id: householdId,
          service_id: r.serviceId,
          participant_id: participant.id,
          starts_on: r.startsOn,
          months,
        };
      });
      const toDelete = rows.filter(r => !r.enabled && r.existingId).map(r => r.existingId!);

      if (toDelete.length) {
        const { error } = await supabase.from('access_grants').delete().in('id', toDelete);
        if (error) throw error;
      }
      const inserts = toUpsert.filter(r => !r.id).map(({ id, ...rest }) => rest);
      const updates = toUpsert.filter(r => r.id);
      if (inserts.length) {
        const { error } = await supabase.from('access_grants').insert(inserts);
        if (error) throw error;
      }
      for (const u of updates) {
        const { id, ...rest } = u;
        const { error } = await supabase.from('access_grants').update(rest).eq('id', id!);
        if (error) throw error;
      }

      push('Acessos atualizados');
      onSaved(); onClose();
    } catch (e: any) {
      push(e?.message ?? 'Erro', 'err');
    } finally { setBusy(false); }
  };

  if (!participant) return null;
  return (
    <Modal open={open} onClose={onClose} title={`Acessos — ${participant.name}`} maxWidth="36rem">
      {services.length === 0 ? (
        <div className="text-sm text-ink-300">Cadastre serviços antes de atribuir acessos.</div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="text-xs text-ink-400">
            Marque os serviços que esta pessoa acessa. Defina meses ou deixe indefinido.
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={enableAll}>Todos</button>
            <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={() => setPresetMonths(1)}>1 mês</button>
            <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={() => setPresetMonths(3)}>3 meses</button>
            <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={() => setPresetMonths(12)}>12 meses</button>
            <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={clearAll}>Limpar</button>
          </div>
          <div className="mt-1 grid gap-1.5">
            {rows.map(r => {
              const s = services.find(x => x.id === r.serviceId);
              if (!s) return null;
              return (
                <div
                  key={s.id}
                  className={`grid gap-3 rounded-lg border px-3 py-2.5 transition sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center ${r.enabled ? 'border-white/15 bg-white/[0.05]' : 'border-white/[0.05] bg-white/[0.01]'}`}
                >
                  <label className="flex min-w-0 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-white"
                      checked={r.enabled}
                      onChange={() => toggle(s.id)}
                    />
                    <StreamingLogo icon={s.icon} name={s.name} size={28} rounded={8} />
                    <span className="truncate text-sm">{s.name}</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <input
                      type="number" min={1}
                      className="field tnum w-20 px-2 py-1.5 text-sm"
                      placeholder="meses"
                      disabled={!r.enabled || r.indefinite}
                      value={r.months}
                      onChange={e => setMonths(s.id, e.target.value)}
                    />
                    <label className="flex items-center gap-1 text-xs text-ink-300 select-none cursor-pointer">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-white"
                        disabled={!r.enabled}
                        checked={r.indefinite}
                        onChange={e => setIndef(s.id, e.target.checked)}
                      />
                      indefinido
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary sheen" disabled={busy} onClick={save}>Salvar acessos</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
