// hanpars.com fallback for Iranian mobile networks (11 Dec 2026, revised 12 Dec 2026).
// Some operators (seen on Hamrah-e Aval 4G) leave a connection to hanpars.com hanging, while hanpars.uk,
// which goes through the server in Iran, opens. For anyone who has opened the site once:
// - if a page arrives within WAIT_MS, it is shown as usual;
// - if not, the worker checks whether hanpars.uk answers. Only if it does (so the visitor is on a network where the
//   mirror works and the main address does not) is the visitor sent to the same page on hanpars.uk. Otherwise the
//   worker keeps waiting for hanpars.com, so visitors abroad or on a VPN are never sent to the Iran mirror.
// - a plain network error (offline, network switching) is shown by the browser as usual, never redirected.
// It caches nothing.
const WAIT_MS = 7000;
const PROBE_MS = 4000;
const MIRROR = 'https://hanpars.uk';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function mirrorAnswers() {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), PROBE_MS);
  try {
    await fetch(MIRROR + '/robots.txt?probe=' + Date.now(), { mode: 'no-cors', cache: 'no-store', signal: ctl.signal });
    return true;
  } catch (_) { return false; } finally { clearTimeout(t); }
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.mode !== 'navigate' || req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const main = fetch(req.url, { credentials: 'same-origin', redirect: 'manual' });
    const first = await Promise.race([main.then((r) => ({ r })), sleep(WAIT_MS).then(() => null)]);
    if (first) return first.r;                       // arrived in time (a network error rejects and shows as usual)
    if (!(await mirrorAnswers())) return main;       // mirror not reachable either: keep waiting for hanpars.com
    const late = await Promise.race([main.then((r) => ({ r }), () => null), sleep(0).then(() => null)]);
    if (late) return late.r;                         // hanpars.com answered meanwhile
    const to = MIRROR + url.pathname + url.search;
    const html = '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="robots" content="noindex">'
      + '<meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=' + to + '">'
      + '<title>HANPARS</title><p style="font-family:sans-serif;text-align:center;margin-top:40vh">'
      + 'در حال انتقال به <a href="' + to + '">hanpars.uk</a> …</p>'
      + '<script>location.replace(' + JSON.stringify(to) + ')</script></html>';
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  })());
});
