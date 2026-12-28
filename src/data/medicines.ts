/** One English page per medicine (28 Dec 2026, owner's decision).
 *  The medicines HANPARS holds or imports (portfolio.json, imports-2026.json) keep a page per presentation in all five languages.
 *  Every other medicine of the reference list has ONE page, in English, at /fdf/<ingredient>: all its presentations in one table
 *  and its name in Persian, Chinese, Turkish and Russian. The old addresses (/fdf/<ingredient>-<code>, any language) are answered
 *  with a 301 by cf/worker.js; the few that its "drop the code" rule cannot derive are listed in /data/fdf-moved.json. */
import fdf from './fdf.json';
import portfolio from './portfolio.json';
import imports from './imports-2026.json';
import { parseFdf, infoKey, slugify, fdfSlug, prettyName } from './fdf-parse';
import { catalogueName } from './locale';
import type { Lang } from '../i18n';

export type Entry = { name: string; code: string };
export type Medicine = { slug: string; ingredient: string; title: string; entries: Entry[] };
const all = fdf as Entry[];

const ownKeys = new Set<string>([
  ...(portfolio as any).groups.flatMap((g: any) => g.products.map((p: any) => infoKey(p.name))),
  ...(imports as any[]).map(x => infoKey(x.name)),
  infoKey('HYOSCINE-N-BUTYL BROMIDE'), // the reference list spells hyoscine-N-butylbromide this way
]);
export const isOwn = (e: { name: string }) => ownKeys.has(infoKey(parseFdf(e.name).ingredient));
export const ownEntries = all.filter(isOwn);

const bySlug = new Map<string, Medicine>();
for (const e of all) {
  if (isOwn(e)) continue;
  const ing = parseFdf(e.name).ingredient, slug = slugify(ing);
  const g = bySlug.get(slug);
  if (g) g.entries.push(e); else bySlug.set(slug, { slug, ingredient: ing, title: prettyName(ing), entries: [e] });
}
export const medicines = [...bySlug.values()];

/** English address of an entry's medicine page, or '' for our own medicines (those have a page per presentation and language). */
export const mergedPath = (e: Entry) => isOwn(e) ? '' : `/fdf/${slugify(parseFdf(e.name).ingredient)}`;
/** True for a path (without language prefix) that exists in English only. */
export const isEnglishOnly = (path: string) => { const m = /^\/fdf\/([^/]+?)(?:\.html)?\/?$/.exec(path); return !!m && bySlug.has(m[1]); };

const cap = (l: Lang, x: string) => (l === 'tr' || l === 'ru') && x ? x.charAt(0).toLocaleUpperCase(l) + x.slice(1) : x;
export const medicineName = (m: Medicine, l: Lang) => cap(l, catalogueName(l, 'fdf', m.entries[0].name));

/** Other medicines with the same active part (another salt or ester). */
const byKey = new Map<string, Medicine[]>();
for (const m of medicines) { const k = infoKey(m.ingredient); const v = byKey.get(k); if (v) v.push(m); else byKey.set(k, [m]); }
export const relatedMedicines = (m: Medicine) => (byKey.get(infoKey(m.ingredient)) || []).filter(x => x !== m);

/** Old slug -> new slug, only where dropping "-<code>" does not give the new address. */
export const movedExceptions = () => Object.fromEntries(medicines.flatMap(m => m.entries.map(e => [fdfSlug(e), m.slug] as const))
  .filter(([o, n]) => o.replace(/-\d+$/, '') !== n));
