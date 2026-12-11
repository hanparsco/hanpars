// hanpars.com fallback for Iranian mobile networks (11 Dec 2026).
// Some operators (seen on Hamrah-e Aval 4G) leave a connection to hanpars.com hanging, while hanpars.uk,
// which goes through the server in Iran, opens. For anyone who has opened the site once, this worker waits a few
// seconds for a page; if none arrives it sends the visitor to the same page on hanpars.uk. It caches nothing.
const WAIT_MS = 7000;
const MIRROR = 'https://hanpars.uk';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.mode !== 'navigate' || req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), WAIT_MS);
    try {
      const res = await fetch(req.url, { signal: ctl.signal, credentials: 'same-origin', redirect: 'manual' });
      clearTimeout(timer);
      return res;
    } catch (_) {
      clearTimeout(timer);
      const to = MIRROR + url.pathname + url.search;
      const html = '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="robots" content="noindex">'
        + '<meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=' + to + '">'
        + '<title>HANPARS</title><p style="font-family:sans-serif;text-align:center;margin-top:40vh">'
        + 'در حال انتقال به <a href="' + to + '">hanpars.uk</a> …</p>'
        + '<script>location.replace(' + JSON.stringify(to) + ')</script></html>';
      return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    }
  })());
});
