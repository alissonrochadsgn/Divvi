export type UUID = string;

export interface Household {
  id: UUID;
  owner_id: UUID;
  name: string;
  created_at: string;
}

export interface Service {
  id: UUID;
  household_id: UUID;
  name: string;
  icon: string | null;
  color: string | null;
  notes: string | null;
  archived: boolean;
  sort_order: number;
  created_at: string;
  // novos
  login_email: string | null;
  login_password: string | null;
  monthly_cost: number | null;
  max_slots: number | null;
}

export interface Participant {
  id: UUID;
  household_id: UUID;
  name: string;
  pix_key: string | null;
  phone: string | null;
  avatar_emoji: string | null;
  archived: boolean;
  sort_order: number;
  created_at: string;
}

export interface Cycle {
  id: UUID;
  household_id: UUID;
  year: number;
  month: number;
  closed: boolean;
  created_at: string;
}

export interface Share {
  id: UUID;
  cycle_id: UUID;
  service_id: UUID;
  participant_id: UUID;
  amount: number;
  paid: boolean;
  paid_at: string | null;
  created_at: string;
}

export interface AccessGrant {
  id: UUID;
  household_id: UUID;
  service_id: UUID;
  participant_id: UUID;
  starts_on: string;            // ISO date (yyyy-mm-dd)
  months: number | null;        // null = indefinido
  amount_override: number | null;
  notes: string | null;
  created_at: string;
}

// helpers
export function grantActiveAt(g: AccessGrant, year: number, month: number): boolean {
  const start = new Date(g.starts_on + 'T00:00:00');
  const periodStart = new Date(year, month - 1, 1);
  const periodEnd = new Date(year, month, 0); // último dia do mês
  if (start > periodEnd) return false;
  if (g.months == null) return true;
  const end = new Date(start);
  end.setMonth(end.getMonth() + g.months);
  return end > periodStart;
}

export function grantEndDate(g: AccessGrant): Date | null {
  if (g.months == null) return null;
  const end = new Date(g.starts_on + 'T00:00:00');
  end.setMonth(end.getMonth() + g.months);
  return end;
}
