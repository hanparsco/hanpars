#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { rewriteCanonicalApiLinks } from '../integrations/catalog-link-hygiene.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = path.join(root, 'src/data');
const args = process.argv.slice(2);
assert(args.length === 0 || (args.length === 1 && args[0] === '--fixtures-only'),
  'Usage: node scripts/check-catalog-built.mjs [--fixtures-only]');
const fixturesOnly = args.includes('--fixtures-only');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
// Load the actual route aggregation rather than duplicating ownership or slug policies.
const cache = new Map();
function load(file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file).exports;
  if (file.endsWith('.json')) return readJson(file);
  const mod = { exports: {} };
  cache.set(file, mod);
  const nativeRequire = createRequire(file);
  const requireLocal = specifier => {
    if (!specifier.startsWith('.')) return nativeRequire(specifier);
    const target = path.resolve(path.dirname(file), specifier);
    const resolved = [target, `${target}.ts`, `${target}.json`]
      .find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
    assert(resolved, `Cannot resolve ${specifier} from ${file}`);
    return load(resolved);
  };
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file, reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  });
  assert.equal(compiled.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0,
    `TypeScript syntax diagnostics in ${file}`);
  new Function('require', 'module', 'exports', compiled.outputText)(requireLocal, mod, mod.exports);
  return mod.exports;
}

const { apiPath, apiHreflang } = load(path.join(data, 'api-lang.ts'));
const fdfLanguages = ['en', 'fa', 'zh', 'tr', 'ru'];
const apiLanguages = ['en', 'zh'];
for (const lang of fdfLanguages) {
  assert.equal(apiPath('form-specific', lang), `${lang === 'zh' ? '/zh' : ''}/api/form-specific`);
  assert.equal(apiHreflang(lang), ['fa', 'tr', 'ru'].includes(lang) ? 'en' : undefined);
}
const duplicates = new Map(apiLanguages.map(lang => [apiPath('form-specific', lang), apiPath('parent', lang)]));
for (const lang of apiLanguages) {
  for (const markerFirst of [true, false]) {
    const href = `href="${apiPath('form-specific', lang)}"`;
    const marker = 'data-catalog-identity="exact"';
    const exact = `<a ${markerFirst ? `${marker} ${href}` : `${href} ${marker}`}>Specific form</a>`;
    const ordinary = `<a ${href}>Ordinary navigation</a>`;
    const result = rewriteCanonicalApiLinks(exact + ordinary, duplicates);
    assert.ok(result.html.includes(exact), 'Exact identity must survive SEO relinking regardless of attribute order');
    assert.ok(result.html.includes(`href="${apiPath('parent', lang)}">Ordinary navigation`));
    assert.equal(result.relinked, 1);
  }
}
for (const name of ['ProductPage.astro', 'MedicinePage.astro']) {
  const component = fs.readFileSync(path.join(root, 'src/components', name), 'utf8');
  assert.ok(component.includes('href={l.href} data-catalog-identity="exact"'), `${name}: missing exact marker`);
  assert.match(component, /import\s*\{\s*resolveCatalogMolecule\s*\}\s*from\s*['"]\.\.\/data\/molecule-resolver['"]/);
  assert.match(component, /import\s*\{\s*labelSectionText\s*\}\s*from\s*['"]\.\.\/data\/label-sections['"]/);
  assert.doesNotMatch(component, /sl\.startsWith\(k|k\.startsWith\(sl/, `${name}: unsafe prefix matcher returned`);
  assert.match(component, /import\s*\{[^}]*\bapiPath\b[^}]*\}\s*from\s*['"]\.\.\/data\/api-lang['"]/);
  if (name === 'MedicinePage.astro') {
    assert.ok(component.includes("apiPath(mol.slug, 'en')"));
    assert.ok(component.includes('const text = labelSectionText(k, x[k]);'));
    assert.ok(component.includes('if (!text || (limited && !dose.length)) return null;'));
    assert.ok(component.includes('<p>{text}</p>'));
    assert.ok(component.includes("labelSectionText('boxed', x.boxed)"));
  } else {
    assert.ok(component.includes('apiPath(mol.slug, lang)'));
    assert.ok(component.includes('hreflang={apiHreflang(lang)}'));
    assert.ok(component.includes('labelSectionText(k, fa[k])'));
    assert.ok(component.includes('labelSectionText(k, en)'));
  }
}
const integration = fs.readFileSync(path.join(root, 'integrations/seo.mjs'), 'utf8');
assert.ok(integration.includes('rewriteCanonicalApiLinks(h, dupTo)'));

const { parseFdf, fdfSlug, slugify } = load(path.join(data, 'fdf-parse.ts'));
const { ownEntries, medicines } = load(path.join(data, 'medicines.ts'));
const { fdfHasInfo } = load(path.join(data, 'fdf-hasinfo.ts'));
const { productsForMolecule } = load(path.join(data, 'api-products.ts'));
const catalog = readJson(path.join(data, 'molecules.json'));
const fdf = readJson(path.join(data, 'fdf.json'));
const byEntry = new Map(fdf.map(e => [fdfSlug(e), e]));
const ownSlugs = new Set(ownEntries.map(fdfSlug));
const groupedByEntry = new Map(medicines.flatMap(m => m.entries.map(e => [fdfSlug(e), m])));
const fixtures = readJson(path.join(root, 'scripts/fixtures/catalog-exact-associations.json')).associations;
assert.equal(fixtures.length, 81, 'Never reduce the audit association fixture');
const plans = new Map();
const identities = new Set();
let ownFixtureAssociations = 0, groupedFixtureAssociations = 0, reverseFixtureAssociations = 0;
for (const row of fixtures) {
  const entry = byEntry.get(row.slug);
  assert(entry && entry.name === row.product, `Missing audit presentation ${row.slug}`);
  assert(parseFdf(entry.name).ingredients.includes(row.ingredient));
  assert.equal(slugify(row.ingredient), row.exact);
  assert(catalog[row.exact]?.cid, `Audit exact record must remain eligible: ${row.exact}`);
  identities.add(`${row.slug}\0${row.ingredient}`);
  const own = ownSlugs.has(row.slug);
  const medicine = groupedByEntry.get(row.slug);
  assert(own !== !!medicine, `${row.slug}: presentation must have exactly one canonical route kind`);
  const slug = own ? row.slug : medicine.slug;
  if (own) ownFixtureAssociations++; else groupedFixtureAssociations++;
  const represented = own ? [entry] : medicine.entries;
  const reverse = productsForMolecule(row.exact).find(p => p.slug === slug);
  assert.equal(!!reverse, represented.some(fdfHasInfo), `${row.slug}: canonical reverse eligibility changed`);
  if (reverse) {
    assert.equal(reverse.en, own ? undefined : true, `${row.slug}: reverse route language flag changed`);
    if (medicine) assert.equal(reverse.label, medicine.title);
  }
  if (!parseFdf(entry.name).ingredients.some(i => slugify(i) === row.hit)) {
    assert(!productsForMolecule(row.hit).some(p => p.slug === slug), `${row.slug}: prefix identity leaked into reverse links`);
  }
  reverseFixtureAssociations++;
  for (const lang of own ? fdfLanguages : ['en']) {
    const prefix = lang === 'en' ? '' : `/${lang}`;
    const route = `${prefix}/fdf/${slug}`;
    const plan = plans.get(route) || { route, lang, own, entry, identities: new Set(), exact: new Set() };
    plan.identities.add(`${row.slug}\0${row.ingredient}`);
    plan.exact.add(row.exact);
    plans.set(route, plan);
  }
}
assert.equal(identities.size, 81, 'Every one of the 81 audited presentation/ingredient identities must be retained');
const plannedCoverage = new Set([...plans.values()].flatMap(p => [...p.identities]));
assert.deepEqual([...plannedCoverage].sort(), [...identities].sort(), 'Canonical grouping must not drop audited identities');
let checked = 0, exactIdentityChecks = 0;
const builtCoverage = new Set();
if (!fixturesOnly) {
  for (const plan of plans.values()) {
    const html = fs.readFileSync(path.join(root, 'dist', plan.route.slice(1) + '.html'), 'utf8');
    const list = html.match(/<ul class="link-list prod-links"[^>]*>([\s\S]*?)<\/ul>/)?.[1] || '';
    const anchors = list.match(/<a\b[^>]*>/g) || [];
    const exactAnchors = anchors.filter(a => a.includes('data-catalog-identity="exact"'));
    const actual = exactAnchors.map(a => /\bhref="([^"]+)"/.exec(a)?.[1]).sort();
    // Independent whole-key oracle also rejects unmarked or extra prefix-only ingredient links.
    const expected = parseFdf(plan.entry.name).ingredients.map(slugify)
      .filter(key => Object.hasOwn(catalog, key) && catalog[key].cid)
      .map(key => apiPath(key, plan.lang)).sort();
    assert.equal(exactAnchors.length, anchors.length, `${plan.route}: active ingredient link is not marked exact`);
    assert.deepEqual(actual, expected, `${plan.route}: built ingredient identities differ from exact source keys`);
    for (const anchor of exactAnchors) {
      assert.equal(/\bhreflang="([^"]+)"/.exec(anchor)?.[1], plan.own ? apiHreflang(plan.lang) : undefined,
        `${plan.route}: preserve native/English-fallback API hreflang`);
    }
    for (const exact of plan.exact) {
      assert.ok(actual.includes(apiPath(exact, plan.lang)), `${plan.route}: audited exact identity was lost in final HTML`);
      exactIdentityChecks++;
    }
    for (const identity of plan.identities) builtCoverage.add(identity);
    checked++;
  }
  assert.equal(builtCoverage.size, 81, 'All 81 original audit identities must be verified in built canonical pages');
}
console.log(JSON.stringify({
  status: 'PASS', fixturesOnly,
  seoRelinkFixtures: 4,
  ordinaryCanonicalRelinkingPreserved: true,
  rendererMarkerAndGuardSourcesChecked: 2,
  auditFixtureAssociations: fixtures.length,
  auditFixtureIdentitiesCovered: plannedCoverage.size,
  ownFixtureAssociations, groupedFixtureAssociations,
  reverseFixtureAssociations,
  fdfLanguages,
  nativeApiLanguages: apiLanguages,
  ownFdfLanguageRoutesPlanned: [...plans.values()].filter(plan => plan.own).length,
  englishApiFallbackRoutesPlanned: [...plans.values()].filter(plan => ['fa', 'tr', 'ru'].includes(plan.lang)).length,
  canonicalDistinctRoutesPlanned: plans.size,
  canonicalDistinctRouteChecks: checked,
  finalBuiltExactIdentityChecks: exactIdentityChecks,
  builtAuditIdentitiesCovered: builtCoverage.size,
  builtPagesChecked: !fixturesOnly,
}, null, 2));
