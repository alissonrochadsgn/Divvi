// Importa os dados reais da planilha "Devedores" (Disney+, HBO Max, Prime Video).
// Recria serviços, pessoas, acessos (indefinidos) e cotas de Janeiro a Abril — todas pagas.
// Roda como o usuário logado (respeita RLS) e usa o household do usuário.

import { supabase } from './supabase';
import type { UUID } from '../types';

interface SvcDef { name: string; icon: string; cost: number; slots: number }

const SERVICES: SvcDef[] = [
  { name: 'Disney+',     icon: 'logo:disney', cost: 66.5,  slots: 7 },
  { name: 'HBO Max',     icon: 'logo:max',    cost: 29.9,  slots: 5 },
  { name: 'Prime Video', icon: 'logo:prime',  cost: 20.0,  slots: 2 },
];

const PEOPLE = ['Ari', 'Lívia', 'Mariel', 'Nayra', 'Alisson', 'Vitor', 'Andreza'];

// Quem tem acesso a cada serviço (estrutura da planilha).
const ACCESS: Record<string, string[]> = {
  'Disney+':     ['Ari', 'Lívia', 'Mariel', 'Nayra', 'Alisson', 'Vitor', 'Andreza'],
  'HBO Max':     ['Alisson', 'Vitor', 'Nayra', 'Lívia', 'Andreza'],
  'Prime Video': ['Alisson', 'Lívia'],
};

const PER_PERSON: Record<string, number> = {
  'Disney+': 9.5,
  'HBO Max': 5.98,
  'Prime Video': 10.0,
};

const MONTHS = [1, 2, 3, 4]; // Janeiro → Abril, todos pagos

export interface ImportResult {
  services: number;
  people: number;
  grants: number;
  cycles: number;
  shares: number;
}

// Recria todos os dados do household com base na planilha.
export async function importDevedores(householdId: UUID, year: number): Promise<ImportResult> {
  // 0) Limpeza explícita (sem depender de cascade do banco), na ordem das dependências.
  const { data: cyc, error: ce } = await supabase
    .from('cycles').select('id').eq('household_id', householdId);
  if (ce) throw new Error('Falha ao ler ciclos: ' + ce.message);
  const cycleIds = (cyc ?? []).map(c => c.id);
  if (cycleIds.length) {
    const { error } = await supabase.from('shares').delete().in('cycle_id', cycleIds);
    if (error) throw new Error('Falha ao limpar cotas: ' + error.message);
  }
  for (const tbl of ['access_grants', 'cycles', 'services', 'participants'] as const) {
    const { error } = await supabase.from(tbl).delete().eq('household_id', householdId);
    if (error) throw new Error(`Falha ao limpar ${tbl}: ${error.message}`);
  }

  // 1) Serviços (com custo mensal real)
  const { data: services, error: e1 } = await supabase
    .from('services')
    .insert(SERVICES.map((s, i) => ({
      household_id: householdId,
      name: s.name,
      icon: s.icon,
      monthly_cost: s.cost,
      max_slots: s.slots,
      sort_order: i,
    })))
    .select('id, name');
  if (e1) throw new Error('Falha ao criar serviços: ' + e1.message);

  // 2) Pessoas
  const { data: participants, error: e2 } = await supabase
    .from('participants')
    .insert(PEOPLE.map((name, i) => ({ household_id: householdId, name, sort_order: i })))
    .select('id, name');
  if (e2) throw new Error('Falha ao criar pessoas: ' + e2.message);

  const svc = new Map(services!.map(s => [s.name, s.id]));
  const part = new Map(participants!.map(p => [p.name, p.id]));

  // 3) Acessos indefinidos (months = null) começando em Janeiro → aparecem nos meses futuros
  const grants: any[] = [];
  for (const [svcName, people] of Object.entries(ACCESS)) {
    for (const person of people) {
      grants.push({
        household_id: householdId,
        service_id: svc.get(svcName)!,
        participant_id: part.get(person)!,
        starts_on: `${year}-01-01`,
        months: null,
      });
    }
  }
  const { error: e3 } = await supabase.from('access_grants').insert(grants);
  if (e3) throw new Error('Falha ao criar acessos: ' + e3.message);

  // 4) Ciclos de Jan→Abr com cotas, todas pagas
  const nowIso = new Date().toISOString();
  let shareCount = 0;
  for (const month of MONTHS) {
    const { data: cycle, error: e4 } = await supabase
      .from('cycles')
      .insert({ household_id: householdId, year, month })
      .select('id')
      .single();
    if (e4) throw new Error(`Falha ao criar ciclo ${month}: ${e4.message}`);

    const shareRows: any[] = [];
    for (const [svcName, people] of Object.entries(ACCESS)) {
      for (const person of people) {
        shareRows.push({
          cycle_id: cycle.id,
          service_id: svc.get(svcName)!,
          participant_id: part.get(person)!,
          amount: PER_PERSON[svcName],
          paid: true,
          paid_at: nowIso,
        });
      }
    }
    const { error: e5 } = await supabase.from('shares').insert(shareRows);
    if (e5) throw new Error(`Falha ao criar cotas do mês ${month}: ${e5.message}`);
    shareCount += shareRows.length;
  }

  return {
    services: services!.length,
    people: participants!.length,
    grants: grants.length,
    cycles: MONTHS.length,
    shares: shareCount,
  };
}

// Mantém o nome antigo como alias para compatibilidade.
export const seedFromSpreadsheet = importDevedores;
