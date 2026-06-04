// Gera o "Pix Copia e Cola" (BR Code estático, padrão EMV® do Banco Central)
// a partir de uma chave Pix e um valor. O código já vem com o valor embutido,
// então quem recebe só cola no app do banco e o valor aparece preenchido.

function emv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${id}${len}${value}`;
}

// Remove acentos, deixa em maiúsculas e corta no tamanho máximo permitido.
function sanitize(text: string, max: number): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // remove acentos (marcas combinantes)
    .replace(/[^A-Za-z0-9 ]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, max);
}

// CRC16-CCITT (0xFFFF, polinômio 0x1021) — exigido no final do BR Code.
function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export interface PixInput {
  key: string;            // chave Pix (CPF, e-mail, telefone ou aleatória)
  amount?: number | null; // valor em reais (opcional)
  merchantName?: string;  // nome de quem recebe
  city?: string;          // cidade (opcional)
  txid?: string;          // identificador (opcional)
}

// Monta o payload completo do Pix Copia e Cola.
export function buildPixPayload({ key, amount, merchantName, city, txid }: PixInput): string {
  const name = sanitize(merchantName || 'RECEBEDOR', 25) || 'RECEBEDOR';
  const town = sanitize(city || 'BRASIL', 15) || 'BRASIL';
  const ref = sanitize(txid || '***', 25) || '***';

  const merchantAccount =
    emv('00', 'br.gov.bcb.pix') + emv('01', key.trim());

  const parts = [
    emv('00', '01'),                         // Payload Format Indicator
    emv('26', merchantAccount),              // Merchant Account Information (Pix)
    emv('52', '0000'),                       // Merchant Category Code
    emv('53', '986'),                        // Moeda: BRL
  ];

  if (amount != null && amount > 0) {
    parts.push(emv('54', amount.toFixed(2))); // Valor da transação
  }

  parts.push(
    emv('58', 'BR'),                         // País
    emv('59', name),                         // Nome do recebedor
    emv('60', town),                         // Cidade
    emv('62', emv('05', ref)),               // Additional Data (txid)
  );

  const partial = parts.join('') + '6304';   // '63' + '04' (tamanho do CRC)
  return partial + crc16(partial);
}
