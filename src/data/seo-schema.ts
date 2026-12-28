import { parseFdf, infoKey, prettyName, labelUsable } from './fdf-parse';
import editorialAll from './fdf-editorial.json';
import labelInfo from './fdf-info.json';
import { infoL } from './locale-info';
import { medicineName, type Medicine } from './medicines';
import { formL, locName } from './locale';
import { hreflangOf, type Lang } from '../i18n';
export const faName = (en: string) => locName('fa', en).trim();

// cut at the last space or Chinese punctuation before n (Chinese text has no spaces, so a space-only cut lost most of it)
const clip = (s: string, n: number) => { const t = s.replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const head = t.slice(0, n); const cut = Math.max(head.lastIndexOf(' '), ...['，', '。', '；', '、', '：'].map(ch => head.lastIndexOf(ch))); return (cut > n * .6 ? t.slice(0, cut) : head).replace(/[，、：；,\s]+$/, '') + '…'; };


/** Title, description and schema of a medicine's page (one page per medicine and language). */
export function medicineSeo(m: Medicine, lang: Lang) {
  const info = labelInfo as Record<string, any>, ed = editorialAll as Record<string, any>;
  const p = parseFdf(m.entries[0].name);
  const key = p.ingredients.length > 1 ? p.ingredients.map(i => infoKey(i)).sort().join(' + ') : infoKey(p.ingredient);
  const usable = m.entries.some(e => labelUsable(key, info[key], parseFdf(e.name)));
  const en = usable ? info[key] : ed[key]?.en;
  const loc = lang === 'en' ? null : usable ? (infoL[lang] as Record<string, any>)[key] : ed[key]?.[lang];
  const nameL = lang === 'en' ? '' : medicineName(m, lang);
  const nm = nameL || m.title;
  const parsed = m.entries.map(e => parseFdf(e.name));
  const forms = [...new Set(parsed.map(q => (lang === 'en' ? prettyName(q.form).split(',')[0] : formL[lang](q.form, q.route) || prettyName(q.form).split(',')[0])).filter(Boolean))];
  const pick = (c: string[]) => c.filter(Boolean).find(x => x.length <= 65) || c[c.length - 1];
  const both = nameL && nameL.toLowerCase() !== m.title.toLowerCase();
  const n = m.entries.length;
  const st = n === 1 && p.strength ? ' ' + p.strength.replace(/\bug\b/g, 'µg') : '';
  const ind = String(loc?.indications || en?.indications || '').replace(/^\s*(موارد مصرف|适应症(?:[与和及]用法(?:用量)?)?|Endikasyonlar(?: ve kullanım)?|Показания(?: к применению)?|Indications(?: and usage)?)\s*[:：]\s*/i, '');
  const title = lang === 'zh' ? pick([both ? `${nm}（${m.title}）| 伊朗供应 | 汉帕斯` : '', `${nm} | 伊朗供应 | 汉帕斯`, nm])
    : lang === 'ru' ? pick([both ? `${nm} (${m.title}) | Поставки в Иран | Hanpars` : '', `${nm} | Поставки в Иран | Hanpars`, `${nm} | Hanpars`, nm])
    : lang === 'tr' ? pick([both ? `${nm} (${m.title}) | İran tedarikçisi | Hanpars` : '', `${nm} | İran tedarikçisi | Hanpars`, `${nm} | Hanpars`, nm])
    : lang === 'fa' ? pick([ind ? `${nm}: موارد مصرف، دوز و هشدارها | هانیا پرسان دارو` : '', `${nm} | هانیا پرسان دارو`, nm])
    : pick([`${m.title} ${forms.slice(0, 2).join(' & ').toLowerCase()} | Supplier in Iran | Hanpars`, `${m.title} | Supplier in Iran | Hanpars`, `${m.title} | Hanpars`, m.title]);
  const f3 = forms.slice(0, 3);
  const nb = both ? (lang === 'zh' ? `${nm}（${m.title}）` : `${nm} (${m.title})`) : nm;
  const description = lang === 'zh' ? clip(`${nb}：${f3.join('、')}${st}，共 ${n} 种规格。汉帕斯负责该药品在伊朗的采购、进口与注册。${ind ? '适应症：' + ind : ''}`, 150)
    : lang === 'ru' ? clip(`${nb}: ${f3.join(', ')}${st}. Поставки и импорт в Иран: Hanpars. ${ind ? 'Показания: ' + ind : ''}`, 158)
    : lang === 'tr' ? clip(`${nb}: ${f3.join(', ')}${st}. İran’da tedarik ve ithalat: Hanpars. ${ind ? 'Endikasyonlar: ' + ind : ''}`, 158)
    : lang === 'fa' ? clip(ind ? `موارد مصرف ${nb}، ${f3.join('، ')}: ${ind}` : `${nb}، ${f3.join('، ')}. تأمین و واردات توسط هانیا پرسان دارو.`, 158)
    : clip(`${m.title} (${f3.join(', ').toLowerCase()}${n > 1 ? `, ${n} presentations` : st}): sourcing and import into Iran by Hanpars. ${ind ? 'Indications: ' + ind : ''}`, 158);
  const alt = [...new Set(lang === 'en' ? (['fa', 'zh', 'tr', 'ru'] as Lang[]).map(l => medicineName(m, l)).filter(Boolean) : both ? [m.title] : [])];
  // Not typed as Drug/Product: Google then demands a price, ratings and reviews, and Hanpars publishes no prices.
  const schema = {
    '@context': 'https://schema.org', '@type': 'MedicalWebPage', name: nm, inLanguage: hreflangOf[lang], description: ind ? clip(ind, 300) : undefined,
    publisher: { '@id': 'https://hanpars.com/#organization' },
    about: { '@type': 'MedicalEntity', additionalType: 'https://schema.org/Drug', name: nm, ...(alt.length ? { alternateName: alt } : {}),
      code: m.entries.map(e => ({ '@type': 'MedicalCode', codeValue: e.code, codingSystem: 'Iran drug list' })) },
    mentions: p.ingredients.map(i => ({ '@type': 'ChemicalSubstance', name: prettyName(i) })),
  };
  return { title, description, schema, name: m.title, nameL, keywords: [nm, ...alt, 'Hanpars'].join(', ') };
}

export function moleculeSeo(slug: string, mol: any, lang: Lang, faDesc: string) {
  const pretty = (n: string) => /[a-z]/.test(n) ? n : n.charAt(0) + n.slice(1).toLowerCase().replace(/\bhcl\b/g, 'HCl');
  const name = pretty(mol.name);
  const nameFa = ((lang === 'tr' || lang === 'ru') ? ((x: string) => x.charAt(0).toLocaleUpperCase(lang) + x.slice(1)) : (x: string) => x)(locName(lang, name).trim() || locName(lang, mol.name).trim());
  const pick = (c: string[]) => c.find(x => x.length <= 65) || c[c.length - 1];
  const cas = mol.cas ? ` CAS ${mol.cas}` : '';
  const title = lang === 'zh'
    ? pick([nameFa ? `${nameFa}原料药（${name}）${cas} | 生产厂家与供应商 | 出口伊朗 | 汉帕斯` : '', nameFa ? `${nameFa}原料药（${name}）${cas} | 生产厂家与供应商 | 汉帕斯` : '', nameFa ? `${nameFa}原料药（${name}）${cas} | 汉帕斯` : '', `${nameFa || name}原料药${cas} | 汉帕斯`, `${nameFa || name}${cas}`].filter(Boolean))
    : lang === 'ru'
    ? pick([nameFa && nameFa.toLowerCase() !== name.toLowerCase() ? `${nameFa} (${name})${cas} | Субстанция | Hanpars` : '', nameFa && nameFa.toLowerCase() !== name.toLowerCase() ? `${nameFa} (${name})${cas} | Hanpars` : '', `${nameFa || name}${cas} | Поставки субстанции | Hanpars`, `${nameFa || name}${cas} | Hanpars`, `${nameFa || name}${cas}`].filter(Boolean))
    : lang === 'tr'
    ? pick([nameFa && nameFa.toLowerCase() !== name.toLowerCase() ? `${nameFa} (${name})${cas} | Hanpars` : '', `${nameFa || name}${cas} | Etkin madde tedariki | Hanpars`, `${nameFa || name}${cas} | Hanpars`, `${nameFa || name}${cas}`].filter(Boolean))
    : lang === 'fa'
    ? pick([nameFa ? `${nameFa} (${name})${cas} | تأمین API | هانیا پرسان دارو` : '', nameFa ? `${nameFa} (${name})${cas} | تأمین API` : '', `${nameFa || name}${cas} | مادهٔ مؤثره | هانیا پرسان دارو`, `${nameFa || name}${cas} | تأمین API`, `${nameFa || name}${cas}`].filter(Boolean))
    : pick([`${name} API${cas ? ' (' + cas.trim() + ')' : ''} | Manufacturers & suppliers for Iran | Hanpars`, `${name} API${cas ? ' (' + cas.trim() + ')' : ''} | Suppliers for Iran | Hanpars`, `${name} API${cas ? ' (' + cas.trim() + ')' : ''} | Supplier | Hanpars`, `${name} API | Supplier | Hanpars`, `${name} API${cas ? ' (' + cas.trim() + ')' : ''}`]);
  const keywords = lang === 'zh'
    ? [nameFa, name, mol.cas, `${nameFa || name}原料药`, `${nameFa || name}原料药供应商`, `${nameFa || name} CAS ${mol.cas || ''}`.trim(), `${nameFa || name}出口伊朗`, '原料药出口伊朗', '汉帕斯'].filter(Boolean).join('，')
    : lang === 'ru'
    ? [nameFa, name, mol.cas, `${nameFa || name} субстанция`, `${nameFa || name} поставщик`, `${nameFa || name} CAS ${mol.cas || ''}`.trim(), 'экспорт субстанций в Иран', 'Hanpars'].filter(Boolean).join(', ')
    : lang === 'tr'
    ? [nameFa, name, mol.cas, `${nameFa || name} etkin madde`, `${nameFa || name} tedarikçisi`, `${nameFa || name} CAS ${mol.cas || ''}`.trim(), 'İran’a hammadde ihracatı', 'Hanpars'].filter(Boolean).join(', ')
    : lang === 'fa'
    ? [nameFa, name, mol.cas, `خرید ${nameFa || name}`, `قیمت ${nameFa || name}`, `ماده اولیه ${nameFa || name}`, `پودر ${nameFa || name}`, `API ${name}`, `${name} powder`, `واردات ${nameFa || name}`, `مادهٔ مؤثرهٔ ${nameFa || name}`, `${nameFa || name} CAS`, 'مواد اولیه دارویی', 'واردات مواد اولیه', 'تأمین API', 'هانیا پرسان دارو'].filter(Boolean).join('، ')
    : [name, mol.cas, `${name} API`, `${name} API supplier`, `${name} powder`, `${name} CAS ${mol.cas || ''}`.trim(), `${name} manufacturer`, 'API supplier Iran', 'Hanpars'].filter(Boolean).join(', ');
  // head + (first sentence of the description, only if it fits whole) + sourcing line — never cut mid-sentence
  // tails: [long, short] — the long one is used whenever it fits, so short API descriptions are filled out with useful sourcing detail
  const compose = (head: string, d: string, tails: string | string[], n: number, sp = ' ') => {
    const ts = Array.isArray(tails) ? tails : [tails];
    const first = (d || '').replace(/\s+/g, ' ').trim().match(/^.*?[.。!?](?=\s|$)/)?.[0] || '';
    for (const tail of ts) { const withD = `${head}${sp}${first}${sp}${tail}`.replace(/\s+/g, ' ').trim(); if (first && withD.length <= n) return withD; }
    for (const tail of ts) { const plain = `${head}${sp}${tail}`.trim(); if (plain.length <= n) return plain; }
    return clip(`${head}${sp}${ts[ts.length - 1]}`.trim(), n);
  };
  const description = lang === 'zh'
    ? compose(`${nameFa ? nameFa + '（' + name + '）' : name}${mol.cas ? '，CAS 号 ' + mol.cas : ''}${mol.formula ? '，分子式 ' + mol.formula : ''}。`, faDesc, ['汉帕斯从中国、印度、土耳其和欧洲 GMP 生产厂家采购该原料药供伊朗制药企业使用，附 DMF/CEP、GMP 证书及 COA，并办理进口与注册。欢迎生产厂家联系供货。', '汉帕斯采购该原料药出口伊朗，附 DMF/CEP 和 GMP 文件；欢迎生产厂家联系。'], 120, '')
    : lang === 'ru'
    ? compose(`${nameFa ? nameFa + ' (' + name + ')' : name}${mol.cas ? ', CAS ' + mol.cas : ''}${mol.formula ? ', ' + mol.formula : ''}.`, faDesc, ['Поставки и импорт субстанции для фармацевтических производителей Ирана с DMF/CEP, сертификатом GMP и сертификатом анализа: Hanpars.', 'Поставки субстанции с документами DMF/CEP и GMP: Hanpars.'], 160)
    : lang === 'tr'
    ? compose(`${nameFa ? nameFa + ' (' + name + ')' : name}${mol.cas ? ', CAS ' + mol.cas : ''}${mol.formula ? ', ' + mol.formula : ''}.`, faDesc, ['İran’daki ilaç üreticileri için DMF/CEP, GMP ve analiz sertifikalı etkin madde tedariki ve ithalatı: Hanpars.', 'DMF/CEP ve GMP belgeli etkin madde tedariki: Hanpars.'], 160)
    : lang === 'fa'
    ? compose(`${nameFa ? nameFa + ' (' + name + ')' : name}${mol.cas ? '، شمارهٔ CAS ' + mol.cas : ''}${mol.formula ? '، فرمول ' + mol.formula : ''}.`, faDesc, ['تأمین و واردات مادهٔ مؤثره (API) برای تولیدکنندگان دارو در ایران، با مستندات DMF/CEP، گواهی GMP و COA، توسط هانیا پرسان دارو.', 'تأمین مادهٔ مؤثره (API) با مستندات DMF/CEP و GMP توسط هانیا پرسان دارو.'], 160)
    : compose(`${name}${mol.cas ? ', CAS ' + mol.cas : ''}${mol.formula ? ', ' + mol.formula : ''}.`, mol.description, ['Sourced from GMP manufacturers in China, India, Türkiye and Europe, with DMF/CEP, GMP certificate and CoA. Import and IFDA support for Iran: Hanpars.', 'GMP manufacturers in China, India, Türkiye and Europe, with DMF/CEP and CoA: Hanpars.'], 160);
  const schema = mol.cid ? {
    '@context': 'https://schema.org', '@type': 'ChemicalSubstance', name, identifier: mol.cas || undefined,
    alternateName: [...(lang === 'en' ? [...new Set((['fa', 'zh', 'tr', 'ru'] as Lang[]).map(l => locName(l, name).trim() || locName(l, mol.name).trim()).filter(Boolean))] : nameFa ? [nameFa] : []), ...(mol.synonyms || []).slice(0, 5)], molecularFormula: mol.formula || undefined, molecularWeight: mol.mw ? `${mol.mw} g/mol` : undefined,
    iupacName: mol.iupac || undefined, inChIKey: mol.inchikey || undefined, image: mol.image ? `https://hanpars.com${mol.image}` : undefined,
    description: (lang !== 'en' && faDesc ? faDesc : mol.description) ? clip(lang !== 'en' && faDesc ? faDesc : mol.description, 300) : undefined,
    sameAs: [`https://pubchem.ncbi.nlm.nih.gov/compound/${mol.cid}`], inLanguage: lang !== 'en' && faDesc ? hreflangOf[lang] : 'en',
  } : null;
  return { title, description, schema, name, nameFa, keywords };
}

/** Molecule entries that share a CAS number: the first slug (alphabetical) is canonical. */
let _casPrimary: Map<string, string> | null = null;
export function canonicalMolecule(slug: string, all: Record<string, { cas?: string; cid?: number | null }>): string {
  if (!_casPrimary) {
    _casPrimary = new Map();
    for (const k of Object.keys(all).sort()) { const c = all[k].cas; if (c && all[k].cid && !_casPrimary.has(c)) _casPrimary.set(c, k); }
  }
  const c = all[slug]?.cas; return (c && _casPrimary.get(c)) || slug;
}
