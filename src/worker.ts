// Cloudflare Worker — entry. Static assets do the heavy lifting via [assets].
// Reserve this file for future Worker-side endpoints (webhooks, signed URLs, etc.).

export interface Env {
  ASSETS: Fetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return env.ASSETS.fetch(request);
  },
};
