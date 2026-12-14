// hanpars.com front door (11 Dec 2026): www → apex, then the static build (see ../wrangler.jsonc).
const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN' };
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.hanpars.com') { url.hostname = 'hanpars.com'; return Response.redirect(url.toString(), 301); }
    // Old folder-style addresses (/x/ and /x/index.html) move permanently to /x, as the GitHub Pages stubs pointed.
    // The assets layer would answer them with a temporary 307; search engines should see a 301.
    const p = url.pathname;
    if (p !== '/' && (p.endsWith('/') || p.endsWith('/index.html'))) {
      const to = p.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/';
      if (to !== p) { url.pathname = to; return Response.redirect(url.toString(), 301); }
    }
    // Country registration guides were folded into one overview page on 24 Nov 2026; their old addresses move there for good.
    const reg = /^(\/(?:fa|tr|zh|ru))?\/regulatory-affairs\/drug-registration\/(?:iran|iraq|eu|uk|gcc|turkiye|russia-eaeu)$/.exec(url.pathname);
    if (reg) { url.pathname = (reg[1] || '') + '/regulatory-affairs/drug-registration'; url.search = ''; return Response.redirect(url.toString(), 301); }
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(SEC)) if (!out.headers.has(k)) out.headers.set(k, v);
    if (url.pathname === '/build-id.txt') out.headers.set('cache-control', 'no-store');
    if (url.pathname === '/sw.js') out.headers.set('cache-control', 'no-cache');
    return out;
  },
};
