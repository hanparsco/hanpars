// Canonical hanpars.com front door and approved presentation.
// The source-controlled presentation is regenerated and checked by `pnpm build`.
import {
  HP_LEAP_CSS, HP_LEAP_JS, HP_LEAP_INSERTION, HP_VASOSERC_IMAGE,
  HP_VASOSERC_DOTS, HP_FULLSCREEN_CSS, HP_FULLSCREEN_JS,
  HP_CAROUSEL_ORIGINAL, HP_CAROUSEL_REFINED, HP_MEDIA_PREFIX, HP_FDF_CSS
} from './presentation.generated.js';

const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN' };
const versionMedia = value => value.replace(/\/images\/hero\/(?!nb3-)([^\s"',]+\.webp)/g, `${HP_MEDIA_PREFIX}$1`);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.hanpars.com') { url.hostname = 'hanpars.com'; return Response.redirect(url.toString(), 301); }
    const p = url.pathname;
    if (p !== '/' && (p.endsWith('/') || p.endsWith('/index.html'))) {
      const to = p.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/';
      if (to !== p) { url.pathname = to; return Response.redirect(url.toString(), 301); }
    }
    const reg = /^(\/(?:fa|tr|zh|ru))?\/regulatory-affairs\/drug-registration\/(?:iran|iraq|eu|uk|gcc|turkiye|russia-eaeu)$/.exec(p);
    if (reg) { url.pathname = (reg[1] || '') + '/regulatory-affairs/drug-registration'; url.search = ''; return Response.redirect(url.toString(), 301); }

    // Versioned, source-controlled artwork is independent of the image helper and of old browser caches.
    if ((request.method === 'GET' || request.method === 'HEAD') && p.startsWith(HP_MEDIA_PREFIX) && p.endsWith('.webp')) {
      const image = await env.ASSETS.fetch(request);
      const out = new Response(image.body, image);
      if (out.ok) {
        out.headers.set('cache-control', 'public, max-age=31536000, immutable');
        out.headers.set('x-hanpars-slideshow', 'nano-banana-3-530a2e3a');
      }
      for (const [k, v] of Object.entries(SEC)) if (!out.headers.has(k)) out.headers.set(k, v);
      return out;
    }
    // Preserve old shared image addresses; the checked canonical artwork is also a fallback.
    if ((request.method === 'GET' || request.method === 'HEAD') && /^\/images\/hero\/(?:(?:p(?:0[1-9]|1[0-9])|leap-(?:hero-dark|hero-light|service-sourcing|service-regulatory|service-partnerships|portfolio))-(?:900|1600)\.webp|alternatives\/(?:01-liquid-halo-butopan|02-amber-monolith-topimol|03-platinum-wave-butopan)-(?:900|1600)\.webp)$/.test(p)) {
      let imageResponse;
      if (env.HERO_IMAGES) {
        try { imageResponse = await env.HERO_IMAGES.fetch(request); }
        catch (error) { console.error('Slideshow image fallback', String(error)); }
      }
      if (!imageResponse?.ok) {
        const fallback = new URL(request.url);
        fallback.pathname = HP_MEDIA_PREFIX + p.slice('/images/hero/'.length);
        imageResponse = await env.ASSETS.fetch(new Request(fallback, request));
      }
      if (imageResponse.ok) {
        const imageOut = new Response(imageResponse.body, imageResponse);
        imageOut.headers.set('cache-control', 'public, max-age=0, must-revalidate');
        for (const [k, v] of Object.entries(SEC)) if (!imageOut.headers.has(k)) imageOut.headers.set(k, v);
        return imageOut;
      }
    }

    const heroHome = /^\/(?:fa|tr|ru|zh)?$/.test(p) && (request.method === 'GET' || request.method === 'HEAD');
    const fdfPage = ['/fdf', '/fa/fdf', '/tr/fdf', '/ru/fdf', '/zh/fdf'].includes(p) && (request.method === 'GET' || request.method === 'HEAD');
    let assetRequest = request;
    if (heroHome || fdfPage) {
      const headers = new Headers(request.headers);
      headers.delete('if-none-match'); headers.delete('if-modified-since');
      assetRequest = new Request(request, { headers });
    }
    let res = await env.ASSETS.fetch(assetRequest);
    // Substance pages exist in English and Chinese only (src/data/api-lang.ts): the other languages go to the English page.
    const api = res.status === 404 && /^\/(?:fa|tr|ru)(\/api\/[^/]+?)(?:\.html)?$/.exec(p);
    if (api && (await env.ASSETS.fetch(new Request(new URL(api[1], url), { method: 'HEAD' }))).ok) {
      url.pathname = api[1]; url.search = ''; return Response.redirect(url.toString(), 301);
    }
    // One page per medicine (28 Dec 2026, src/data/medicines.ts): the old address of each presentation goes for good to the
    // medicine's page in the same language (our own range), else to the English page. Only addresses without a page reach this.
    const med = res.status === 404 && /^(\/(?:fa|tr|zh|ru))?\/fdf\/([^/]+?)(?:\.html)?$/.exec(p);
    if (med) {
      const has = async path => (await env.ASSETS.fetch(new Request(new URL(path, url), { method: 'HEAD' }))).ok;
      const moved = async () => { try { return await (await env.ASSETS.fetch(new Request(new URL('/data/fdf-moved.json', url)))).json(); } catch { return {}; } };
      let slug = '';
      if (med[1] && await has('/fdf/' + med[2])) slug = med[2];
      if (!slug) slug = (await moved())[med[2]] || '';
      if (!slug) { const cut = med[2].replace(/-\d+$/, ''); if (cut && cut !== med[2] && await has('/fdf/' + cut)) slug = cut; }
      if (slug) {
        const same = (med[1] || '') + '/fdf/' + slug;
        url.pathname = med[1] && same !== p && await has(same) ? same : '/fdf/' + slug; url.search = '';
        return Response.redirect(url.toString(), 301);
      }
    }
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(SEC)) if (!out.headers.has(k)) out.headers.set(k, v);
    if (p === '/build-id.txt') out.headers.set('cache-control', 'no-store');
    if (p === '/sw.js') out.headers.set('cache-control', 'no-cache');
    if (fdfPage && out.ok && (out.headers.get('content-type') || '').includes('text/html')) {
      out.headers.delete('etag'); out.headers.delete('last-modified'); out.headers.delete('content-length');
      out.headers.set('cache-control', 'no-cache, max-age=0, must-revalidate');
      out.headers.set('x-hanpars-fdf-photo', 'contain-20261228');
      return new HTMLRewriter()
        .on('head', { element(e) { e.append('<style id="hanpars-fdf-photo-fix">' + HP_FDF_CSS + '</style>', { html: true }); } })
        .on('body', { element(e) { e.setAttribute('data-hanpars-fdf', '20261228'); } })
        .transform(out);
    }
    if (heroHome && out.ok && (out.headers.get('content-type') || '').includes('text/html')) {
      out.headers.delete('etag'); out.headers.delete('last-modified'); out.headers.delete('content-length');
      out.headers.set('cache-control', 'no-cache, max-age=0, must-revalidate');
      out.headers.set('x-hanpars-hero', 'fullscreen-20261227');
      out.headers.set('x-hanpars-slides', '19');
      out.headers.set('x-hanpars-leap', 'precision-worlds-20261227');
      out.headers.set('x-hanpars-first-product', 'vasoserc');
      out.headers.set('x-hanpars-presentation', 'canonical-calm-vasoserc-first-530a2e3a');
      let hpOut = out;
      if (request.method === 'GET') {
        const hpHTML = await out.text();
        const hpParts = hpHTML.split(HP_CAROUSEL_ORIGINAL);
        const hpBody = hpParts.length === 2 ? hpParts[0] + HP_CAROUSEL_REFINED + hpParts[1] : hpHTML;
        if (hpParts.length !== 2) console.error('Native homepage carousel source not matched; original content retained');
        hpOut = new Response(hpBody, out);
      }
      return new HTMLRewriter()
        .on('head', { element(e) { e.append('<style id="hanpars-fullscreen-hero">' + HP_FULLSCREEN_CSS + '</style><style id="hanpars-leap-style">' + HP_LEAP_CSS + '</style>', { html: true }); } })
        .on('body', { element(e) {
          e.setAttribute('data-hanpars-fullscreen', '20261227');
          e.setAttribute('data-hanpars-leap', 'precision-worlds-20261227');
          e.setAttribute('data-hanpars-slide-theme', 'light');
          e.append('<script id="hanpars-fullscreen-behavior" type="module">' + HP_FULLSCREEN_JS + '</script>', { html: true });
          e.append('<script id="hanpars-leap-behavior">' + HP_LEAP_JS + '</script>', { html: true });
        } })
        .on('.hero.hero-split > .hero-grid', { element(e) { e.prepend(HP_LEAP_INSERTION.hero, { html: true }); } })
        .on('.trio-section .trio-card:nth-child(1) > .trio-top', { element(e) { e.before(HP_LEAP_INSERTION.services[0], { html: true }); } })
        .on('.trio-section .trio-card:nth-child(2) > .trio-top', { element(e) { e.before(HP_LEAP_INSERTION.services[1], { html: true }); } })
        .on('.trio-section .trio-card:nth-child(3) > .trio-top', { element(e) { e.before(HP_LEAP_INSERTION.services[2], { html: true }); } })
        .on('.section.section-navy .sp2 > .sp2-areas', { element(e) { e.before(HP_LEAP_INSERTION.portfolio, { html: true }); } })
        .on('[data-hero-slides]', { element(e) { e.prepend(HP_VASOSERC_IMAGE, { html: true }); } })
        .on('[data-hero-slides] .hs-dots', { element(e) { e.prepend(HP_VASOSERC_DOTS[p.slice(1) || 'en'] || HP_VASOSERC_DOTS.en, { html: true }); } })
        .on('[data-hero-slides] [data-hs-dot]', { element(e) {
          const index = Number(e.getAttribute('data-hs-dot')) + 1;
          e.setAttribute('data-hs-dot', String(index));
          e.setAttribute('aria-label', (e.getAttribute('aria-label') || '').replace(/\d+$/, String(index + 1)));
          e.setAttribute('class', 'hs-dot'); e.removeAttribute('aria-current');
        } })
        .on('[data-hero-slides] img.hs-slide', { element(e) {
          e.setAttribute('sizes', '100vw');
          if ((e.getAttribute('src') || '').includes('/p01-')) {
            e.setAttribute('class', 'hs-slide'); e.setAttribute('aria-hidden', 'true');
            e.setAttribute('loading', 'lazy'); e.setAttribute('fetchpriority', 'low');
          }
          for (const name of ['src', 'srcset', 'data-src', 'data-srcset']) {
            const value = e.getAttribute(name);
            if (value) e.setAttribute(name, versionMedia(value));
          }
        } })
        .transform(hpOut);
    }
    return out;
  }
};
