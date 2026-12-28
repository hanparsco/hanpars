#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'src/data/label-sections.ts'), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { labelSectionText } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const cases = [
  ['acitretin', 'pregnancy'],
  ['bisoprolol + hydrochlorothiazide', 'pregnancy'],
  ['bisoprolol + hydrochlorothiazide', 'storage'],
  ['dextromethorphan + guaifenesin', 'warnings'],
  ['echothiophate iodide', 'dosage'],
  ['mefloquine', 'pregnancy'],
];
const rejected = [
  ['pregnancy', 'Pregnancy:'], ['pregnancy', 'Pregnancy'],
  ['pregnancy', 'بارداری:'], ['pregnancy', 'Gebelik:'],
  ['pregnancy', 'Беременность:'], ['pregnancy', '妊娠：'],
  ['warnings', 'Warnings'], ['warnings', 'هشدارها'],
  ['warnings', 'Uyarılar'], ['warnings', '警告'],
  ['dosage', 'DOSAGE AND ADMINISTRATION'], ['dosage', 'دوز و نحوهٔ مصرف'],
  ['dosage', 'Pozoloji ve uygulama şekli'], ['dosage', '用法用量'],
  ['storage', 'Manufactured for: Teva Pharmaceuticals Parsippany, NJ 07054 BFHCTZ-005 Rev. 08/2026'],
  ['warnings', 'Предупреждения:'], ['warnings', 'Warnings and precautions:'],
  ['storage', 'Storage and handling:'], ['pregnancy', ' \n Pregnancy:  '],
];
assert.equal(rejected.length, 19, 'Keep all extraction-artifact regression cases');
for (const [field, value] of rejected) assert.equal(labelSectionText(field, value), '', `${field}: ${value}`);
assert.equal(labelSectionText('pregnancy', undefined), '');
const preserved = '  Store at 20° to 25°C. Manufactured for: Example.  ';
assert.equal(labelSectionText('storage', preserved), preserved, 'valid text must remain byte-identical');

// Execute ProductPage's actual localized-fallback and applicability declarations.
const product = fs.readFileSync(path.join(root, 'src/components/ProductPage.astro'), 'utf8');
const medicine = fs.readFileSync(path.join(root, 'src/components/MedicinePage.astro'), 'utf8');
for (const [name, text] of [['ProductPage', product], ['MedicinePage', medicine]]) {
  assert.match(text, /import\s*\{\s*labelSectionText\s*\}\s*from\s*['"]\.\.\/data\/label-sections['"]/, `${name}: shared guard import`);
}
const ast = ts.createSourceFile('ProductPage.ts', product.split('---')[1], ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const declarations = ast.statements.filter(statement => ts.isVariableStatement(statement)
  && statement.declarationList.declarations.some(d => ts.isIdentifier(d.name) && ['T', 'none', 'sec'].includes(d.name.text)));
assert.equal(declarations.length, 3, 'ProductPage fallback/section declarations must remain testable');
const productCode = ts.transpileModule(declarations.map(d => d.getText(ast)).join('\n'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const productSections = new Function('fa', 'main', 'formFits', 'labelSectionText', `${productCode}\nreturn sec;`);
const fields = ['boxed', 'moa', 'indications', 'dosage', 'contraindications', 'warnings', 'pregnancy', 'storage'];
for (const field of fields) {
  assert(product.includes(`sec.${field}.text &&`), `ProductPage: ${field} must render only a guarded body`);
}
assert(product.includes('const formFits = isEditorial || labelFormFits(main, p);'), 'ProductPage: preserve form applicability');

// Execute MedicinePage's actual SEC callback pre-render statements, including its dose-row gate.
const callbackStart = medicine.indexOf('SEC.map(([k, icon, h]) => {');
assert(callbackStart >= 0, 'MedicinePage section callback missing');
const callbackBody = medicine.slice(callbackStart + 'SEC.map(([k, icon, h]) => {'.length);
const callbackEnd = callbackBody.indexOf('return <section');
assert(callbackEnd >= 0, 'MedicinePage guarded section return missing');
const medicineGuard = callbackBody.slice(0, callbackEnd);
assert.match(medicineGuard, /const text = labelSectionText\(k, x\[k\]\);/);
assert.match(medicineGuard, /if \(!text \|\| \(limited && !dose\.length\)\) return null;/);
assert(medicine.includes('<p>{text}</p>'), 'MedicinePage: guarded text must be used for the body');
assert.doesNotMatch(medicine, /<p>\{x\[k\]\}<\/p>/, 'MedicinePage: unguarded label body');
const guardCode = ts.transpileModule(medicineGuard, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const medicineSection = new Function('k', 'x', 'dose', 'labelSectionText', `${guardCode}\nreturn text;`);
assert.match(medicine, /\{labelSectionText\('boxed', x\.boxed\) && <div class="prod-boxed">/);
assert(medicine.includes("<p>{labelSectionText('boxed', x.boxed)}</p>"), 'MedicinePage: boxed body must also be guarded');
assert(medicine.includes('const labelRows = rows.filter(r => labelUsable(key, label, r.p));'), 'MedicinePage: preserve route/exclusion filtering');
assert(medicine.includes('const restRows = rows.filter(r => !labelRows.includes(r));'), 'MedicinePage: preserve editorial applicability');
assert(medicine.includes('const doseRows = labelRows.filter(r => labelFormFits(label, r.p));'), 'MedicinePage: preserve dosage/storage form filtering');
let rendererRejectedArtifactChecks = 0, rendererValidTextChecks = 0;
for (const [field, value] of rejected) {
  assert.equal(productSections({}, { [field]: value }, true, labelSectionText)[field].text, '', `ProductPage English artifact: ${field}`);
  const fallback = productSections({ [field]: value }, { [field]: preserved }, true, labelSectionText)[field];
  assert.deepEqual(fallback, { text: preserved, fa: false }, `ProductPage must fall back from localized artifact: ${field}`);
  assert.equal(medicineSection(field, { [field]: value }, [{}], labelSectionText), null, `MedicinePage artifact: ${field}`);
  rendererRejectedArtifactChecks += 3;
}
for (const field of fields) {
  assert.equal(productSections({}, { [field]: preserved }, true, labelSectionText)[field].text, preserved);
  assert.deepEqual(productSections({ [field]: preserved }, { [field]: 'English fallback.' }, true, labelSectionText)[field],
    { text: preserved, fa: true });
  assert.equal(medicineSection(field, { [field]: preserved }, [{}], labelSectionText), preserved);
  rendererValidTextChecks += 3;
  const limited = field === 'dosage' || field === 'storage';
  assert.equal(productSections({}, { [field]: preserved }, false, labelSectionText)[field].text, limited ? '' : preserved);
  assert.equal(medicineSection(field, { [field]: preserved }, [], labelSectionText), limited ? null : preserved);
}
const english = read('src/data/fdf-info.json');
const provenance = read('src/data/fdf-info-corrections.json');
assert.equal(provenance.records.length, cases.length);
let localizedFallbacks = 0;
for (const [key, field] of cases) {
  const value = english[key]?.[field];
  assert.ok(value && labelSectionText(field, value) === value && value.length > 35, `${key}.${field} must contain source-verified body text`);
  const record = provenance.records.find(r => r.key === key && r.field === field);
  assert.ok(record, `${key}.${field}: missing reviewed-source provenance`);
  assert.equal(record.setId, english[key].setId);
  assert.equal(record.effective, english[key].effective);
  assert.equal(record.sha256, createHash('sha256').update(value).digest('hex'), `${key}.${field}: source correction changed without updating its reviewed provenance`);
  assert.equal(productSections({}, { [field]: value }, true, labelSectionText)[field].text, value);
  assert.equal(medicineSection(field, { [field]: value }, [{}], labelSectionText), value);
}
for (const lang of ['fa', 'tr', 'ru', 'zh']) {
  const localized = read(`src/data/fdf-info.${lang}.json`);
  for (const [key, field] of cases) {
    const value = localized[key]?.[field];
    if (value) {
      assert.equal(labelSectionText(field, value), value, `${lang}:${key}.${field}: translated extraction artifact`);
    } else {
      assert.ok(labelSectionText(field, english[key][field]));
      localizedFallbacks++;
    }
  }
}
console.log(JSON.stringify({
  status: 'PASS', correctedSourceFields: cases.length, localizedFallbackCases: localizedFallbacks,
  reviewedSourceHashes: cases.length, artifactFixtures: rejected.length,
  renderersChecked: 2, rendererRejectedArtifactChecks, rendererValidTextChecks,
  routeAndFormApplicabilityPreserved: true, validTextPreserved: true,
}, null, 2));
