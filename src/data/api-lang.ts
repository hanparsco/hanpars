/** Substance (API) pages exist in English and Chinese only (28 Dec 2026, owner's decision). In Persian, Turkish and Russian
 *  the lists stay and lead to the English page; the old addresses are answered with a 301 by cf/worker.js. */
import type { Lang } from '../i18n';
export const API_NO_PAGE: Lang[] = ['fa', 'tr', 'ru'];
export const apiPath = (slug: string, lang: Lang) => (lang === 'zh' ? '/zh' : '') + `/api/${slug}`;
/** hreflang for a link from a page in `lang` to a substance page */
export const apiHreflang = (lang: Lang) => API_NO_PAGE.includes(lang) ? 'en' : undefined;
export const isApiPage = (path: string) => /^\/api\/[^/]+\/?$/.test(path);
