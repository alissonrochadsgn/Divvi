// Criptografia de credenciais em repouso — AES-GCM 256 com chave derivada da
// senha mestra via PBKDF2-SHA256. Tudo client-side (WebCrypto); o servidor só
// guarda o texto cifrado. Formato: "enc:v1:<base64(iv)>:<base64(ciphertext)>".

const ENC_PREFIX = 'enc:v1:';
const PBKDF2_ITERS = 210_000;

const enc = new TextEncoder();
const dec = new TextDecoder();

// WebCrypto espera BufferSource sobre ArrayBuffer; o TS recente tipa Uint8Array
// como ArrayBufferLike (inclui SharedArrayBuffer). Este cast estreita com segurança.
const bs = (u: Uint8Array): BufferSource => u as unknown as BufferSource;

function toB64(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}
function fromB64(s: string): Uint8Array {
  return Uint8Array.from(atob(s), c => c.charCodeAt(0));
}

export function randomBytes(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}

// Deriva a chave AES-GCM a partir da senha mestra e de um salt (não secreto).
export async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    'raw', bs(enc.encode(passphrase)), 'PBKDF2', false, ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: bs(salt), iterations: PBKDF2_ITERS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    true, // extraível: permite persistir a chave na sessão do tab
    ['encrypt', 'decrypt'],
  );
}

export function isEncrypted(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.startsWith(ENC_PREFIX);
}

export async function encryptString(key: CryptoKey, plaintext: string): Promise<string> {
  const iv = randomBytes(12);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: bs(iv) }, key, bs(enc.encode(plaintext)));
  return `${ENC_PREFIX}${toB64(iv.buffer as ArrayBuffer)}:${toB64(ct)}`;
}

export async function decryptString(key: CryptoKey, payload: string): Promise<string> {
  if (!isEncrypted(payload)) return payload;
  const [, , ivB64, ctB64] = payload.split(':');
  const iv = fromB64(ivB64);
  const ct = fromB64(ctB64);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bs(iv) }, key, bs(ct));
  return dec.decode(pt);
}

// Exporta/reimporta a chave para guardar na sessionStorage (sobrevive a reloads do tab).
export async function exportKey(key: CryptoKey): Promise<string> {
  return toB64(await crypto.subtle.exportKey('raw', key));
}
export async function importKey(rawB64: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', bs(fromB64(rawB64)), { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}
