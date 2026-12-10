/** Finished medicines (with product information) that contain each API, for the API pages (10 Dec 2026).
 *  Uses the same ingredient → molecule match as the product page, so the two pages link to each other. */
import fdf from './fdf.json';
import molecules from './molecules.json';
import { parseFdf, fdfSlug, slugify, prettyName } from './fdf-parse';
import { fdfHasInfo } from './fdf-hasinfo';
export type ApiProduct = { slug: string; label: string };
let idx: Map<string, ApiProduct[]> | null = null;
export function productsForMolecule(molSlug: string): ApiProduct[] {
  if (!idx) {
    idx = new Map();
    const mols = molecules as Record<string, { cid?: number | null }>;
    const keys = Object.keys(mols);
    for (const e of fdf as { name: string; code: string }[]) {
      if (!fdfHasInfo(e)) continue;
      const p = parseFdf(e.name);
      const label = `${prettyName(p.ingredient)} ${prettyName(p.form).split(',')[0].toLowerCase()}${p.strength ? ' ' + p.strength.replace(/\bug\b/g, 'µg') : ''}`.replace(/\s+/g, ' ').trim();
      const hits = new Set<string>();
      for (const i of p.ingredients) { const k = slugify(i); const hit = keys.find(sl => mols[sl].cid && (sl === k || sl.startsWith(k + '-') || k.startsWith(sl))); if (hit) hits.add(hit); }
      for (const h of hits) { const v = idx.get(h) || []; v.push({ slug: fdfSlug(e), label }); idx.set(h, v); }
    }
    for (const v of idx.values()) v.sort((a, b) => a.label.localeCompare(b.label));
  }
  return idx.get(molSlug) || [];
}
