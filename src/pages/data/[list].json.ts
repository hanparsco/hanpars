import type { APIRoute } from 'astro';
import fdf from '../../data/fdf.json';
import apis from '../../data/apis.json';
import excipients from '../../data/excipients.json';
import molecules from '../../data/molecules.json';
import { slugify } from '../../data/fdf-parse';
import { API_NO_PAGE, apiPath } from '../../data/api-lang';
import { entryRoute } from '../../data/medicines';
import { catalogueName, excipientFunction } from '../../data/locale';
import { canonicalMolecule } from '../../data/seo-schema';
import type { Lang } from '../../i18n';

export function getStaticPaths() { return ['fdf', 'api', 'exc'].flatMap(l => ['', '-fa', '-zh', '-tr', '-ru'].map(sfx => ({ params: { list: l + sfx } }))); }

const mols = molecules as Record<string, { cid?: number | null }>;
export const GET: APIRoute = ({ params }) => {
  // rows:
  // - fdf/api: [name, code, group, pageSlug, loc?] (slug starting with / is a full address)
  // - exc:     [name, cas, group, fnDisplay, loc?, enExtra?]
  const [type, lang = 'en'] = String(params.list).split('-') as ['fdf' | 'api' | 'exc', Lang];
  if (type === 'exc') {
    const rows: string[][] = (excipients as { name: string; cas?: string; function?: string; group?: string }[]).map(e => {
      const enFn = e.function || '';
      const fn = lang === 'en' ? enFn : (excipientFunction(lang, enFn) || enFn);
      const loc = lang === 'en' ? '' : catalogueName(lang, 'exc', e.name);
      const enExtra = lang !== 'en' && enFn && fn !== enFn ? enFn : '';
      const row = [e.name, e.cas || '', e.group || 'other', fn];
      if (loc || enExtra) row.push(loc);
      if (enExtra) row.push(enExtra);
      return row;
    });
    return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
  }
  const rows: string[][] = type === 'fdf'
    ? (fdf as { name: string; code: string }[]).map(e => [e.name, e.code, '', entryRoute(e)])
    : (apis as { name: string; cas: string; class?: string }[]).map(a => { const sl = slugify(a.name); return [a.name, a.cas || '', a.class || 'other', mols[sl]?.cid ? canonicalMolecule(sl, molecules as any) : '']; });
  if (type === 'api' && API_NO_PAGE.includes(lang)) rows.forEach(r => { if (r[3]) r[3] = apiPath(r[3], lang); });
  if (lang !== 'en') rows.forEach(r => r.push(catalogueName(lang, type, r[0])));
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};
