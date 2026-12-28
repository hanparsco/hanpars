#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rewriteCanonicalApiLinks } from '../integrations/catalog-link-hygiene.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const duplicates = new Map([['/api/form-specific', '/api/parent'], ['/fa/api/form-specific', '/fa/api/parent']]);
for (const prefix of ['', '/fa']) {
  for (const markerFirst of [true, false]) {
    const href = `href="${prefix}/api/form-specific"`;
    const marker = 'data-catalog-identity="exact"';
    const exact = `<a ${markerFirst ? `${marker} ${href}` : `${href} ${marker}`}>Specific form</a>`;
    const ordinary = `<a ${href}>Ordinary navigation</a>`;
    const result = rewriteCanonicalApiLinks(exact + ordinary, duplicates);
    assert.ok(result.html.includes(exact), 'Exact identity must survive SEO relinking regardless of attribute order');
    assert.ok(result.html.includes(`href="${prefix}/api/parent">Ordinary navigation`));
    assert.equal(result.relinked, 1);
  }
}
const component = fs.readFileSync(path.join(root, 'src/components/ProductPage.astro'), 'utf8');
assert.ok(component.includes('href={l.href} data-catalog-identity="exact"'));
const integration = fs.readFileSync(path.join(root, 'integrations/seo.mjs'), 'utf8');
assert.ok(integration.includes('rewriteCanonicalApiLinks(h, dupTo)'));
if (!process.argv.includes('--fixtures-only')) {
  const fixtures = JSON.parse(fs.readFileSync(path.join(root, 'scripts/fixtures/catalog-exact-associations.json'), 'utf8')).associations;
  let checked = 0;
  for (const row of fixtures) {
    for (const prefix of ['', '/fa', '/tr', '/ru', '/zh']) {
      const route = `${prefix}/fdf/${row.slug}`;
      const html = fs.readFileSync(path.join(root, 'dist', route.slice(1) + '.html'), 'utf8');
      const list = html.match(/<ul class="link-list prod-links"[^>]*>([\s\S]*?)<\/ul>/)?.[1] || '';
      const anchors = list.match(/<a\b[^>]*>/g) || [];
      assert.ok(anchors.some(a => a.includes(`href="${prefix}/api/${row.exact}"`) && a.includes('data-catalog-identity="exact"')), `${route}: exact identity was lost in final built HTML`);
      checked++;
    }
  }
  console.log(JSON.stringify({ status: 'PASS', finalBuiltExactIdentityChecks: checked, seoRelinkFixtures: 4, ordinaryCanonicalRelinkingPreserved: true }));
} else {
  console.log('PASS: 4 SEO relink fixtures; exact identity markers and integration verified. Built pages not checked.');
}
