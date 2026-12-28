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
];
for (const [field, value] of rejected) assert.equal(labelSectionText(field, value), '', `${field}: ${value}`);
assert.equal(labelSectionText('pregnancy', undefined), '');
const preserved = '  Store at 20° to 25°C. Manufactured for: Example.  ';
assert.equal(labelSectionText('storage', preserved), preserved, 'valid text must remain byte-identical');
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
console.log(JSON.stringify({ status: 'PASS', correctedSourceFields: cases.length, localizedFallbackCases: localizedFallbacks, reviewedSourceHashes: cases.length, artifactFixtures: rejected.length, validTextPreserved: true }));
