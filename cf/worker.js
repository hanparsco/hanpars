// hanpars.com front door (11 Dec 2026): www → apex, then the static build (see ../wrangler.jsonc).
const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN' };
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.hanpars.com') { url.hostname = 'hanpars.com'; return Response.redirect(url.toString(), 301); }
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(SEC)) if (!out.headers.has(k)) out.headers.set(k, v);
    if (url.pathname === '/build-id.txt') out.headers.set('cache-control', 'no-store');
    return out;
  },
};
