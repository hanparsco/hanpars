/** Finished medicines (with product information) that contain each API, for the API pages (10 Dec 2026).
 *  Uses the same exact ingredient → molecule match as both product renderers, so the pages link to each other. */
import { resolveCatalogMolecule } from './molecule-resolver';
import { parseFdf } from './fdf-parse';
import { fdfHasInfo } from './fdf-hasinfo';
import { allMedicines } from './medicines';
export type ApiProduct = { slug: string; label: string; en?: boolean };
let idx: Map<string, ApiProduct[]> | null = null;
export function productsForMolecule(molSlug: string): ApiProduct[] {
  if (!idx) {
    idx = new Map();
    for (const m of allMedicines) {
      const e = m.entries.find(fdfHasInfo) || m.entries[0];
      if (!fdfHasInfo(e)) continue;
      const p = parseFdf(e.name);
      const hits = new Set<string>();
      for (const i of p.ingredients) { const hit = resolveCatalogMolecule(i); if (hit) hits.add(hit.slug); }
      for (const h of hits) { const v = idx.get(h) || []; v.push(m.own ? { slug: m.slug, label: m.title } : { slug: m.slug, label: m.title, en: true }); idx.set(h, v); }
    }
    for (const v of idx.values()) v.sort((a, b) => a.label.localeCompare(b.label));
  }
  return idx.get(molSlug) || [];
}
