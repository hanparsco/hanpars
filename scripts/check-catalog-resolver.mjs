#!/usr/bin/env node
/** CATALOG-02: execute actual TS modules and both renderers' link declarations. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const data = path.join(root, 'src/data');
const fixturePath = path.join(root, 'scripts/fixtures/catalog-exact-associations.json');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const catalog = readJson(path.join(data, 'molecules.json'));
const fdf = readJson(path.join(data, 'fdf.json'));
const fixture = readJson(fixturePath);
const args = process.argv.slice(2);
assert(args.length === 0 || (args.length === 2 && args[0] === '--evidence'),
  'Usage: node scripts/check-catalog-resolver.mjs [--evidence /absolute/result.json]');

// Execute actual TS modules, including JSON imports, without installing a TS runner.
function moduleLoader(overrides = new Map()) {
  const cache = new Map();
  function load(file) {
    file = path.resolve(file);
    if (overrides.has(file)) return overrides.get(file);
    if (cache.has(file)) return cache.get(file).exports;
    if (file.endsWith('.json')) return readJson(file);
    const mod = { exports: {} };
    cache.set(file, mod);
    const nativeRequire = createRequire(file);
    function requireLocal(specifier) {
      if (!specifier.startsWith('.')) return nativeRequire(specifier);
      const target = path.resolve(path.dirname(file), specifier);
      const resolved = [target, `${target}.ts`, `${target}.json`]
        .find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
      assert(resolved, `Cannot resolve ${specifier} from ${file}`);
      return load(resolved);
    }
    const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      fileName: file,
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
      reportDiagnostics: true,
    });
    assert.equal(compiled.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0,
      `TypeScript syntax diagnostics in ${file}`);
    new Function('require', 'module', 'exports', compiled.outputText)(requireLocal, mod, mod.exports);
    return mod.exports;
  }
  return load;
}

const load = moduleLoader();
const { slugify, prettyName, parseFdf, fdfSlug } = load(path.join(data, 'fdf-parse.ts'));
const { fdfHasInfo } = load(path.join(data, 'fdf-hasinfo.ts'));
const { resolveCatalogMolecule: resolve } = load(path.join(data, 'molecule-resolver.ts'));
const { productsForMolecule } = load(path.join(data, 'api-products.ts'));
const { medicines, ownEntries } = load(path.join(data, 'medicines.ts'));
const { apiPath, apiHreflang, API_NO_PAGE } = load(path.join(data, 'api-lang.ts'));
const { localePath } = load(path.join(root, 'src/i18n/index.ts'));
const fdfLanguages = ['en', 'fa', 'zh', 'tr', 'ru'];
const apiLanguages = ['en', 'zh'];
assert.deepEqual(API_NO_PAGE, ['fa', 'tr', 'ru']);
for (const lang of fdfLanguages) {
  assert.equal(apiPath('exact-identity', lang), lang === 'zh' ? '/zh/api/exact-identity' : '/api/exact-identity');
  assert.equal(apiHreflang(lang), ['fa', 'tr', 'ru'].includes(lang) ? 'en' : undefined);
  assert.equal(fs.existsSync(path.join(root, 'src/pages', lang === 'en' ? '' : lang, 'api/[slug].astro')),
    apiLanguages.includes(lang), `Native API page language: ${lang}`);
}

// Test the real declarations, not a separately implemented forward matcher.
function rendererForward(component, parsedName) {
  const source = fs.readFileSync(path.join(root, 'src/components', component), 'utf8');
  assert.match(source, /import\s*\{\s*resolveCatalogMolecule\s*\}\s*from\s*['"]\.\.\/data\/molecule-resolver['"]/);
  assert.match(source, /href=\{l\.href\}\s+data-catalog-identity="exact"/);
  assert.match(source, /import\s*\{[^}]*\bapiPath\b[^}]*\}\s*from\s*['"]\.\.\/data\/api-lang['"]/);
  if (component === 'ProductPage.astro') assert.match(source, /hreflang=\{apiHreflang\(lang\)\}/);
  const ast = ts.createSourceFile(`${component}.ts`, source.split('---')[1], ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const declarations = ast.statements.filter(statement => ts.isVariableStatement(statement)
    && statement.declarationList.declarations.some(d => ts.isIdentifier(d.name) && ['mols', 'molLinks'].includes(d.name.text)));
  assert.equal(declarations.length, 2, `${component}: expected mols and molLinks declarations`);
  const code = declarations.map(d => d.getText(ast)).join('\n');
  assert.match(code, /resolveCatalogMolecule\(i\)/);
  assert.doesNotMatch(code, /startsWith|infoKey|\.find\(/, `${component}: no inference in identity linking`);
  assert.match(code, component === 'ProductPage.astro' ? /apiPath\(mol\.slug, lang\)/ : /apiPath\(mol\.slug, 'en'\)/);
  const js = ts.transpileModule(code, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  return new Function(parsedName, 'apiPath', 'lang', 'resolveCatalogMolecule', `${js}\nreturn molLinks;`);
}
const forward = rendererForward('ProductPage.astro', 'p');
const medicineForward = rendererForward('MedicinePage.astro', 'p0');
const reverseSource = fs.readFileSync(path.join(data, 'api-products.ts'), 'utf8');
assert.match(reverseSource, /resolveCatalogMolecule\(i\)/);
assert.doesNotMatch(reverseSource, /startsWith|slugify|infoKey/, 'Reverse links must use the same exact resolver');
// Execute MoleculePage's real reverse href and hreflang expressions on native API languages only.
const moleculeSource = fs.readFileSync(path.join(root, 'src/components/MoleculePage.astro'), 'utf8');
const reverseMarkup = moleculeSource.split('\n').find(line => line.includes('{products.map(x =>'));
assert(reverseMarkup, 'MoleculePage reverse markup missing');
const reverseAst = ts.createSourceFile('api-reverse.tsx', reverseMarkup, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
assert.equal(reverseAst.parseDiagnostics.length, 0, 'MoleculePage reverse markup must parse');
const reverseExpressions = new Map();
function collectReverseExpressions(node) {
  if (ts.isJsxAttribute(node) && ['href', 'hreflang'].includes(node.name.getText(reverseAst))) {
    assert(node.initializer && ts.isJsxExpression(node.initializer) && node.initializer.expression);
    reverseExpressions.set(node.name.getText(reverseAst), node.initializer.expression.getText(reverseAst));
  }
  ts.forEachChild(node, collectReverseExpressions);
}
collectReverseExpressions(reverseAst);
assert.deepEqual([...reverseExpressions.keys()].sort(), ['href', 'hreflang']);
const reverseLink = new Function('x', 'L', `return {href: (${reverseExpressions.get('href')}), hreflang: (${reverseExpressions.get('hreflang')})};`);
const byProductSlug = new Map(fdf.map(entry => [fdfSlug(entry), entry]));
assert.equal(fdf.length, 3885, 'Unexpected FDF coverage; review the catalog regression baseline');
assert.equal(byProductSlug.size, fdf.length, 'FDF slugs must be unique');
assert.equal(fixture.associations.length, 81, 'The full audit fixture must remain covered');

// Every presentation belongs to exactly one real canonical page. Grouped pages are English-only.
const canonicalRecords = [
  ...ownEntries.map(entry => ({ slug: fdfSlug(entry), entries: [entry], own: true })),
  ...medicines.map(medicine => ({ ...medicine, own: false })),
];
const canonicalByEntry = new Map();
const canonicalBySlug = new Map();
for (const record of canonicalRecords) {
  assert(!canonicalBySlug.has(record.slug), `Duplicate canonical route ${record.slug}`);
  canonicalBySlug.set(record.slug, record);
  const firstKeys = parseFdf(record.entries[0].name).ingredients.map(slugify);
  for (const entry of record.entries) {
    const slug = fdfSlug(entry);
    assert(byProductSlug.has(slug), `Unknown aggregated presentation ${slug}`);
    assert(!canonicalByEntry.has(slug), `Presentation grouped twice: ${slug}`);
    assert.deepEqual(parseFdf(entry.name).ingredients.map(slugify), firstKeys,
      `Canonical renderer/reverse representative must share exact ingredient identities: ${slug}`);
    canonicalByEntry.set(slug, record);
  }
}
assert.equal(canonicalByEntry.size, fdf.length, 'Aggregation must cover all presentations without omissions');
const productRecord = (entry, record) => {
  if (!record.own) return { slug: record.slug, label: record.title, en: true };
  const p = parseFdf(entry.name);
  const label = `${prettyName(p.ingredient)} ${prettyName(p.form).split(',')[0].toLowerCase()}${p.strength ? ' ' + p.strength.replace(/\bug\b/g, 'µg') : ''}`.replace(/\s+/g, ' ').trim();
  return { slug: record.slug, label };
};
const entries = Object.entries(catalog);
const reversed = Object.fromEntries([...entries].reverse());
const rotated = Object.fromEntries([...entries.slice(537), ...entries.slice(0, 537)]);
let fixtureAssertions = 0;
const fixtureCanonicalRoutes = new Set();
for (const row of fixture.associations) {
  const entry = byProductSlug.get(row.slug);
  assert(entry, `Missing audited FDF ${row.slug}`);
  assert.equal(entry.name, row.product);
  assert(parseFdf(entry.name).ingredients.includes(row.ingredient));
  assert.equal(slugify(row.ingredient), row.exact);
  const previous = entries.find(([key, record]) => record.cid
    && (key === row.key || key.startsWith(`${row.key}-`) || row.key.startsWith(key)))?.[0];
  assert.equal(previous, row.hit, `Fixture must reproduce the audited displacement for ${row.slug}`);
  assert.notEqual(previous, row.exact);
  for (const ordered of [catalog, reversed, rotated]) {
    const hit = resolve(row.ingredient, ordered);
    assert.equal(hit?.slug, row.exact, row.slug);
    assert.equal(hit.name, prettyName(row.ingredient), 'Keep matching exact labels unchanged');
    assert.equal(hit.cas, catalog[row.exact].cas || '');
    fixtureAssertions++;
  }
  for (const render of [forward, medicineForward]) {
    const links = render(parseFdf(entry.name), apiPath, 'en', resolve);
    assert(links.some(link => link.href === `/api/${row.exact}` && link.name === prettyName(row.ingredient)
      && link.cas === (catalog[row.exact].cas || '')), `Forward fixture failed: ${row.slug}`);
  }
  const record = canonicalByEntry.get(row.slug);
  fixtureCanonicalRoutes.add(record.slug);
  const eligible = record.entries.some(fdfHasInfo);
  const reverse = productsForMolecule(row.exact).find(product => product.slug === record.slug);
  assert.equal(!!reverse, eligible, `Canonical reverse fixture eligibility: ${row.slug}`);
  if (reverse) assert.deepEqual(reverse, productRecord(entry, record));
  if (!parseFdf(entry.name).ingredients.some(ingredient => slugify(ingredient) === row.hit)) {
    assert(!productsForMolecule(row.hit).some(product => product.slug === record.slug),
      `Wrong chemical form retained in canonical reverse index: ${row.slug}`);
  }
}

// No aliases are approved: even token-bounded prefixes and same-CAS records cannot infer identity.
const synthetic = {
  atropine: { name: 'ATROPINE', cid: 1, cas: 'base-cas' },
  'atropine-sulfate': { name: 'ATROPINE SULFATE', cid: 2, cas: 'salt-cas' },
  'atropine-sulfate-hydrate': { name: 'ATROPINE SULFATE HYDRATE', cid: 3, cas: 'hydrate-cas' },
  at: { name: 'AT', cid: 4, cas: 'base-cas' },
};
const boundaryCases = [
  ['', synthetic, null],
  ['unknown substance', synthetic, null],
  ['ATROPINE', synthetic, 'atropine'],
  ['  Atropine_SULFATE  ', synthetic, 'atropine-sulfate'],
  ['Átropine sulfate', synthetic, 'atropine-sulfate'],
  ['ATROPINE SULFATE', { atropine: synthetic.atropine }, null],
  ['ATROPINE', { 'atropine-sulfate': synthetic['atropine-sulfate'] }, null],
  ['ATROPINE SULFATE HYDRATE EXTRA', synthetic, null],
  ['ATROPINEX', synthetic, null],
  ['ATROP', synthetic, null],
  ['atropine', { other: { name: 'OTHER', cid: 5, cas: 'base-cas', synonyms: ['atropine'] } }, null],
  ['atropine-sulfate', { ...synthetic, 'atropine-sulfate': { name: 'ATROPINE SULFATE', cid: null } }, null],
  ['atropine-sulfate', { ...synthetic, 'atropine-sulfate': { name: 'ATROPINE SULFATE', cid: 0 } }, null],
  ['atropine-sulfate', { ...synthetic, 'atropine-sulfate': { name: 'ATROPINE SULFATE' } }, null],
  ['constructor', {}, null],
];
for (const [ingredient, records, expected] of boundaryCases) {
  for (const ordered of [records, Object.fromEntries(Object.entries(records).reverse())]) {
    const hit = resolve(ingredient, ordered);
    assert.equal(hit?.slug ?? null, expected, `Boundary case ${ingredient}`);
    for (const render of [forward, medicineForward]) {
      const links = render({ ingredients: [ingredient] }, apiPath, 'en', value => resolve(value, ordered));
      assert.deepEqual(links, hit ? [{ name: hit.name, href: `/api/${hit.slug}`, cas: hit.cas }] : [],
        `Renderer boundary case ${ingredient}`);
    }
  }
}
const renamed = { atropine: { name: 'CATALOG DISPLAY NAME', cid: 1, cas: 'record-cas' } };
const differentName = resolve('atropine', renamed);
assert.deepEqual(differentName, { slug: 'atropine', name: 'Catalog Display Name', cas: 'record-cas' });
for (const render of [forward, medicineForward]) {
  assert.deepEqual(render({ ingredients: ['atropine'] }, apiPath, 'en', value => resolve(value, renamed)),
    [{ name: differentName.name, href: '/api/atropine', cas: differentName.cas }], 'Name and CAS must use the same record');
}
assert.equal(resolve('ATROPINE SULFATE)', synthetic).name, prettyName('ATROPINE SULFATE)'));
assert.equal(resolve('ATROPINE', { atropine: { name: 'ATROPINE', cid: 1 } }).cas, '');

const counts = {
  fdfRecords: fdf.length,
  catalogRecords: entries.length,
  ownCanonicalProducts: ownEntries.length,
  groupedEnglishMedicines: medicines.length,
  canonicalPages: canonicalRecords.length,
  auditFixtureAssociations: fixture.associations.length,
  auditFixtureCanonicalPages: fixtureCanonicalRoutes.size,
  auditFixtureAssertionsAcrossCatalogOrders: fixtureAssertions,
  boundaryCases: boundaryCases.length,
  ingredientAssociations: 0,
  exactEligibleAssociations: 0,
  exactCidIneligibleAssociations: 0,
  noExactIdentityAssociations: 0,
  productsWithInformation: 0,
  productsWithForwardLinks: 0,
  forwardLinks: 0,
  medicineRendererPresentationChecks: 0,
  medicineRendererCanonicalChecks: 0,
  reverseProductAssociations: 0,
  reverseOwnProductAssociations: 0,
  reverseEnglishMedicineAssociations: 0,
  reverseMoleculesWithProducts: 0,
  legacyPrefixOnlyAssociationsRemoved: 0,
  legacyWrongExactAssociationsCorrected: 0,
  legacyCidNullFallbackAssociationsRemoved: 0,
  orderIndependenceAssociationsChecked: 0,
  localizedForwardRecordsChecked: 0,
  ownFdfLanguageRoutesChecked: 0,
  englishApiFallbackRecordsChecked: 0,
  localizedCanonicalReverseRoutesChecked: 0,
  reversePermutationCatalogsChecked: 0,
  reversePermutationInheritedTitleVariants: 0,
  parityRecordsChecked: 0,
  parityFailures: 0,
};
const expectedReverse = new Map();
const nullCatalogRecords = entries.filter(([, record]) => !record.cid);
for (const [key, record] of nullCatalogRecords) {
  for (const ordered of [catalog, reversed, rotated]) {
    assert.equal(resolve(record.name, ordered), null, `CID-null catalog record must not fall back: ${key}`);
  }
}
for (const entry of fdf) {
  const parsed = parseFdf(entry.name);
  const productSlug = fdfSlug(entry);
  const record = canonicalByEntry.get(productSlug);
  const hasInfo = fdfHasInfo(entry);
  if (hasInfo) counts.productsWithInformation++;
  const expectedLinks = [];
  const slugs = new Set();
  for (const ingredient of parsed.ingredients) {
    counts.ingredientAssociations++;
    const key = slugify(ingredient);
    const exact = Object.hasOwn(catalog, key) ? catalog[key] : undefined;
    const expectedSlug = exact?.cid ? key : null;
    const hit = resolve(ingredient);
    assert.equal(hit?.slug ?? null, expectedSlug, `Exact-only oracle: ${productSlug} / ${ingredient}`);
    for (const ordered of [reversed, rotated]) {
      assert.deepEqual(resolve(ingredient, ordered), hit, `Catalog order: ${productSlug} / ${ingredient}`);
    }
    counts.orderIndependenceAssociationsChecked++;
    if (exact?.cid) {
      counts.exactEligibleAssociations++;
      assert.equal(slugify(exact.name), key, 'Catalog display name and identity must normalize together');
      expectedLinks.push({ name: prettyName(ingredient), href: `/api/${key}`, cas: exact.cas || '' });
      slugs.add(key);
    } else if (exact) counts.exactCidIneligibleAssociations++;
    else counts.noExactIdentityAssociations++;
    const oldHit = entries.find(([slug, molecule]) => molecule.cid
      && (slug === key || slug.startsWith(`${key}-`) || key.startsWith(slug)))?.[0];
    if (oldHit && !exact) counts.legacyPrefixOnlyAssociationsRemoved++;
    if (oldHit && exact?.cid && oldHit !== key) counts.legacyWrongExactAssociationsCorrected++;
    if (oldHit && exact && !exact.cid) counts.legacyCidNullFallbackAssociationsRemoved++;
  }
  const actualLinks = forward(parsed, apiPath, 'en', resolve);
  assert.deepEqual(actualLinks, expectedLinks, `ProductPage name/CAS identity: ${productSlug}`);
  assert.deepEqual(medicineForward(parsed, apiPath, 'en', resolve), expectedLinks, `MedicinePage name/CAS identity: ${productSlug}`);
  counts.medicineRendererPresentationChecks++;
  counts.forwardLinks += actualLinks.length;
  if (actualLinks.length) counts.productsWithForwardLinks++;
  for (const locale of fdfLanguages) {
    // The expected identity still comes from independent whole-key equality, not the routing helper.
    const expectedLocalized = expectedLinks.map(link => ({ ...link, href: locale === 'zh' ? `/zh${link.href}` : link.href }));
    assert.deepEqual(forward(parsed, apiPath, locale, resolve), expectedLocalized, `${locale}: ProductPage exact API destination ${productSlug}`);
    counts.localizedForwardRecordsChecked++;
    if (record.own) counts.ownFdfLanguageRoutesChecked++;
    if (['fa', 'tr', 'ru'].includes(locale)) counts.englishApiFallbackRecordsChecked++;
  }
  // Independent oracle: union all eligible source presentations onto their canonical page.
  // This intentionally does not copy api-products' representative-entry selection.
  if (hasInfo) for (const slug of slugs) {
    const products = expectedReverse.get(slug) || new Map();
    products.set(record.slug, productRecord(entry, record));
    expectedReverse.set(slug, products);
  }
  counts.parityRecordsChecked++;
}
assert.equal(counts.ingredientAssociations, 4441, 'All 4441 source ingredient associations must stay covered');
for (const medicine of medicines) {
  const sorted = [...medicine.entries].sort((a, b) => {
    const p = parseFdf(a.name), q = parseFdf(b.name);
    return prettyName(p.form).localeCompare(prettyName(q.form))
      || prettyName(p.route).localeCompare(prettyName(q.route))
      || (parseFloat(p.strength) || 0) - (parseFloat(q.strength) || 0);
  });
  assert.deepEqual(medicineForward(parseFdf(sorted[0].name), apiPath, 'en', resolve),
    forward(parseFdf(medicine.entries[0].name), apiPath, 'en', resolve), `Grouped renderer representative: ${medicine.slug}`);
  counts.medicineRendererCanonicalChecks++;
}
const bySlug = products => [...products].sort((a, b) => a.slug.localeCompare(b.slug));
for (const [moleculeSlug] of entries) {
  const products = productsForMolecule(moleculeSlug);
  assert.equal(new Set(products.map(p => p.slug)).size, products.length, `Duplicate reverse product for ${moleculeSlug}`);
  assert.deepEqual(bySlug(products), bySlug([...(expectedReverse.get(moleculeSlug)?.values() || [])]),
    `Canonical reverse parity (slug, label, en): ${moleculeSlug}`);
  assert.deepEqual(products.map(p => p.label), [...products.map(p => p.label)].sort((a, b) => a.localeCompare(b)));
  if (products.length) counts.reverseMoleculesWithProducts++;
  counts.reverseProductAssociations += products.length;
  for (const product of products) {
    const record = canonicalBySlug.get(product.slug);
    assert(record, `Reverse link must target a canonical page: ${product.slug}`);
    assert.equal(product.en, record.own ? undefined : true, `English-only reverse flag: ${product.slug}`);
    if (record.own) counts.reverseOwnProductAssociations++; else counts.reverseEnglishMedicineAssociations++;
    for (const locale of apiLanguages) {
      const actual = reverseLink(product, value => localePath(value, locale));
      assert.deepEqual(actual, {
        href: `${record.own && locale === 'zh' ? '/zh' : ''}/fdf/${record.slug}`,
        hreflang: record.own ? undefined : 'en',
      }, `Native ${locale} API reverse href/hreflang: ${product.slug}`);
      counts.localizedCanonicalReverseRoutesChecked++;
    }
  }
}
assert.deepEqual(productsForMolecule('unknown-substance'), []);
assert.equal(counts.reverseProductAssociations, 852, 'Keep every canonical reverse association');
assert.equal(counts.localizedCanonicalReverseRoutesChecked, 1704, '852 associations on two native API languages, not five fictional API pages');
assert.equal(counts.ownFdfLanguageRoutesChecked, ownEntries.length * 5, 'Every own FDF route must use actual apiPath in all five languages');

// Rebuild the real aggregation/index with two reordered catalogs AND presentation arrays.
for (const [orderedCatalog, orderedFdf] of [
  [reversed, [...fdf].reverse()],
  [rotated, [...fdf.slice(537), ...fdf.slice(0, 537)]],
]) {
  const alternateLoad = moduleLoader(new Map([
    [path.join(data, 'molecules.json'), orderedCatalog],
    [path.join(data, 'fdf.json'), orderedFdf],
  ]));
  const alternateReverse = alternateLoad(path.join(data, 'api-products.ts')).productsForMolecule;
  const alternateTitles = new Map(alternateLoad(path.join(data, 'medicines.ts')).medicines.map(m => [m.slug, m.title]));
  for (const [moleculeSlug] of entries) {
    const actual = bySlug(alternateReverse(moleculeSlug));
    const expected = bySlug(productsForMolecule(moleculeSlug)).map(product => {
      // Upstream intentionally takes m.title from the first source presentation.
      // Reordering FDF may change spelling, but never membership or English-only routing.
      const label = product.en ? alternateTitles.get(product.slug) : product.label;
      assert(label, `Reordered aggregation lost title for ${product.slug}`);
      if (label !== product.label) counts.reversePermutationInheritedTitleVariants++;
      return { ...product, label };
    });
    assert.deepEqual(actual, expected, `Canonical reverse order independence (identity, en, upstream title): ${moleculeSlug}`);
  }
  counts.reversePermutationCatalogsChecked++;
}

const result = {
  status: 'passed',
  node: process.version,
  command: 'node scripts/check-catalog-resolver.mjs',
  fixtureSha256: createHash('sha256').update(fs.readFileSync(fixturePath)).digest('hex'),
  counts: { ...counts, exactCidIneligibleCatalogRecordsChecked: nullCatalogRecords.length },
  fallbackPolicy: {
    identity: 'Exact whole-key equality using the existing fdf-parse.slugify only.',
    aliases: [],
    fallback: 'None: no prefix, token-bounded prefix, synonym, CAS, parent/salt, hydrate, or clinical-equivalence inference.',
    cid: 'Preserve truthy-CID link eligibility; an exact record without a CID returns no link and never falls through.',
    display: 'Both renderers use name and CAS from the same resolved record; preserve prettyName(ingredient) for an identical normalized name.',
    reverseEligibility: 'Own entries keep presentation routes; other medicines aggregate eligible presentations onto m.slug with m.title and en:true. No-information canonical pages stay out of the reverse index.',
    apiLanguages,
    forwardRouting: 'Execute actual apiPath: zh -> /zh/api/slug; en/fa/tr/ru -> /api/slug. Preserve apiHreflang en for fa/tr/ru.',
    reverseRouting: 'Execute MoleculePage href/hreflang only on native en/zh API pages: own entries follow the API language; grouped medicines remain English with en:true.',
  },
  fullBuildRun: false,
};
if (args.length) {
  assert(path.isAbsolute(args[1]), 'Evidence path must be absolute');
  fs.mkdirSync(path.dirname(args[1]), { recursive: true });
  fs.writeFileSync(args[1], `${JSON.stringify(result, null, 2)}\n`);
}
console.log(JSON.stringify(result, null, 2));
