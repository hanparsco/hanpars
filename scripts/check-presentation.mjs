import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const folder = path.join(root, 'cf/presentation');
const read = name => readFileSync(path.join(folder, name), 'utf8');
const lock = JSON.parse(read('approved-lock.json'));
const css = read('hero.css'), leap = read('leap.css'), native = read('native-carousel.js'), carousel = read('carousel.js');
const versionedLeap = leap.replace(/\/images\/hero\/(?!nb3-)([^\s"',]+\.webp)/g, `${lock.mediaPrefix}$1`);
const worker = readFileSync(path.join(root, 'cf/worker.js'), 'utf8');
assert(worker.includes("from './presentation.generated.js'"), 'Canonical presentation import missing');
for (const marker of ['HP_VASOSERC_IMAGE', 'HP_CAROUSEL_REFINED', 'HP_LEAP_INSERTION', 'versionMedia']) assert(worker.includes(marker), marker);
const mask = decodeURIComponent(css.match(/--hp-edge-mask: url\("data:image\/svg\+xml,([^\"]+)"\)/)[1]);
assert(mask.includes('width="1600" height="1000" viewBox="0 0 1600 1000"'));
assert(!mask.includes('1500'), 'Hero mask must match the 1600×1000 artwork');
assert(css.includes('html.nav-open body[data-hanpars-fullscreen] .site-header{-webkit-backdrop-filter:none;backdrop-filter:none;}'), 'Menu containment fix missing');
assert(css.includes('width: 76%;height: 100%;object-fit: contain;'));
assert(css.includes('height: 245px;object-fit: contain;'));
assert(leap.includes('.trio-card > .hp-leap-service') && leap.includes('opacity: .28;'), 'Faded service backgrounds missing');
assert.equal(lock.slideCount, 19); assert.equal(lock.firstProduct, 'vasoserc');
assert(JSON.parse(read('vasoserc.json')).image.includes('/p19-1600.webp'));
assert(carousel.includes('function retryImage(image)') && carousel.includes("image.style.visibility = ready ? '' : 'hidden'"), 'Broken-image recovery missing');
assert(carousel.includes('navigate(current, true)') && carousel.includes("addEventListener('online'"), 'Initial/reconnection image readiness missing');
assert(worker.includes('HP_FDF_CSS') && read('fdf.css').includes('object-fit: contain;'), 'FDF no-crop correction missing');
const pages = [['en', '/'], ['fa', '/fa'], ['tr', '/tr'], ['ru', '/ru'], ['zh', '/zh']];
if (!process.argv.includes('--live')) {
  for (const [lang, route] of pages) {
    const filename = route === '/' ? 'index.html' : route.slice(1) + '.html';
    const html = readFileSync(path.join(root, 'dist', filename), 'utf8');
    assert.equal(html.split(native).length, 2, `${lang}: native carousel changed; review presentation integration before deploying`);
    assert.equal((html.match(/class="hs-slide(?: is-active)?"/g) || []).length, 18, `${lang}: base carousel changed`);
    assert(html.includes('data-hero-slides') && html.includes('trio-section'));
  }
  for (const name of Object.keys(lock.assets)) readFileSync(path.join(root, 'dist', lock.mediaPrefix, name));
  console.log('BUILD PASS: five homepage integrations match; 19-slide enhancement and all 56 versioned assets are ready.');
} else {
  const base = process.env.HANPARS_TEST_ORIGIN || 'https://hanpars.com';
  for (const [lang, route] of pages) {
    const response = await fetch(base + route, { cache: 'no-store', signal: AbortSignal.timeout(60000) });
    assert(response.ok, `${lang}: HTTP ${response.status}`);
    const html = await response.text();
    assert.equal(response.headers.get('x-hanpars-slides'), '19', `${lang}: approved Worker is not active`);
    assert.equal(response.headers.get('x-hanpars-first-product'), 'vasoserc');
    const images = html.match(/<img\b[^>]*class="hs-slide(?: is-active)?"[^>]*>/g) || [];
    assert.equal(images.length, 19, `${lang}: slideshow regressed`);
    assert(images[0].includes(`${lock.mediaPrefix}p19-1600.webp`) && images[0].includes('is-active'), `${lang}: VASOSERC must be first`);
    assert(images.every(tag => !/\/images\/hero\/p\d+/.test(tag)), `${lang}: stale unversioned hero URL`);
    assert(html.includes(css) && html.includes(versionedLeap) && html.includes(carousel), `${lang}: approved CSS/behavior missing`);
    assert.equal((html.match(/<figure class="hp-leap-visual hp-leap-service /g) || []).length, 3);
    assert.equal((html.match(/data-hs-dot="/g) || []).length >= 19, true);
    console.log(`LIVE PASS: ${lang}, 19 slides/VASOSERC first, aligned mask, menu fix, three faded service backgrounds.`);
  }
  for (const [lang, route] of pages) {
    const fdfRoute = route === '/' ? '/fdf' : route + '/fdf';
    const response = await fetch(base + fdfRoute, { cache: 'no-store', signal: AbortSignal.timeout(60000) });
    assert(response.ok, `${lang}: FDF HTTP ${response.status}`);
    const html = await response.text();
    assert.equal(response.headers.get('x-hanpars-fdf-photo'), 'contain-20261228');
    assert(html.includes(read('fdf.css')) && html.includes('data-hanpars-fdf="20261228"'), `${lang}: FDF correction missing`);
    assert(html.includes('/photos/fdf-portfolio.jpg'), `${lang}: original FDF photograph must remain`);
    console.log(`LIVE PASS: ${lang}, FDF original photograph and no-crop correction.`);
  }
  const pending = Object.entries(lock.assets); let cursor = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (cursor < pending.length) {
      const [name, expected] = pending[cursor++];
      const response = await fetch(base + lock.mediaPrefix + name, { signal: AbortSignal.timeout(60000) });
      assert(response.ok, `Artwork unavailable: ${name}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.equal(createHash('sha256').update(bytes).digest('hex'), expected.sha256, `Artwork mismatch: ${name}`);
    }
  }));
  console.log('LIVE PASS: all 56 approved image hashes match the canonical source.');
}
