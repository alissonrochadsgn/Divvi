// Cloudflare Worker — entry. Static assets do the heavy lifting via [assets].
// Aqui aplicamos os cabeçalhos de segurança em toda resposta HTML: a CSP é a
// principal mitigação contra XSS num app onde a chave do cofre vive na sessão
// do navegador e senhas de serviços transitam pelo DOM.

export interface Env {
  ASSETS: Fetcher;
}

const CSP = [
  "default-src 'self'",
  // React usa style inline; fontes Inter vêm de rsms.me (ver index.html)
  "style-src 'self' 'unsafe-inline' https://rsms.me",
  "font-src 'self' https://rsms.me",
  "script-src 'self'",
  "img-src 'self' data: blob:",
  // Supabase: REST/Auth (https) e Realtime (wss)
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://rsms.me",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const res = await env.ASSETS.fetch(request);
    const type = res.headers.get('content-type') ?? '';
    if (!type.includes('text/html')) return res;

    const headers = new Headers(res.headers);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  },
};
