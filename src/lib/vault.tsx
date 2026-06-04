import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  deriveKey, encryptString, decryptString, isEncrypted,
  randomBytes, exportKey, importKey,
} from './crypto';

// "Cofre de senhas": a senha mestra nunca é salva; só guardamos o salt e um
// verificador cifrado para validar a senha. A chave derivada fica em memória
// (e na sessionStorage do tab, para sobreviver a reloads).

const META_KEY = 'divvi.vault.meta';      // { v, salt, verifier }  (localStorage, não secreto)
const SESSION_KEY = 'divvi.vault.session'; // chave AES exportada     (sessionStorage do tab)
const VERIFIER_TEXT = 'divvi-vault-ok';

interface VaultMeta { v: 1; salt: string; verifier: string }

export type VaultStatus = 'disabled' | 'locked' | 'unlocked';

interface VaultCtx {
  status: VaultStatus;
  setup: (passphrase: string) => Promise<void>;
  unlock: (passphrase: string) => Promise<boolean>;
  lock: () => void;
  disable: () => void;
  encrypt: (text: string) => Promise<string>;
  decrypt: (payload: string) => Promise<string>;
  isEncrypted: (value: string | null | undefined) => boolean;
}

const Ctx = createContext<VaultCtx>(null as any);
export const useVault = () => useContext(Ctx);

function readMeta(): VaultMeta | null {
  try {
    const raw = localStorage.getItem(META_KEY);
    return raw ? JSON.parse(raw) as VaultMeta : null;
  } catch { return null; }
}

export function VaultProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState<boolean>(() => !!readMeta());
  const [key, setKey] = useState<CryptoKey | null>(null);

  // Restaura a chave da sessão do tab, se houver.
  useEffect(() => {
    if (!enabled) return;
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return;
    importKey(raw).then(setKey).catch(() => sessionStorage.removeItem(SESSION_KEY));
  }, [enabled]);

  const status: VaultStatus = !enabled ? 'disabled' : key ? 'unlocked' : 'locked';

  const persistSession = async (k: CryptoKey) => {
    try { sessionStorage.setItem(SESSION_KEY, await exportKey(k)); } catch { /* ok */ }
  };

  const setup: VaultCtx['setup'] = async (passphrase) => {
    const salt = randomBytes(16);
    const k = await deriveKey(passphrase, salt);
    const verifier = await encryptString(k, VERIFIER_TEXT);
    const meta: VaultMeta = { v: 1, salt: btoa(String.fromCharCode(...salt)), verifier };
    localStorage.setItem(META_KEY, JSON.stringify(meta));
    setEnabled(true);
    setKey(k);
    await persistSession(k);
  };

  const unlock: VaultCtx['unlock'] = async (passphrase) => {
    const meta = readMeta();
    if (!meta) return false;
    const salt = Uint8Array.from(atob(meta.salt), c => c.charCodeAt(0));
    try {
      const k = await deriveKey(passphrase, salt);
      const check = await decryptString(k, meta.verifier);
      if (check !== VERIFIER_TEXT) return false;
      setKey(k);
      await persistSession(k);
      return true;
    } catch { return false; }
  };

  const lock = () => {
    setKey(null);
    sessionStorage.removeItem(SESSION_KEY);
  };

  const disable = () => {
    localStorage.removeItem(META_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    setKey(null);
    setEnabled(false);
  };

  const encrypt: VaultCtx['encrypt'] = async (text) => {
    if (!key) throw new Error('Cofre bloqueado');
    return encryptString(key, text);
  };
  const decrypt: VaultCtx['decrypt'] = async (payload) => {
    if (!isEncrypted(payload)) return payload;
    if (!key) throw new Error('Cofre bloqueado');
    return decryptString(key, payload);
  };

  return (
    <Ctx.Provider value={{ status, setup, unlock, lock, disable, encrypt, decrypt, isEncrypted }}>
      {children}
    </Ctx.Provider>
  );
}
