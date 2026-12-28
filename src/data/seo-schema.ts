import { parseFdf, infoKey, prettyName, labelUsable } from './fdf-parse';
import fdfAll from './fdf.json';
import editorialAll from './fdf-editorial.json';
import { medicineName, type Medicine } from './medicines';
import { formL, ROUTE_L, locName } from './locale';
import { hreflangOf, type Lang } from '../i18n';
export const faName = (en: string) => locName('fa', en).trim();

// cut at the last space or Chinese punctuation before n (Chinese text has no spaces, so a space-only cut lost most of it)
const clip = (s: string, n: number) => { const t = s.replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const head = t.slice(0, n); const cut = Math.max(head.lastIndexOf(' '), ...['，', '。', '；', '、', '：'].map(ch => head.lastIndexOf(ch))); return (cut > n * .6 ? t.slice(0, cut) : head).replace(/[，、：；,\s]+$/, '') + '…'; };


// Persian product titles (10 Dec 2026): Persian searchers ask what a medicine is for («… برای چیست», «موارد مصرف …»),
// so the title names the medicine, its form and strength, then the uses; a code is added only where needed to stay unique.
const FA_INTENT = ': موارد مصرف، دوز و هشدارها';
const faStrength = (st: string) => st.length <= 18 ? st : '';
let _faBase: Map<string, number> | null = null;
function faBaseOf(e: { name: string }) {
  const q = parseFdf(e.name); const n = prettyName(q.ingredient); const nf = locName('fa', n).trim() || n;
  const ff = formL.fa(q.form, q.route) || prettyName(q.form).split(',')[0];
  const st = faStrength(q.strength.replace(/\bug\b/g, 'µg'));
  return `${nf} ${ff}${st ? ' ' + st : ''}`.replace(/\s+/g, ' ').trim();
}
function faTitle(entry: { name: string; code: string }, nl: string, form: string, strength: string, pack: string, hasInfo: boolean) {
  if (!_faBase) { _faBase = new Map(); for (const e of fdfAll as { name: string; code: string }[]) { const k = faBaseOf(e); _faBase.set(k, (_faBase.get(k) || 0) + 1); } }
  const base0 = faBaseOf(entry);
  const unique = (_faBase.get(base0) || 0) <= 1;
  const base = unique ? base0 : `${base0}${pack} کد ${entry.code}`.replace(/\s+/g, ' ').trim();
  const c = [hasInfo ? `${base}${FA_INTENT} | هانیا پرسان دارو` : '', hasInfo ? `${base}${FA_INTENT}` : '', hasInfo ? `${base}: موارد مصرف و دوز` : '', `${base} | هانیا پرسان دارو`, base].filter(Boolean);
  return c.find(x => x.length <= 65) || c[c.length - 1];
}

export function productSeo(entry: { name: string; code: string }, lang: Lang, info: Record<string, any>, infoFa: Record<string, any>) {
  const p = parseFdf(entry.name);
  const name = prettyName(p.ingredient);
  const strength = p.strength.replace(/\bug\b/g, 'µg');
  const keys = p.ingredients.length > 1 ? [p.ingredients.map(i => infoKey(i)).sort().join(' + ')] : [infoKey(p.ingredient)];
  const key = keys.find(k => labelUsable(k, info[k], p));
  const edAll = editorialAll as Record<string, any>;
  const edKey = keys[0];
  const en = key ? info[key] : (edAll[edKey]?.en || null);
  const fa = lang === 'en' ? null : key ? infoFa[key] : (edAll[edKey]?.[lang] || null);
  const fForm = lang === 'en' ? '' : formL[lang](p.form, p.route);
  const fRouteRaw = lang === 'en' ? '' : (ROUTE_L[lang][p.route] || '');
  const fRoute = lang === 'tr' || lang === 'ru' || fForm.includes(fRouteRaw) ? '' : fRouteRaw;  // Turkish KÜB and Russian ГРЛС form names already carry the route
  const nameFa = ((lang === 'tr' || lang === 'ru') ? ((x: string) => x.charAt(0).toLocaleUpperCase(lang) + x.slice(1)) : (x: string) => x)(locName(lang, name).trim());
  const fFormShort = fForm || prettyName(p.form).split(',')[0];
  const eForm = prettyName(p.form).split(',')[0];
  const dupe0 = duplicateInfo(entry);
  const dupe = { pack: dupe0.pack, code: dupe0.code || localizedDuplicate(lang, `${nameFa || name}|${fFormShort}|${strength}`, entry) };
  const extraFa = dupe.pack && p.pack ? ' ' + p.pack : ''; const extraEn = extraFa;
  const codeFa = dupe.code ? ` کد ${entry.code}` : ''; const codeEn = dupe.code ? ` (code ${entry.code})` : '';
  const pick = (c: string[]) => c.find(x => x.length <= 65) || c[c.length - 1];
  const core = `${nameFa || name} ${fFormShort}${strength ? ' ' + strength : ''}${extraFa}${codeFa}`.replace(/\s+/g, ' ').trim();
  const coreEn = `${name} ${eForm}${strength ? ' ' + strength : ''}${extraEn}${codeEn}`.replace(/\s+/g, ' ').trim();
  const sz = strength ? ' ' + strength : '';
  const title = lang === 'zh'
    ? pick([nameFa ? `${nameFa}（${name}）${fFormShort}${sz}${extraFa}${dupe.code ? ' 编号' + entry.code : ''} | 伊朗供应 | 汉帕斯` : '', `${nameFa || name} ${fFormShort}${sz}${extraFa}${dupe.code ? ' 编号' + entry.code : ''} | 汉帕斯`].filter(Boolean))
    : lang === 'ru'
    ? pick([`${nameFa || name}, ${fFormShort}${sz}${extraFa}${dupe.code ? ', код ' + entry.code : ''} | Поставки в Иран | Hanpars`, `${nameFa || name}, ${fFormShort}${sz}${extraFa}${dupe.code ? ', код ' + entry.code : ''} | Hanpars`, `${nameFa || name}, ${fFormShort}${sz}${extraFa}${dupe.code ? ', код ' + entry.code : ''}`])
    : lang === 'tr'
    ? pick([`${nameFa || name} ${fFormShort}${sz}${extraFa}${dupe.code ? ' kod ' + entry.code : ''} | İran tedarikçisi | Hanpars`, `${nameFa || name} ${fFormShort}${sz}${extraFa}${dupe.code ? ' kod ' + entry.code : ''} | Hanpars`, `${nameFa || name} ${fFormShort}${sz}${extraFa}${dupe.code ? ' kod ' + entry.code : ''}`])
    : lang === 'fa'
    ? faTitle(entry, nameFa || name, fFormShort, strength, extraFa, !!(key || edAll[edKey]?.fa))
    : pick([`${coreEn} | Supplier in Iran | Hanpars`, `${coreEn} | Hanpars`, coreEn]);
  const ind0 = lang === 'en' ? (en?.indications || '') : (fa?.indications || en?.indications || '');
  const ind = ind0.replace(/^\s*(موارد مصرف|适应症(?:[与和及]用法(?:用量)?)?|Endikasyonlar(?: ve kullanım)?|Показания(?: к применению)?|Indications(?: and usage)?)\s*[:：]\s*/i, '');
  const description = lang === 'zh'
    ? clip(`${nameFa ? nameFa + '（' + name + '）' : name}${fForm ? fForm : ''}${strength ? ' ' + strength : ''}${p.pack ? '，' + p.pack : ''}：伊朗药品目录编号 ${entry.code}。汉帕斯负责该药品在伊朗的采购、进口与注册，欢迎中国生产企业洽谈出口伊朗。${ind ? '适应症：' + ind : ''}`, 150)
    : lang === 'ru'
    ? clip(`${nameFa ? nameFa + ' (' + name + ')' : name}, код ${entry.code}, ${fForm}${strength ? ', ' + strength : ''}${p.pack ? ', ' + p.pack : ''}. ${ind ? 'Показания: ' + ind + ' ' : ''}Поставки и импорт в Иран: Hanpars.`, 158)
    : lang === 'tr'
    ? clip(`${nameFa ? nameFa + ' (' + name + ')' : name}, kod ${entry.code}, ${fForm}${fRoute ? ' ' + fRoute : ''}${strength ? ', ' + strength : ''}${p.pack ? ', ' + p.pack : ''}. ${ind ? 'Endikasyonlar: ' + ind + ' ' : ''}İran’da tedarik ve ithalat: Hanpars.`, 158)
    : lang === 'fa'
    // what the searcher asks first ("… برای چیست"): the uses, then form and strength; the drug code stays on the page
    ? clip(ind
        ? `موارد مصرف ${nameFa || name}${nameFa ? ' (' + name + ')' : ''} ${fForm}${faStrength(strength) ? ' ' + faStrength(strength) : ''}${(dupe.pack || (strength && !faStrength(strength))) && p.pack ? '، ' + p.pack : ''}${dupe.code || (strength && !faStrength(strength)) ? '، کد ' + entry.code : ''}: ${ind}`
        : `${nameFa ? nameFa + ' (' + name + ')' : name}، ${fForm}${fRoute ? ' ' + fRoute : ''}${strength ? '، ' + strength : ''}${p.pack ? '، ' + p.pack : ''}، کد ${entry.code}. تأمین و واردات توسط هانیا پرسان دارو.`, 158)
    : clip(`${name} ${prettyName(p.form)}${strength ? ' ' + strength : ''}${p.pack ? ', ' + p.pack : ''} (Iran drug code ${entry.code}): sourcing, import and supply in Iran by Hanpars. ${ind ? 'Indications: ' + ind : ''}`, 158);
  const nl = nameFa || name;
  const keywords = lang === 'zh'
    ? [nameFa, name, `${nl}${fFormShort}`, `${nl}供应商`, `${nl}出口伊朗`, `伊朗${nl}进口`, `${nl} ${strength}`, '伊朗药品进口', '伊朗药品注册', '汉帕斯'].filter(Boolean).join('，')
    : lang === 'ru'
    ? [nameFa, name, `${nl} ${fFormShort}`, `${nl} поставщик`, `${nl} экспорт в Иран`, `${nl} ${strength}`, 'экспорт лекарств в Иран', 'импорт лекарств в Иран', 'Hanpars'].filter(Boolean).join(', ')
    : lang === 'tr'
    ? [nameFa, name, `${nl} ${fFormShort}`, `${nl} tedarikçisi`, `${nl} İran ihracatı`, `${nl} ${strength}`, 'İran’a ilaç ihracatı', 'İran ilaç ithalatı', 'Hanpars'].filter(Boolean).join(', ')
    : lang === 'fa'
    ? [nameFa, name, `${nameFa || name} ${fFormShort}`, `خرید ${nameFa || name}`, `قیمت ${nameFa || name}`, `واردات ${nameFa || name}`, `تأمین ${nameFa || name}`, `${nameFa || name} ${strength}`, `داروی ${nameFa || name}`, `${nameFa || name} خارجی`, `${nameFa || name} اصل`, `موارد مصرف ${nameFa || name}`, `عوارض ${nameFa || name}`, `${name} ${fFormShort}`, 'واردات دارو', 'داروی خارجی', 'داروی فوریتی', 'لیست داروهای وارداتی', 'هانیا پرسان دارو'].filter(Boolean).join('، ')
    : [name, `${name} ${eForm}`, `${name} ${strength}`, `${name} supplier`, `${name} import Iran`, `buy ${name}`, 'pharmaceutical importer Iran', 'Hanpars'].join(', ');
  // Not typed as Drug/Product: schema.org Drug is a Product subtype, and Google then demands a price, ratings and
  // reviews (product snippets). Hanpars publishes no prices, so the page is described as a medical page about the medicine.
  const drugName = `${name} ${prettyName(p.form)}${strength ? ' ' + strength : ''}`;
  const facts = [prettyName(p.form), p.route ? prettyName(p.route) : '', strength, en?.pharmClass?.length ? (Array.isArray(en.pharmClass) ? en.pharmClass[0] : en.pharmClass).replace(/\s*\[EPC\]/, '') : ''].filter(Boolean).join(' · ');
  const schema = {
    '@context': 'https://schema.org', '@type': 'MedicalWebPage', name: drugName, inLanguage: hreflangOf[lang],
    description: ind ? clip(ind, 300) : undefined, publisher: { '@id': 'https://hanpars.com/#organization' },
    about: {
      '@type': 'MedicalEntity', additionalType: 'https://schema.org/Drug', name: drugName, identifier: entry.code,
      description: facts || undefined,
      code: { '@type': 'MedicalCode', codeValue: entry.code, codingSystem: 'Iran drug list' },
    },
    mentions: p.ingredients.map(i => ({ '@type': 'ChemicalSubstance', name: prettyName(i) })),
  };
  if (nameFa && lang !== 'en') (schema.about as any).alternateName = nameFa;
  return { title, description, schema, name, nameFa, keywords };
}

/** One English page per medicine: title, description and schema (its names in the other languages are alternate names). */
export function medicineSeo(m: Medicine, info: Record<string, any>) {
  const p = parseFdf(m.entries[0].name);
  const key = p.ingredients.length > 1 ? p.ingredients.map(i => infoKey(i)).sort().join(' + ') : infoKey(p.ingredient);
  const usable = m.entries.some(e => labelUsable(key, info[key], parseFdf(e.name)));
  const en = usable ? info[key] : (editorialAll as Record<string, any>)[key]?.en;
  const forms = [...new Set(m.entries.map(e => prettyName(parseFdf(e.name).form).split(',')[0]).filter(Boolean))];
  const pick = (c: string[]) => c.find(x => x.length <= 65) || c[c.length - 1];
  const f2 = forms.slice(0, 2).join(' & ').toLowerCase();
  const title = pick([`${m.title} ${f2} | Supplier in Iran | Hanpars`, `${m.title} | Supplier in Iran | Hanpars`, `${m.title} | Hanpars`, m.title]);
  const ind = (en?.indications || '').replace(/^\s*Indications(?: and usage)?\s*[:：]\s*/i, '');
  const strengths = m.entries.length > 1 ? `, ${m.entries.length} presentations` : (p.strength ? ' ' + p.strength.replace(/\bug\b/g, 'µg') : '');
  const description = clip(`${m.title} (${forms.slice(0, 3).join(', ').toLowerCase()}${strengths}): sourcing and import into Iran by Hanpars. ${ind ? 'Indications: ' + ind : ''}`, 158);
  const alt = [...new Set((['fa', 'zh', 'tr', 'ru'] as Lang[]).map(l => medicineName(m, l)).filter(Boolean))];
  const schema = {
    '@context': 'https://schema.org', '@type': 'MedicalWebPage', name: m.title, inLanguage: 'en', description: ind ? clip(ind, 300) : undefined,
    publisher: { '@id': 'https://hanpars.com/#organization' },
    about: { '@type': 'MedicalEntity', additionalType: 'https://schema.org/Drug', name: m.title, ...(alt.length ? { alternateName: alt } : {}),
      code: m.entries.map(e => ({ '@type': 'MedicalCode', codeValue: e.code, codingSystem: 'Iran drug list' })) },
    mentions: p.ingredients.map(i => ({ '@type': 'ChemicalSubstance', name: prettyName(i) })),
  };
  return { title, description, schema, name: m.title, nameFa: '', keywords: [m.title, ...alt, `${m.title} supplier`, 'pharmaceutical importer Iran', 'Hanpars'].join(', ') };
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

let _dup: Map<string, { names: number; packs: Map<string, number> }> | null = null;
function baseKey(e: { name: string }) { const p = parseFdf(e.name); return `${p.ingredient}|${p.form.split(',')[0].trim()}|${p.strength}`; }
const _locDup = new Map<string, Map<string, number>>();
/** Localized titles can collide where two English names share one translation (e.g. 'Plasma' and 'Blood plasma'). */
function localizedDuplicate(lang: Lang, key: string, entry: { name: string; code: string }): boolean {
  if (lang === 'en') return false;
  if (!_locDup.has(lang)) {
    const m = new Map<string, number>();
    for (const e of fdfAll as { name: string; code: string }[]) {
      const q = parseFdf(e.name); const n = prettyName(q.ingredient);
      const nf = ((lang === 'tr' || lang === 'ru') ? ((x: string) => x.charAt(0).toLocaleUpperCase(lang) + x.slice(1)) : (x: string) => x)(locName(lang, n).trim());
      const ff = formL[lang](q.form, q.route) || prettyName(q.form).split(',')[0];
      const k = `${nf || n}|${ff}|${q.strength.replace(/\bug\b/g, 'µg')}`;
      m.set(k, (m.get(k) || 0) + 1);
    }
    _locDup.set(lang, m);
  }
  return (_locDup.get(lang)!.get(key) || 0) > 1;
}
function duplicateInfo(entry: { name: string; code: string }) {
  if (!_dup) {
    _dup = new Map();
    for (const e of fdfAll as { name: string; code: string }[]) {
      const k = baseKey(e); const p = parseFdf(e.name).pack;
      const v = _dup.get(k) || { names: 0, packs: new Map() }; v.names++; v.packs.set(p, (v.packs.get(p) || 0) + 1); _dup.set(k, v);
    }
  }
  const v = _dup.get(baseKey(entry))!; const p = parseFdf(entry.name).pack;
  return { pack: v.names > 1, code: (v.packs.get(p) || 0) > 1 };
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
