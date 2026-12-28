/** After build: sitemap index + one sitemap per language (with hreflang alternates) and robots.txt. */
import { readdir, readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { rewriteCanonicalApiLinks } from './catalog-link-hygiene.mjs';

async function walk(dir, acc = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p, acc); else if (e.name.endsWith('.html')) acc.push(p);
  }
  return acc;
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export default function seo({ site }) {
  return {
    name: 'hanpars-seo',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = await walk(root);
        // link hygiene: (a) internal links to duplicate API pages (noindex + canonical elsewhere) go straight to the canonical page;
        // (b) enquiry links with query strings stay crawlable; every variant declares the plain contact page as canonical
        const dupTo = new Map();
        for (const f of files) {
          const rel0 = '/' + relative(root, f).split(sep).join('/').replace(/\.html$/, '');
          if (!/^\/(?:(?:fa|zh|tr|ru)\/)?api\//.test(rel0)) continue;
          const h = await readFile(f, 'utf8');
          if (/http-equiv="refresh"/.test(h) || !/<meta name="robots" content="noindex/.test(h)) continue;
          const c = (/<link rel="canonical" href="([^"]+)"/.exec(h) || [])[1];
          if (c && new URL(c).pathname !== rel0) dupTo.set(rel0, new URL(c).pathname);
        }
        let relinked = 0;
        for (const f of files) {
          const h = await readFile(f, 'utf8');
          const result = rewriteCanonicalApiLinks(h, dupTo);
          const out = result.html;
          relinked += result.relinked;
          // (enquiry links stay followable; their canonical points to the plain contact page)
          if (out !== h) await writeFile(f, out);
        }
        logger.info(`link hygiene: ${relinked} links moved to canonical API pages`);
        const pages = new Map();
        const today = new Date().toISOString().slice(0, 10);
        for (const f of files) {
          let rel = relative(root, f).split(sep).join('/').replace(/\.html$/, '');
          if (rel === '404' || rel.startsWith('ci-')) continue;
          rel = rel === 'index' ? '/' : '/' + rel.replace(/\/index$/, '');
          const html = await readFile(f, 'utf8');
          if (/<meta name="robots" content="noindex/.test(html)) continue;
          const canon = (/<link rel="canonical" href="([^"]+)"/.exec(html) || [])[1];
          if (canon && new URL(canon).pathname !== rel) continue; // only canonical URLs
          // fingerprint of the page's own content (main element, scripts and attributes stripped) for honest <lastmod>
          // fingerprint = visible text of <main> + its internal link targets + the page's JSON-LD (Google's examples of
          // significant change: content, links, structured data); build hashes/asset names are excluded so a redeploy alone keeps the date
          const mainHtml = (/<main\b[\s\S]*?<\/main>/.exec(html) || [html])[0];
          const main = mainHtml.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
          const links = [...mainHtml.matchAll(/href="(\/[^"#?]*)"/g)].map(m => m[1]).sort().join('|');
          const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]).join('');
          pages.set(rel, createHash('sha1').update(main + '\n' + links + '\n' + ld).digest('hex').slice(0, 16));
        }
        // dates from the previous deploy: keep a page's date while its fingerprint is unchanged
        let prev = {};
        try {
          const r = await fetch(`${site}/sitemap-lastmod.json`, { signal: AbortSignal.timeout(20000) });
          if (r.ok) prev = await r.json();
        } catch {}
        const havePrev = Object.keys(prev).length > 0;
        const lastmod = {};
        for (const [p, h] of pages) {
          const old = prev[p];
          lastmod[p] = [h, old && old[0] === h ? old[1] : (havePrev ? today : (old ? old[1] : ''))];
        }
        if (!havePrev) logger.warn('no previous sitemap-lastmod.json: <lastmod> omitted this time');
        await writeFile(join(root, 'sitemap-lastmod.json'), JSON.stringify(Object.fromEntries(Object.entries(lastmod).map(([p, [h, d]]) => [p, [h, d || today]]))));
        const LANGS = [['en', 'en', ''], ['fa', 'fa-IR', '/fa'], ['zh', 'zh-Hans', '/zh'], ['tr', 'tr-TR', '/tr'], ['ru', 'ru-RU', '/ru']];
        const langOf = (p) => (LANGS.find(([, , pre]) => pre && (p === pre || p.startsWith(pre + '/'))) || LANGS[0]);
        const strip = (p) => { const [, , pre] = langOf(p); return pre ? (p === pre ? '/' : p.slice(pre.length)) : p; };
        const withPre = (pre, en) => (pre ? (en === '/' ? pre : pre + en) : en);
        const loc = (p) => esc(site + p);
        const byLang = Object.fromEntries(LANGS.map(([l]) => [l, []]));
        for (const p of [...pages.keys()].sort()) {
          const en = strip(p);
          const alts = LANGS.map(([, tag, pre]) => { const q = withPre(pre, en); return pages.has(q) ? `<xhtml:link rel="alternate" hreflang="${tag}" href="${loc(q)}"/>` : ''; }).join('')
            + (pages.has(en) ? `<xhtml:link rel="alternate" hreflang="x-default" href="${loc(en)}"/>` : '');
          const lm = lastmod[p][1];
          // one sitemap per language and section, so Search Console reports indexing per cohort (fdf / api / the rest)
          const sec = /^\/(fdf|api)\//.test(en) ? '-' + en.split('/')[1] : '';
          const key = langOf(p)[0] + sec; (byLang[key] ||= []).push(`<url><loc>${loc(p)}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ''}${alts}</url>`);
        }
        const head = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n';
        const index = [];
        for (const [l] of LANGS) for (const sec of ['', '-fdf', '-api']) {
          const k = l + sec;
          if (!byLang[k]?.length) continue;
          await writeFile(join(root, `sitemap-${k}.xml`), head + byLang[k].join('\n') + '\n</urlset>\n');
          index.push(`<sitemap><loc>${site}/sitemap-${k}.xml</loc></sitemap>`);
        }
        await writeFile(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${index.join('\n')}\n</sitemapindex>\n`);
        const rows = Object.values(byLang).flat();
        // Product enquiry links (/contact-us-1?type=…&product=…) are one per product and language (~20 k copies of the same form):
        // keep crawlers on the real pages. The clean /contact-us-1 stays crawlable.
        await writeFile(join(root, 'robots.txt'), `# Search engines and AI assistants are welcome to read and cite this site.\nUser-agent: GPTBot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: ChatGPT-User\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: OAI-SearchBot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: ClaudeBot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Claude-SearchBot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Claude-User\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: anthropic-ai\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: PerplexityBot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Perplexity-User\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Google-Extended\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Googlebot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Bingbot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Applebot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Applebot-Extended\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Amazonbot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: DuckAssistBot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: YouBot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: cohere-ai\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Meta-ExternalAgent\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Bytespider\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Baiduspider\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Baiduspider-render\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: Sogou web spider\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: 360Spider\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: YisouSpider\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: DeepSeekBot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: PetalBot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: YandexBot\nAllow: /\nDisallow: /*contact-us-1?\n\nUser-agent: *\nAllow: /\nDisallow: /*contact-us-1?\n\nSitemap: ${site}/sitemap.xml\n${index.map(x => 'Sitemap: ' + x.replace(/<\/?(sitemap|loc)>/g, '')).filter(x => !x.endsWith('/sitemap.xml')).join('\n')}\n`);
        // trailing-slash and /index.html stubs: /x/ and /x/index.html -> /x, all languages (GitHub Pages cannot send 301s)
        let stubs = 0;
        // also cover the noindex A–Z browse pages (not in the sitemap, but linked from every catalogue)
        const azPaths = files.map(f => '/' + relative(root, f).split(sep).join('/').replace(/\.html$/, '')).filter(p => /^\/(?:(?:fa|zh|tr|ru)\/)?(?:api|fdf)\/a-z\/[^/]+$/.test(p));
        for (const p of [...pages.keys(), ...azPaths]) {
          if (p === '/') continue;
          const dirIdx = join(root, p.slice(1), 'index.html');
          try { await access(dirIdx); continue; } catch {}
          const target = site + p;
          await mkdir(join(root, p.slice(1)), { recursive: true });
          await writeFile(dirIdx, `<!doctype html><html><head><meta charset="utf-8"><title>Redirect</title><link rel="canonical" href="${target}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${target}"><script>location.replace(${JSON.stringify(target)})</script></head><body><a href="${target}">${target}</a></body></html>`);
          stubs++;
        }
        // /home (the old site's address of the front page) is a noindex copy of "/", so it is not in `pages` and got no
        // trailing-slash stub: Search Console reported https://hanpars.com/home/ as "Not found (404)" (1 Dec 2026). Same for the
        // language copies, where they exist. /home/ and /home/index.html now lead to the front page.
        for (const pre of ['', '/fa', '/zh', '/tr', '/ru']) {
          const page = join(root, (pre + '/home').slice(1) + '.html'), dirIdx = join(root, (pre + '/home').slice(1), 'index.html');
          const target = site + (pre || '/');
          const stub = `<!doctype html><html><head><meta charset="utf-8"><title>Redirect</title><link rel="canonical" href="${target}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${target}"><script>location.replace(${JSON.stringify(target)})</script></head><body><a href="${target}">${target}</a></body></html>`;
          // /fa/home, /zh/home, /tr/home never existed but Google found them (Not found (404), 8 Dec 2026): lead them to the language's front page too
          try { await access(page); } catch { await writeFile(page, stub); stubs++; }
          try { await access(dirIdx); continue; } catch {}
          await mkdir(join(root, (pre + '/home').slice(1)), { recursive: true });
          await writeFile(dirIdx, `<!doctype html><html><head><meta charset="utf-8"><title>Redirect</title><link rel="canonical" href="${target}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${target}"><script>location.replace(${JSON.stringify(target)})</script></head><body><a href="${target}">${target}</a></body></html>`);
          stubs++;
        }
        // renamed pages: keep old URLs alive as redirects (Search Console otherwise reports 404s)
        const MOVED = { '/vitamin': '/nutrition', '/fdf/-51992': '/fdf/cream-base', '/fdf/-51993': '/fdf/cream-base', '/fdf/-52309': '/fdf/cream-base' };
        let moved = 0;
        const ONLY = [['/fa', '/partners', '/regulatory-affairs'], ['/fa', '/china-to-iran', '/regulatory-affairs'], ['/tr', '/china-to-iran', '/partners'], ['/ru', '/china-to-iran', '/partners']]; // pages that do not exist in one language
        for (const [pre, from, to] of ONLY) { const target = site + pre + to, file = join(root, (pre + from).slice(1) + '.html'); try { await access(file); } catch { await writeFile(file, `<!doctype html><html><head><meta charset="utf-8"><title>Redirect</title><link rel="canonical" href="${target}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${target}"><script>location.replace(${JSON.stringify(target)})</script></head><body><a href="${target}">${target}</a></body></html>`); moved++; } }
        for (const [from, to] of Object.entries(MOVED)) for (const pre of ['', '/fa', '/zh', '/tr', '/ru']) {
          const target = site + (to.startsWith('/fdf/') ? '' : pre) + to, file = join(root, (pre + from).slice(1) + '.html');  // medicine pages are English only
          try { await access(file); continue; } catch {}
          await mkdir(join(file, '..'), { recursive: true });
          await writeFile(file, `<!doctype html><html><head><meta charset="utf-8"><title>Redirect</title><link rel="canonical" href="${target}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${target}"><script>location.replace(${JSON.stringify(target)})</script></head><body><a href="${target}">${target}</a></body></html>`);
          moved++;
        }
        logger.info(`sitemap.xml with ${rows.length} URLs; ${stubs} trailing-slash redirect stubs; ${moved} moved-page redirects`);
      },
    },
  };
}
