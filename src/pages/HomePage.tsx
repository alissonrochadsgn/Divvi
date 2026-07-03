import { useEffect, useMemo, useRef, useState } from 'react';
import { TopBar } from '../components/TopBar';
import { Glass } from '../components/Glass';
import { Avatar } from '../components/Avatar';
import { Dashboard } from '../components/Dashboard';
import { ServiceCard } from '../components/ServiceCard';
import {
  ServiceDialog,
  ParticipantDialog,
  ShareDialog,
  ServiceAccessDialog,
  PersonAccessDialog,
} from '../components/ManageDialogs';
import { Modal } from '../components/Modal';
import { PencilIcon, TrashIcon } from '../components/Icons';
import { PersonProfile } from './PersonProfile';
import { AccountPage } from './AccountPage';
import { SettingsPage } from './SettingsPage';
import { YearOverview } from './YearOverview';
import { ChargeDialog } from '../components/ChargeDialog';
import { BulkChargeDialog } from '../components/BulkChargeDialog';
import type { ChargeInput } from '../lib/charge';
import { useToast } from '../components/Toast';
import { useConfirm } from '../components/ConfirmDialog';
import { usePrefs } from '../lib/prefs';
import { supabase, fmtBRL, monthNamesPT } from '../lib/supabase';
import { seedFromSpreadsheet } from '../lib/seed';
import { grantActiveAt } from '../types';
import { personBreakdown, totalMonthly } from '../lib/compute';
import { useRoute, navigate } from '../lib/nav';
import type { Service, Participant, Share, Cycle, UUID, AccessGrant } from '../types';
import type { User } from '@supabase/supabase-js';

interface Props {
  user: User;
  householdId: UUID;
  onSignOut: () => void;
}

export function HomePage({ user, householdId, onSignOut }: Props) {
  const { push } = useToast();
  const confirm = useConfirm();
  const { prefs } = usePrefs();
  const route = useRoute();
  const autoPopulatedRef = useRef<Set<string>>(new Set());
  const cycleReqRef = useRef(0); // invalida respostas antigas ao trocar de mês rápido
  const email = user.email ?? '';
  const displayName = (user.user_metadata?.full_name as string) || email.split('@')[0] || 'Você';
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const [services, setServices] = useState<Service[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [cycle, setCycle] = useState<Cycle | null>(null);
  const [shares, setShares] = useState<Share[]>([]);
  const [accessGrants, setAccessGrants] = useState<AccessGrant[]>([]);
  const [loading, setLoading] = useState(true);
  const [populating, setPopulating] = useState(false);

  const [serviceDialog, setServiceDialog] = useState<{ open: boolean; svc: Service | null }>({ open: false, svc: null });
  const [partDialog, setPartDialog] = useState<{ open: boolean; p: Participant | null }>({ open: false, p: null });
  const [shareDialog, setShareDialog] = useState<{ open: boolean; serviceId: UUID | null }>({ open: false, serviceId: null });
  const [serviceAccessDialog, setServiceAccessDialog] = useState<{ open: boolean; svc: Service | null }>({ open: false, svc: null });
  const [personAccessDialog, setPersonAccessDialog] = useState<{ open: boolean; p: Participant | null }>({ open: false, p: null });
  const [peopleSheet, setPeopleSheet] = useState(false);
  const [chargeFor, setChargeFor] = useState<Participant | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [serviceQuery, setServiceQuery] = useState('');

  const loadBase = async () => {
    const [s, p, g] = await Promise.all([
      supabase.from('services').select('*').eq('household_id', householdId).eq('archived', false).order('sort_order'),
      supabase.from('participants').select('*').eq('household_id', householdId).eq('archived', false).order('sort_order'),
      supabase.from('access_grants').select('*').eq('household_id', householdId).order('created_at'),
    ]);

    if (s.error) push(s.error.message, 'err');
    else setServices(s.data ?? []);

    if (p.error) push(p.error.message, 'err');
    else setParticipants(p.data ?? []);

    if (g.error) {
      setAccessGrants([]);
      push('A tabela de acessos ainda nao esta disponivel no Supabase.', 'err');
    } else {
      setAccessGrants(g.data ?? []);
    }
  };

  const loadCycle = async () => {
    const req = ++cycleReqRef.current;
    setLoading(true);
    try {
      let { data: c } = await supabase
        .from('cycles')
        .select('*')
        .eq('household_id', householdId)
        .eq('year', year).eq('month', month)
        .maybeSingle();
      if (!c) {
        // upsert evita duplicar o ciclo quando duas abas abrem o mesmo mês.
        const ins = await supabase
          .from('cycles')
          .upsert({ household_id: householdId, year, month }, { onConflict: 'household_id,year,month' })
          .select('*')
          .single();
        if (ins.error) throw ins.error;
        c = ins.data;
      }
      if (req !== cycleReqRef.current) return; // já trocou de mês — descarta
      setCycle(c);
      const sh = await supabase.from('shares').select('*').eq('cycle_id', c.id);
      if (sh.error) throw sh.error;
      if (req !== cycleReqRef.current) return;
      setShares(sh.data ?? []);
    } catch (e: any) {
      if (req === cycleReqRef.current) push(e?.message ?? 'Erro ao carregar ciclo', 'err');
    } finally {
      if (req === cycleReqRef.current) setLoading(false);
    }
  };

  useEffect(() => { loadBase(); }, [householdId]); // eslint-disable-line
  useEffect(() => { loadCycle(); }, [householdId, year, month]); // eslint-disable-line

  const togglePaid = async (s: Share) => {
    const paid = !s.paid;
    const paid_at = paid ? new Date().toISOString() : null;
    setShares(prev => prev.map(x => x.id === s.id ? { ...x, paid, paid_at } : x));
    const { error } = await supabase.from('shares').update({ paid, paid_at }).eq('id', s.id);
    if (error) {
      push(error.message, 'err');
      loadCycle();
    }
  };

  const removeShare = async (s: Share) => {
    const ok = await confirm({
      title: 'Remover cota',
      message: 'A cota sai deste mês, mas a pessoa e o serviço continuam cadastrados.',
      confirmLabel: 'Remover cota',
      danger: true,
    });
    if (!ok) return;
    setShares(prev => prev.filter(x => x.id !== s.id));
    const { error } = await supabase.from('shares').delete().eq('id', s.id);
    if (error) {
      push(error.message, 'err');
      loadCycle();
    }
  };

  const deleteService = async (svc: Service) => {
    const ok = await confirm({
      title: `Excluir ${svc.name}`,
      message: 'Todas as cotas deste serviço — incluindo o histórico de meses anteriores — serão removidas junto. Esta ação não pode ser desfeita.',
      confirmLabel: 'Excluir serviço',
      danger: true,
    });
    if (!ok) return;
    const { error } = await supabase.from('services').delete().eq('id', svc.id);
    if (error) return push(error.message, 'err');
    push('Serviço excluído');
    loadBase();
    loadCycle();
  };

  const deleteParticipant = async (p: Participant) => {
    const ok = await confirm({
      title: `Excluir ${p.name}`,
      message: 'Os acessos e todas as cotas desta pessoa — incluindo o histórico — serão removidos. Esta ação não pode ser desfeita.',
      confirmLabel: 'Excluir pessoa',
      danger: true,
    });
    if (!ok) return;
    const { error } = await supabase.from('participants').delete().eq('id', p.id);
    if (error) return push(error.message, 'err');
    push('Pessoa removida');
    if (route.name === 'person') navigate({ name: 'people' });
    loadBase();
    loadCycle();
  };

  const importSeed = async () => {
    const ok = await confirm({
      title: 'Importar planilha Devedores',
      message: 'Isto recria os dados da planilha (Disney+, HBO Max, Prime Video, 7 pessoas) com as cotas de janeiro a abril já pagas. Todos os dados atuais deste espaço serão substituídos.',
      confirmLabel: 'Substituir e importar',
      danger: true,
    });
    if (!ok) return;
    try {
      const importYear = now.getFullYear();
      const r = await seedFromSpreadsheet(householdId, importYear);
      // Vai para Abril do ano importado para já ver as cotas pagas.
      setYear(importYear);
      setMonth(4);
      navigate({ name: 'home' });
      await loadBase();
      push(`Importado: ${r.people} pessoas, ${r.services} serviços, ${r.shares} cotas (Jan–Abr).`);
    } catch (e: any) {
      push(e?.message ?? 'Erro na importação', 'err');
    }
  };

  const exportData = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      household_id: householdId,
      services,
      participants,
      access_grants: accessGrants,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `divvi-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    push('Exportação gerada');
  };

  const populateFromGrants = async () => {
    if (!cycle) return;
    setPopulating(true);
    try {
      const { data, error } = await supabase.rpc('populate_cycle_from_grants', { p_cycle_id: cycle.id });
      if (error) throw error;
      const count = Number(data ?? 0);
      push(count > 0 ? `${count} cotas geradas` : 'Cotas ja estavam em dia');
      await loadCycle();
    } catch (e: any) {
      push(e?.message ?? 'Erro ao popular cotas', 'err');
    } finally {
      setPopulating(false);
    }
  };

  const duplicatePrevMonth = async () => {
    if (!cycle) return;
    let pm = month - 1, py = year;
    if (pm < 1) { pm = 12; py--; }
    const { data: prev } = await supabase
      .from('cycles').select('id').eq('household_id', householdId).eq('year', py).eq('month', pm).maybeSingle();
    if (!prev) return push('O mês anterior não tem cotas para copiar', 'err');
    const { data: prevShares, error } = await supabase
      .from('shares').select('service_id, participant_id, amount').eq('cycle_id', prev.id);
    if (error) return push(error.message, 'err');
    if (!prevShares?.length) return push('O mês anterior está sem cotas', 'err');
    const existing = new Set(shares.map(s => `${s.service_id}|${s.participant_id}`));
    const rows = prevShares
      .filter(s => !existing.has(`${s.service_id}|${s.participant_id}`))
      .map(s => ({ cycle_id: cycle.id, service_id: s.service_id, participant_id: s.participant_id, amount: s.amount, paid: false }));
    if (!rows.length) return push('As cotas já estão em dia');
    const { error: e2 } = await supabase.from('shares').insert(rows);
    if (e2) return push(e2.message, 'err');
    push(`${rows.length} cotas copiadas de ${monthNamesPT[pm - 1]}`);
    loadCycle();
  };

  const markMonthPaid = async () => {
    const unpaid = shares.filter(s => !s.paid);
    if (!unpaid.length) return push('Todas as cotas já estão pagas');
    const ok = await confirm({
      title: 'Marcar mês como pago',
      message: `As ${unpaid.length} cotas em aberto de ${monthNamesPT[month - 1]} serão marcadas como pagas hoje.`,
      confirmLabel: 'Marcar como pagas',
    });
    if (!ok) return;
    const paid_at = new Date().toISOString();
    setShares(prev => prev.map(s => s.paid ? s : { ...s, paid: true, paid_at }));
    const { error } = await supabase.from('shares').update({ paid: true, paid_at }).in('id', unpaid.map(s => s.id));
    if (error) { push(error.message, 'err'); loadCycle(); return; }
    push('Mês quitado');
  };

  const copyMonthSummary = () => {
    const byP = new Map<UUID, { paid: number; pending: number; count: number }>();
    for (const s of shares) {
      const cur = byP.get(s.participant_id) ?? { paid: 0, pending: 0, count: 0 };
      const amt = Number(s.amount);
      cur.count += 1;
      if (s.paid) cur.paid += amt; else cur.pending += amt;
      byP.set(s.participant_id, cur);
    }
    const rows = participants
      .map(p => ({ p, ...(byP.get(p.id) ?? { paid: 0, pending: 0, count: 0 }) }))
      .filter(r => r.count > 0)
      .sort((a, b) => b.pending - a.pending);
    if (!rows.length) return push('Sem cotas neste mês', 'err');
    const totalPending = rows.reduce((a, r) => a + r.pending, 0);
    const lines = rows.map(r => `${r.pending > 0 ? '🔴' : '🟢'} ${r.p.name}: ${r.pending > 0 ? fmtBRL(r.pending) : 'quitado'}`);
    const text = `📊 Resumo ${monthNamesPT[month - 1]} ${year}\n\n${lines.join('\n')}\n\nTotal a receber: ${fmtBRL(totalPending)}`;
    copyToClipboard('Resumo do mês', text);
  };

  const copyToClipboard = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      push(`${label} copiado`);
    } catch {
      push('Nao foi possivel copiar', 'err');
    }
  };

  // Devedores do mês: pessoas com cotas em aberto, com os nomes dos serviços.
  const debtors = useMemo(() => {
    const svcName = new Map(services.map(s => [s.id, s.name]));
    const byP = new Map<UUID, { name: string; amount: number }[]>();
    for (const s of shares) {
      if (s.paid) continue;
      const arr = byP.get(s.participant_id) ?? [];
      arr.push({ name: svcName.get(s.service_id) ?? 'Serviço', amount: Number(s.amount) });
      byP.set(s.participant_id, arr);
    }
    return participants
      .filter(p => byP.has(p.id))
      .map(p => { const lines = byP.get(p.id)!; return { participant: p, lines, total: lines.reduce((a, l) => a + l.amount, 0) }; })
      .filter(d => d.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [shares, services, participants]);

  const sharesByService = useMemo(() => {
    const m = new Map<UUID, Share[]>();
    for (const s of shares) {
      const arr = m.get(s.service_id) ?? [];
      arr.push(s);
      m.set(s.service_id, arr);
    }
    return m;
  }, [shares]);

  const activeGrants = useMemo(
    () => accessGrants.filter(g => grantActiveAt(g, year, month)),
    [accessGrants, year, month],
  );

  // Geração automática: ao abrir o mês corrente sem cotas (mas com acessos ativos),
  // gera as cotas a partir dos acessos — uma vez por ciclo. Desligável nas Configurações.
  useEffect(() => {
    if (!prefs.autoPopulate || loading || populating || !cycle) return;
    const real = new Date();
    if (year !== real.getFullYear() || month !== real.getMonth() + 1) return;
    if (shares.length > 0 || activeGrants.length === 0) return;
    if (autoPopulatedRef.current.has(cycle.id)) return;
    autoPopulatedRef.current.add(cycle.id);
    populateFromGrants();
  }, [prefs.autoPopulate, loading, populating, cycle, shares.length, activeGrants.length, year, month]); // eslint-disable-line

  const accessCountByParticipant = useMemo(() => {
    const m = new Map<UUID, number>();
    for (const g of activeGrants) m.set(g.participant_id, (m.get(g.participant_id) ?? 0) + 1);
    return m;
  }, [activeGrants]);

  const monthlyByParticipant = useMemo(() => {
    const m = new Map<UUID, number>();
    for (const p of participants) {
      m.set(p.id, personBreakdown(p, services, accessGrants, year, month, shares).total);
    }
    return m;
  }, [participants, services, accessGrants, year, month, shares]);

  const stats = useMemo(() => ({
    services: services.length,
    people: participants.length,
    monthlyTotal: totalMonthly(services),
  }), [services, participants]);

  const filteredServices = useMemo(() => {
    const q = serviceQuery.trim().toLowerCase();
    if (!q) return services;
    return services.filter(s => s.name.toLowerCase().includes(q));
  }, [services, serviceQuery]);

  const isEmpty = !loading && services.length === 0 && participants.length === 0;

  const openPerson = (id: UUID) => navigate({ name: 'person', id });

  const chargeInputFor = (p: Participant): ChargeInput => {
    const bd = personBreakdown(p, services, accessGrants, year, month, shares);
    return {
      personName: p.name,
      monthLabel: `${['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'][month - 1]} ${year}`,
      lines: bd.lines.map(l => ({ name: l.service.name, amount: l.amount })),
      total: bd.total,
      ownerName: displayName,
      ownerPix: (user.user_metadata?.pix_key as string) ?? null,
      phone: p.phone,
    };
  };

  const peopleList = (compact = false) => (
    <div className="flex flex-col gap-2">
      {participants.length === 0 ? (
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-4 text-center text-sm text-ink-400">
          Nenhuma pessoa cadastrada.
        </div>
      ) : participants.map(p => (
        <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 transition hover:bg-white/[0.04]">
          <button className="flex min-w-0 items-center gap-3 text-left" onClick={() => openPerson(p.id)}>
            <Avatar name={p.name} emoji={p.avatar_emoji} size={32} />
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{p.name}</div>
              <div className="text-[11px] text-ink-400 tnum">
                {accessCountByParticipant.get(p.id) ?? 0} acessos · {fmtBRL(monthlyByParticipant.get(p.id) ?? 0)}/mês
              </div>
            </div>
          </button>
          <div className="flex shrink-0 items-center gap-1">
            <button className="btn btn-ghost px-2 py-1 text-xs" disabled={(monthlyByParticipant.get(p.id) ?? 0) <= 0} onClick={() => setChargeFor(p)} title="Gerar cobrança">
              Cobrar
            </button>
            {!compact && (
              <button className="btn btn-ghost px-2 py-1 text-xs" onClick={() => setPersonAccessDialog({ open: true, p })}>
                Acessos
              </button>
            )}
            <button className="btn btn-ghost btn-icon" onClick={() => setPartDialog({ open: true, p })} aria-label="Editar pessoa" title="Editar"><PencilIcon /></button>
            <button className="btn btn-ghost btn-icon text-rose-200" onClick={() => deleteParticipant(p)} aria-label="Excluir pessoa" title="Excluir"><TrashIcon /></button>
          </div>
        </div>
      ))}
      <button className="btn btn-primary sheen mt-2 w-full" onClick={() => { setPeopleSheet(false); setPartDialog({ open: true, p: null }); }}>
        + Nova pessoa
      </button>
    </div>
  );

  // ---- Sub-views (perfil, conta, configurações, pessoas) ----
  const selectedPerson = route.name === 'person' ? participants.find(p => p.id === route.id) ?? null : null;

  let body: React.ReactNode;
  if (route.name === 'account') {
    body = <AccountPage user={user} stats={stats} onBack={() => navigate({ name: 'home' })} onSignOut={onSignOut} />;
  } else if (route.name === 'year') {
    body = (
      <YearOverview
        householdId={householdId}
        year={year}
        projectedMonthly={stats.monthlyTotal}
        onChangeYear={(y) => setYear(y)}
        onOpenMonth={(y, m) => { setYear(y); setMonth(m); navigate({ name: 'home' }); }}
      />
    );
  } else if (route.name === 'settings') {
    body = <SettingsPage onBack={() => navigate({ name: 'home' })} onImportSeed={importSeed} onExport={exportData} />;
  } else if (route.name === 'person' && selectedPerson) {
    body = (
      <PersonProfile
        participant={selectedPerson}
        services={services}
        grants={accessGrants}
        shares={shares}
        year={year}
        month={month}
        ownerName={displayName}
        ownerPix={(user.user_metadata?.pix_key as string) ?? null}
        onBack={() => navigate({ name: 'people' })}
        onEdit={(p) => setPartDialog({ open: true, p })}
        onManageAccess={(p) => setPersonAccessDialog({ open: true, p })}
        onCopy={copyToClipboard}
      />
    );
  } else if (route.name === 'people' || (route.name === 'person' && !selectedPerson)) {
    body = (
      <div className="animate-rise">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Pessoas</h1>
            <p className="mt-1 text-sm text-ink-300">{participants.length} cadastradas · toque para ver o perfil</p>
          </div>
          <button className="btn btn-primary sheen" onClick={() => setPartDialog({ open: true, p: null })}>+ Pessoa</button>
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {participants.length === 0 ? (
            <Glass className="p-6 text-center text-sm text-ink-300 sm:col-span-2">Nenhuma pessoa cadastrada ainda.</Glass>
          ) : participants.map(p => (
            <Glass key={p.id} hoverable className="flex items-center justify-between gap-3 p-3">
              <button className="flex min-w-0 items-center gap-3 text-left" onClick={() => openPerson(p.id)}>
                <Avatar name={p.name} emoji={p.avatar_emoji} size={44} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{p.name}</div>
                  <div className="text-[11px] text-ink-400 tnum">
                    {accessCountByParticipant.get(p.id) ?? 0} streamings · {fmtBRL(monthlyByParticipant.get(p.id) ?? 0)}/mês
                  </div>
                </div>
              </button>
              <div className="flex shrink-0 items-center gap-1">
                <button className="btn btn-ghost px-2 py-1 text-xs" disabled={(monthlyByParticipant.get(p.id) ?? 0) <= 0} onClick={() => setChargeFor(p)}>Cobrar</button>
                <button className="btn btn-ghost px-2 py-1 text-xs" onClick={() => setPersonAccessDialog({ open: true, p })}>Acessos</button>
                <button className="btn btn-ghost btn-icon" onClick={() => setPartDialog({ open: true, p })} aria-label="Editar pessoa" title="Editar"><PencilIcon /></button>
              </div>
            </Glass>
          ))}
        </div>
      </div>
    );
  } else {
    // home
    body = isEmpty ? (
      <Glass variant="strong" className="p-8 text-center animate-rise">
        <div className="text-2xl font-semibold tracking-tight">Bora começar?</div>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-300">
          Adicione um serviço, cadastre as pessoas que rateiam, distribua as cotas ou importe os dados da sua planilha como ponto de partida.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button className="btn btn-primary sheen" onClick={() => setServiceDialog({ open: true, svc: null })}>+ Novo serviço</button>
          <button className="btn btn-ghost" onClick={() => setPartDialog({ open: true, p: null })}>+ Nova pessoa</button>
          <button className="btn btn-ghost" onClick={importSeed}>Importar planilha</button>
        </div>
      </Glass>
    ) : (
      <div className="grid gap-6 animate-rise">
        <Dashboard
          shares={shares}
          participants={participants}
          monthlyTotal={stats.monthlyTotal}
          onOpenPerson={openPerson}
          onCharge={(p) => setChargeFor(p)}
        />

        {/* Ações do mês */}
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-ghost text-xs" disabled={populating || !cycle} onClick={populateFromGrants} title="Gera as cotas do mês a partir dos acessos ativos">
            {populating ? 'Gerando…' : '✨ Popular cotas'}
          </button>
          <button className="btn btn-ghost text-xs" disabled={!cycle} onClick={duplicatePrevMonth} title="Copia as cotas do mês anterior">
            ⧉ Duplicar mês anterior
          </button>
          <button className="btn btn-ghost text-xs" disabled={debtors.length === 0} onClick={() => setBulkOpen(true)} title="Cobrar todos com cota em aberto">
            📣 Cobrar todos{debtors.length > 0 ? ` (${debtors.length})` : ''}
          </button>
          <button className="btn btn-ghost text-xs" disabled={shares.length === 0} onClick={markMonthPaid} title="Marca todas as cotas como pagas">
            ✓ Marcar mês pago
          </button>
          <button className="btn btn-ghost text-xs" disabled={shares.length === 0} onClick={copyMonthSummary} title="Copia um resumo em texto">
            ⎘ Copiar resumo
          </button>
          <button className="btn btn-ghost text-xs" onClick={() => navigate({ name: 'year' })} title="Ver os 12 meses do ano">
            ▦ Visão anual
          </button>
        </div>

        <section className="min-w-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-ink-300">Serviços</h2>
              <div className="mt-1 text-xs text-ink-400">
                {services.length} streamings · {activeGrants.length} acessos ativos · {fmtBRL(stats.monthlyTotal)}/mês
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {services.length > 4 && (
                <input
                  className="field w-full max-w-[12rem] py-2 text-sm"
                  placeholder="Buscar serviço…"
                  value={serviceQuery}
                  onChange={e => setServiceQuery(e.target.value)}
                />
              )}
              <button className="btn btn-ghost lg:hidden" onClick={() => setPeopleSheet(true)}>Pessoas ({participants.length})</button>
              <button className="btn btn-primary sheen" onClick={() => setServiceDialog({ open: true, svc: null })}>+ Serviço</button>
            </div>
          </div>

          {loading ? (
            <div className="mt-4 grid gap-3">
              {[1, 2, 3].map(i => <div key={i} className="skeleton h-36" />)}
            </div>
          ) : filteredServices.length === 0 ? (
            <Glass className="mt-4 p-6 text-center text-sm text-ink-300">
              {services.length === 0 ? 'Nenhum serviço cadastrado ainda. Comece criando um.' : 'Nenhum serviço corresponde à busca.'}
            </Glass>
          ) : (
            <div className="mt-4 grid gap-3">
              {filteredServices.map(svc => (
                <ServiceCard
                  key={svc.id}
                  service={svc}
                  shares={sharesByService.get(svc.id) ?? []}
                  participants={participants}
                  grants={accessGrants}
                  cycleYear={year}
                  cycleMonth={month}
                  onTogglePaid={togglePaid}
                  onRemoveShare={removeShare}
                  onAddShare={(sid) => setShareDialog({ open: true, serviceId: sid })}
                  onEditService={(s) => setServiceDialog({ open: true, svc: s })}
                  onDeleteService={deleteService}
                  onManageAccess={(s) => setServiceAccessDialog({ open: true, svc: s })}
                  onCopy={copyToClipboard}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  const isHome = route.name === 'home';

  return (
    <>
      <div className="ambient-bg" />
      <div className="ambient-grain" />
      <TopBar
        year={year}
        month={month}
        onChangeCycle={(y, m) => { setYear(y); setMonth(m); }}
        onSignOut={onSignOut}
        email={email}
        displayName={displayName}
      />

      <main className={`mx-auto w-full px-4 pb-28 pt-5 ${isHome ? 'max-w-4xl' : 'max-w-3xl'}`}>
        {body}
      </main>

      {isHome && !isEmpty && (
        <button
          className="btn btn-primary sheen fixed bottom-6 right-6 z-30 h-14 w-14 rounded-full text-2xl shadow-2xl lg:hidden"
          onClick={() => setServiceDialog({ open: true, svc: null })}
          aria-label="Adicionar servico"
        >
          +
        </button>
      )}

      <ServiceDialog
        open={serviceDialog.open}
        onClose={() => setServiceDialog({ open: false, svc: null })}
        householdId={householdId}
        service={serviceDialog.svc}
        onSaved={loadBase}
      />
      <ParticipantDialog
        open={partDialog.open}
        onClose={() => setPartDialog({ open: false, p: null })}
        householdId={householdId}
        participant={partDialog.p}
        onSaved={loadBase}
      />
      <ServiceAccessDialog
        open={serviceAccessDialog.open}
        onClose={() => setServiceAccessDialog({ open: false, svc: null })}
        householdId={householdId}
        service={serviceAccessDialog.svc}
        participants={participants}
        grants={accessGrants}
        onSaved={loadBase}
      />
      <PersonAccessDialog
        open={personAccessDialog.open}
        onClose={() => setPersonAccessDialog({ open: false, p: null })}
        householdId={householdId}
        participant={personAccessDialog.p}
        services={services}
        grants={accessGrants}
        onSaved={loadBase}
      />
      {cycle && shareDialog.serviceId && (
        <ShareDialog
          open={shareDialog.open}
          onClose={() => setShareDialog({ open: false, serviceId: null })}
          cycleId={cycle.id}
          serviceId={shareDialog.serviceId}
          participants={participants}
          existing={sharesByService.get(shareDialog.serviceId) ?? []}
          onSaved={loadCycle}
        />
      )}

      <ChargeDialog
        open={!!chargeFor}
        onClose={() => setChargeFor(null)}
        input={chargeFor ? chargeInputFor(chargeFor) : null}
      />

      <BulkChargeDialog
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        debtors={debtors}
        monthLabel={`${monthNamesPT[month - 1]} ${year}`}
        ownerName={displayName}
        ownerPix={(user.user_metadata?.pix_key as string) ?? null}
      />

      <Modal open={peopleSheet} onClose={() => setPeopleSheet(false)} title="Pessoas" maxWidth="28rem">
        {peopleList(false)}
      </Modal>
    </>
  );
}
