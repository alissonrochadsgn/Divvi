import { fmtBRL } from './supabase';

export interface ChargeLine {
  name: string;
  amount: number;
}

export interface ChargeInput {
  personName: string;
  monthLabel: string;     // ex: "Junho 2026"
  lines: ChargeLine[];
  total: number;
  ownerName: string;
  ownerPix: string | null;
  phone?: string | null;  // WhatsApp da pessoa cobrada
}

// Monta uma mensagem amigável de cobrança pronta pra enviar no WhatsApp.
export function buildChargeMessage(input: ChargeInput): string {
  const first = input.personName.trim().split(/\s+/)[0] || input.personName;
  const lines = input.lines
    .filter(l => l.amount > 0)
    .map(l => `• ${l.name} — ${fmtBRL(l.amount)}`)
    .join('\n');

  const parts: string[] = [];
  parts.push(`Oi ${first}! 👋`);
  parts.push(`Fechamento de ${input.monthLabel} dos streamings:`);
  if (lines) parts.push(lines);
  parts.push(`Total: ${fmtBRL(input.total)}`);
  if (input.ownerPix) {
    parts.push(`Pode mandar no Pix: ${input.ownerPix} (${input.ownerName})`);
  } else {
    parts.push('Me chama que te passo o Pix 🙂');
  }
  parts.push('Valeu! 🙏');

  return parts.join('\n\n');
}

// Normaliza um telefone brasileiro para o formato internacional do wa.me (55 + DDD + número).
export function normalizeBRPhone(phone?: string | null): string {
  let d = (phone ?? '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0')) d = d.replace(/^0+/, '');      // remove zeros de operadora/DDD
  // 10 (fixo) ou 11 (celular) dígitos = DDD + número, sem código do país → prefixa 55.
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return d;
}

// Link wa.me — sem número abre o seletor de contatos com o texto pronto.
export function whatsappLink(message: string, phone?: string | null): string {
  const digits = normalizeBRPhone(phone);
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
}
