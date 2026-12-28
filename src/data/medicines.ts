/** One page per medicine (28 Dec 2026, owner's decisions).
 *  Our own range (portfolio.json, imports-2026.json): one page per medicine in each of the five languages, /fa/fdf/<ingredient>.
 *  Every other medicine of the reference list: one page, in English only, /fdf/<ingredient>.
 *  Each page lists all presentations in one table. The old addresses (/fdf/<ingredient>-<code>) are answered with a 301 by
 *  cf/worker.js; the few that its "drop the code" rule cannot derive are listed in /data/fdf-moved.json. */
import fdf from './fdf.json';
import portfolio from './portfolio.json';
import imports from './imports-2026.json';
import { parseFdf, infoKey, slugify, fdfSlug, prettyName } from './fdf-parse';
import { catalogueName } from './locale';
import type { Lang } from '../i18n';

export type Entry = { name: string; code: string };
export type Medicine = { slug: string; ingredient: string; title: string; entries: Entry[]; /** in our own range: five languages */ own: boolean };
const all = fdf as Entry[];

const ownKeys = new Set<string>([
  ...(portfolio as any).groups.flatMap((g: any) => g.products.map((p: any) => infoKey(p.name))),
  ...(imports as any[]).map(x => infoKey(x.name)),
  infoKey('HYOSCINE-N-BUTYL BROMIDE'), // the reference list spells hyoscine-N-butylbromide this way
]);
export const isOwn = (e: { name: string }) => ownKeys.has(infoKey(parseFdf(e.name).ingredient));

const bySlug = new Map<string, Medicine>();
for (const e of all) {
  const ing = parseFdf(e.name).ingredient, slug = slugify(ing);
  const g = bySlug.get(slug);
  if (g) g.entries.push(e); else bySlug.set(slug, { slug, ingredient: ing, title: prettyName(ing), entries: [e], own: isOwn(e) });
}
export const allMedicines = [...bySlug.values()];
/** English-only pages */
export const medicines = allMedicines.filter(m => !m.own);
/** Pages in five languages */
export const ownMedicines = allMedicines.filter(m => m.own);

/** Page of a catalogue entry: a bare slug for our own medicines (the list adds its language), a full address for English-only ones. */
export const entryRoute = (e: Entry) => { const m = bySlug.get(slugify(parseFdf(e.name).ingredient))!; return m.own ? m.slug : `/fdf/${m.slug}`; };
/** True for a path (without language prefix) that exists in English only. */
export const isEnglishOnly = (path: string) => { const m = /^\/fdf\/([^/]+?)(?:\.html)?\/?$/.exec(path); const x = m && bySlug.get(m[1]); return !!x && !x.own; };

const cap = (l: Lang, x: string) => (l === 'tr' || l === 'ru') && x ? x.charAt(0).toLocaleUpperCase(l) + x.slice(1) : x;
export const medicineName = (m: Medicine, l: Lang) => cap(l, catalogueName(l, 'fdf', m.entries[0].name));

/** Other medicines with the same active part (another salt or ester). */
const byKey = new Map<string, Medicine[]>();
for (const m of allMedicines) { const k = infoKey(m.ingredient); const v = byKey.get(k); if (v) v.push(m); else byKey.set(k, [m]); }
export const relatedMedicines = (m: Medicine) => (byKey.get(infoKey(m.ingredient)) || []).filter(x => x !== m);

/** Old slug -> new slug, only where dropping "-<code>" does not give the new address. */
export const movedExceptions = () => Object.fromEntries(allMedicines.flatMap(m => m.entries.map(e => [fdfSlug(e), m.slug] as const))
  .filter(([o, n]) => o.replace(/-\d+$/, '') !== n));
