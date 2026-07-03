import { grantActiveAt, grantEndDate } from '../types';
import type { Service, Participant, AccessGrant, Share, UUID } from '../types';

export interface ServiceDivision {
  service: Service;
  activeGrants: AccessGrant[];
  people: number;        // quantas pessoas com acesso ativo
  perPerson: number;     // custo individual = total / pessoas
  monthly: number;       // custo total mensal
}

// Para um serviço: divide o custo mensal pela quantidade de pessoas com acesso ativo.
export function divideService(
  service: Service,
  grants: AccessGrant[],
  year: number,
  month: number,
): ServiceDivision {
  const activeGrants = grants.filter(
    g => g.service_id === service.id && grantActiveAt(g, year, month),
  );
  const people = activeGrants.length;
  const monthly = service.monthly_cost != null ? Number(service.monthly_cost) : 0;
  // Arredonda a 2 casas (centavos) — mesmo critério da função SQL que gera as cotas.
  const perPerson = people > 0 ? Math.round((monthly / people) * 100) / 100 : monthly;
  return { service, activeGrants, people, perPerson, monthly };
}

export type LineSource = 'share' | 'override' | 'division';

export interface PersonServiceLine {
  service: Service;
  amount: number;
  people: number;
  endsAt: Date | null;
  paid: boolean | null;   // null = não há cota gerada
  source: LineSource;
}

export interface PersonBreakdown {
  participant: Participant;
  lines: PersonServiceLine[];
  total: number;
  servicesCount: number;
}

// Para uma pessoa: lista os serviços ativos + valor de cada um e total.
// Prefere a cota real do ciclo (share); cai em amount_override; e por fim na divisão calculada.
export function personBreakdown(
  participant: Participant,
  services: Service[],
  grants: AccessGrant[],
  year: number,
  month: number,
  shares?: Share[],
): PersonBreakdown {
  const svcMap = new Map<UUID, Service>(services.map(s => [s.id, s]));
  const shareBySvc = new Map<UUID, Share>();
  if (shares) for (const s of shares) if (s.participant_id === participant.id) shareBySvc.set(s.service_id, s);

  const lines: PersonServiceLine[] = [];
  const seen = new Set<UUID>();

  for (const g of grants) {
    if (g.participant_id !== participant.id) continue;
    if (!grantActiveAt(g, year, month)) continue;
    const svc = svcMap.get(g.service_id);
    if (!svc) continue;
    const div = divideService(svc, grants, year, month);
    const share = shareBySvc.get(svc.id);
    let amount: number, source: LineSource, paid: boolean | null;
    if (share) { amount = Number(share.amount); source = 'share'; paid = share.paid; }
    else if (g.amount_override != null) { amount = Number(g.amount_override); source = 'override'; paid = null; }
    else { amount = div.perPerson; source = 'division'; paid = null; }
    lines.push({ service: svc, amount, people: div.people, endsAt: grantEndDate(g), paid, source });
    seen.add(svc.id);
  }

  // Cotas avulsas (share sem grant ativo)
  for (const [sid, share] of shareBySvc) {
    if (seen.has(sid)) continue;
    const svc = svcMap.get(sid);
    if (!svc) continue;
    const div = divideService(svc, grants, year, month);
    lines.push({ service: svc, amount: Number(share.amount), people: div.people, endsAt: null, paid: share.paid, source: 'share' });
  }

  lines.sort((a, b) => b.amount - a.amount);
  const total = lines.reduce((a, l) => a + l.amount, 0);
  return { participant, lines, total, servicesCount: lines.length };
}

// Custo mensal total previsto somando todos os serviços (independente de quem paga).
export function totalMonthly(services: Service[]): number {
  return services.reduce((a, s) => a + (s.monthly_cost != null ? Number(s.monthly_cost) : 0), 0);
}
