/** Per-language content that lives outside the UI dictionary. English is the source; other languages fall back to it. */
import type { Lang } from '../i18n';
import { pagesFa } from './pages.fa';
import { pagesZh } from './pages.zh';
import { pagesTr } from './pages.tr';
import { pagesRu } from './pages.ru';
import regEn from './regulatory.json';
import regFa from './regulatory.fa.json';
import regZh from './regulatory.zh.json';
import regTr from './regulatory.tr.json';
import regRu from './regulatory.ru.json';
import { portfolioFa } from './portfolio.fa';
import { portfolioZh } from './portfolio.zh';
import { portfolioTr } from './portfolio.tr';
import { portfolioRu } from './portfolio.ru';
import { FORM_FA, ROUTE_FA, formFa } from './seo-fa';
import { FORM_ZH, ROUTE_ZH, formZh } from './seo-zh';
import { FORM_TR, ROUTE_TR, formTr } from './seo-tr';
import { FORM_RU, ROUTE_RU, formRu } from './seo-ru';
import namesFa from './names.fa.json';
import namesZh from './names.zh.json';
import namesTr from './names.tr.json';
import namesRu from './names.ru.json';
import excZh from './excipients.zh.json';
import excFnZh from './excipient-functions.zh.json';
import excTr from './excipients.tr.json';
import excRu from './excipients.ru.json';
import excFa from './excipients.fa.json';
import excFnFa from './excipient-functions.fa.json';
import excFnTr from './excipient-functions.tr.json';
import excFnRu from './excipient-functions.ru.json';
import { parseFdf } from './fdf-parse';
/** The languages other than English. */
export type NL = 'fa' | 'zh' | 'tr' | 'ru';

export const pagesL = { fa: pagesFa, zh: pagesZh, tr: pagesTr, ru: pagesRu } as const;
export const regulatoryL: Record<Lang, typeof regEn> = { en: regEn, fa: regFa as unknown as typeof regEn, zh: regZh as unknown as typeof regEn, tr: regTr as unknown as typeof regEn, ru: regRu as unknown as typeof regEn };
export const portfolioL = { fa: portfolioFa, zh: portfolioZh, tr: portfolioTr, ru: portfolioRu } as unknown as Record<NL, typeof portfolioFa>;
export const FORM_L: Record<NL, Record<string, string>> = { fa: FORM_FA, zh: FORM_ZH, tr: FORM_TR, ru: FORM_RU };
export const ROUTE_L: Record<NL, Record<string, string>> = { fa: ROUTE_FA, zh: ROUTE_ZH, tr: ROUTE_TR, ru: ROUTE_RU };
export const formL: Record<NL, (form: string, route?: string) => string> = { fa: formFa, zh: formZh, tr: formTr, ru: formRu };
const names: Record<NL, Record<string, string>> = { fa: namesFa, zh: namesZh, tr: namesTr, ru: namesRu as Record<string, string> };

/** Localised substance / product name, matched case-insensitively; '' when unknown or English. */
const lower: Partial<Record<NL, Map<string, string>>> = {};
export function locName(lang: Lang, name: string): string {
  if (lang === 'en' || !name) return '';
  const m = (lower[lang] ??= new Map(Object.entries(names[lang]).map(([k, v]) => [k.toLowerCase(), v])));
  return names[lang][name] || m.get(name.toLowerCase()) || '';
}

/** Localised name for a catalogue row: FDF product (ingredient, combinations joined), API substance, or excipient. */
const excNames: Partial<Record<NL, Record<string, string>>> = { fa: excFa as Record<string, string>, zh: excZh as Record<string, string>, tr: excTr as Record<string, string>, ru: excRu as Record<string, string> };
const excFns: Partial<Record<NL, Record<string, string>>> = { fa: excFnFa as Record<string, string>, zh: excFnZh as Record<string, string>, tr: excFnTr as Record<string, string>, ru: excFnRu as Record<string, string> };
const excLowerCache: Partial<Record<string, Record<string, string>>> = {};
const excLower = (lang: NL) => (excLowerCache[lang] ??= Object.fromEntries(Object.entries(excNames[lang] || {}).map(([k, v]) => [k.toLowerCase(), v])));
export function catalogueName(lang: Lang, type: 'fdf' | 'api' | 'exc', name: string): string {
  if (lang === 'en') return '';
  if (type === 'exc') { const m = excNames[lang]; if (!m) return ''; return m[name] || excLower(lang)[name.toLowerCase()] || locName(lang, name); }
  if (type === 'api') return locName(lang, name);
  const p = parseFdf(name);
  const whole = locName(lang, p.ingredient);
  if (whole) return whole;
  if (p.ingredients.length > 1) {
    const parts = p.ingredients.map(i => locName(lang, i));
    if (parts.every(Boolean)) return parts.join(lang === 'zh' ? '/' : ' / ');
  }
  return '';
}
export function excipientFunction(lang: Lang, fn: string): string {
  if (lang === 'en' || !fn) return fn;
  return excFns[lang]?.[fn] || fn;
}
