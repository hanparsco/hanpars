#!/usr/bin/env node
/** CATALOG-02: run with Node 22 and the project's existing TypeScript dependency. */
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

// Execute the actual TS modules, including JSON imports, without installing a TS runner.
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

// Exercise ProductPage's real declarations, not a separately implemented forward matcher.
const productSource = fs.readFileSync(path.join(root, 'src/components/ProductPage.astro'), 'utf8');
assert.match(productSource, /import\s*\{\s*resolveCatalogMolecule\s*\}\s*from\s*['"]\.\.\/data\/molecule-resolver['"]/);
const frontmatter = productSource.split('---')[1];
const ast = ts.createSourceFile('ProductPage.ts', frontmatter, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const declarations = ast.statements.filter(statement => ts.isVariableStatement(statement)
  && statement.declarationList.declarations.some(d => ts.isIdentifier(d.name) && ['mols', 'molLinks'].includes(d.name.text)));
assert.equal(declarations.length, 2, 'Expected ProductPage mols and molLinks declarations');
const forwardCode = ts.transpileModule(declarations.map(d => d.getText(ast)).join('\n'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const forward = new Function('p', 'L', 'resolveCatalogMolecule', `${forwardCode}\nreturn molLinks;`);
const identityPath = value => value;
const byProductSlug = new Map(fdf.map(entry => [fdfSlug(entry), entry]));
assert.equal(fdf.length, 3885, 'Unexpected FDF coverage; review the catalog regression baseline');
assert.equal(byProductSlug.size, fdf.length, 'FDF slugs must be unique');
assert.equal(fixture.associations.length, 81, 'The full audit fixture must remain covered');

const entries = Object.entries(catalog);
const reversed = Object.fromEntries([...entries].reverse());
const rotated = Object.fromEntries([...entries.slice(537), ...entries.slice(0, 537)]);
let fixtureAssertions = 0;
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
  const links = forward(parseFdf(entry.name), identityPath, resolve);
  assert(links.some(link => link.href === `/api/${row.exact}` && link.name === prettyName(row.ingredient)
    && link.cas === (catalog[row.exact].cas || '')), `Forward fixture failed: ${row.slug}`);
  assert.equal(productsForMolecule(row.exact).some(product => product.slug === row.slug), fdfHasInfo(entry));
  if (!parseFdf(entry.name).ingredients.some(ingredient => slugify(ingredient) === row.hit)) {
    assert(!productsForMolecule(row.hit).some(product => product.slug === row.slug),
      `Wrong chemical form retained in reverse index: ${row.slug}`);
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
    assert.equal(resolve(ingredient, ordered)?.slug ?? null, expected, `Boundary case ${ingredient}`);
  }
}
const differentName = resolve('atropine', { atropine: { name: 'CATALOG DISPLAY NAME', cid: 1, cas: 'record-cas' } });
assert.deepEqual(differentName, { slug: 'atropine', name: 'Catalog Display Name', cas: 'record-cas' });
assert.equal(resolve('ATROPINE SULFATE)', synthetic).name, prettyName('ATROPINE SULFATE)'));
assert.equal(resolve('ATROPINE', { atropine: { name: 'ATROPINE', cid: 1 } }).cas, '');

const counts = {
  fdfRecords: fdf.length,
  catalogRecords: entries.length,
  auditFixtureAssociations: fixture.associations.length,
  auditFixtureAssertionsAcrossCatalogOrders: fixtureAssertions,
  boundaryCases: boundaryCases.length,
  ingredientAssociations: 0,
  exactEligibleAssociations: 0,
  exactCidIneligibleAssociations: 0,
  noExactIdentityAssociations: 0,
  productsWithInformation: 0,
  productsWithForwardLinks: 0,
  forwardLinks: 0,
  reverseProductAssociations: 0,
  reverseMoleculesWithProducts: 0,
  legacyPrefixOnlyAssociationsRemoved: 0,
  legacyWrongExactAssociationsCorrected: 0,
  legacyCidNullFallbackAssociationsRemoved: 0,
  orderIndependenceAssociationsChecked: 0,
  localizedForwardRecordsChecked: 0,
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
    const oldHit = entries.find(([slug, record]) => record.cid
      && (slug === key || slug.startsWith(`${key}-`) || key.startsWith(slug)))?.[0];
    if (oldHit && !exact) counts.legacyPrefixOnlyAssociationsRemoved++;
    if (oldHit && exact?.cid && oldHit !== key) counts.legacyWrongExactAssociationsCorrected++;
    if (oldHit && exact && !exact.cid) counts.legacyCidNullFallbackAssociationsRemoved++;
  }
  const actualLinks = forward(parsed, identityPath, resolve);
  assert.deepEqual(actualLinks, expectedLinks, `ProductPage name/CAS identity: ${productSlug}`);
  counts.forwardLinks += actualLinks.length;
  if (actualLinks.length) counts.productsWithForwardLinks++;
  for (const locale of ['en', 'fa', 'zh', 'tr', 'ru']) {
    const L = value => locale === 'en' ? value : `/${locale}${value}`;
    assert.deepEqual(forward(parsed, L, resolve), expectedLinks.map(link => ({ ...link, href: L(link.href) })));
    counts.localizedForwardRecordsChecked++;
  }
  if (hasInfo) for (const slug of slugs) {
    const products = expectedReverse.get(slug) || new Set();
    products.add(productSlug);
    expectedReverse.set(slug, products);
  }
  counts.parityRecordsChecked++;
}

for (const [moleculeSlug] of entries) {
  const products = productsForMolecule(moleculeSlug);
  const actual = products.map(product => product.slug).sort();
  assert.equal(new Set(actual).size, actual.length, `Duplicate reverse product for ${moleculeSlug}`);
  assert.deepEqual(actual, [...(expectedReverse.get(moleculeSlug) || [])].sort(), `Reverse parity: ${moleculeSlug}`);
  assert.deepEqual(products.map(p => p.label), [...products.map(p => p.label)].sort((a, b) => a.localeCompare(b)));
  if (products.length) counts.reverseMoleculesWithProducts++;
  counts.reverseProductAssociations += products.length;
}
assert.deepEqual(productsForMolecule('unknown-substance'), []);

// Rebuild the real reverse index with reordered catalog and FDF objects as well.
const alternateLoad = moduleLoader(new Map([
  [path.join(data, 'molecules.json'), reversed],
  [path.join(data, 'fdf.json'), [...fdf].reverse()],
]));
const alternateReverse = alternateLoad(path.join(data, 'api-products.ts')).productsForMolecule;
for (const [moleculeSlug] of entries) {
  assert.deepEqual(alternateReverse(moleculeSlug).map(p => p.slug).sort(),
    productsForMolecule(moleculeSlug).map(p => p.slug).sort(), `Reverse order independence: ${moleculeSlug}`);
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
    cid: 'Preserve existing truthy-CID link eligibility; an exact record without a CID returns no link and never falls through.',
    display: 'Name and CAS come from the same resolved record; preserve prettyName(ingredient) when its normalized name matches that record.',
    reverseEligibility: 'Preserve fdfHasInfo filtering: full forward/reverse parity is checked for eligible products, and no-info products stay out of the reverse index.',
  },
  fullBuildRun: false,
};
if (args.length) {
  assert(path.isAbsolute(args[1]), 'Evidence path must be absolute');
  fs.mkdirSync(path.dirname(args[1]), { recursive: true });
  fs.writeFileSync(args[1], `${JSON.stringify(result, null, 2)}\n`);
}
console.log(JSON.stringify(result, null, 2));
