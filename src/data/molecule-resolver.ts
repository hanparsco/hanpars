/** Catalog identity only; this is not a chemical or clinical equivalence lookup. */
import molecules from './molecules.json';
import { prettyName, slugify } from './fdf-parse';

export type CatalogMolecule = { name: string; cas?: string; cid?: number | null };
export type MoleculeCatalog = Record<string, CatalogMolecule>;
export type ResolvedMolecule = { slug: string; name: string; cas: string };

/**
 * Match only the complete ingredient key produced by the established slugify.
 * There are NO fallback aliases: no prefixes (even token-bounded), synonyms,
 * CAS matching, salt/parent or hydrate inference, or chemical/clinical equivalence.
 * Any future orthographic alias must be explicitly reviewed and documented here;
 * it must never override an exact record, including one with a null CID.
 * Keep the existing CID eligibility rule: records without a CID are not linked.
 */
export function resolveCatalogMolecule(
  ingredient: string,
  catalog: MoleculeCatalog = molecules as MoleculeCatalog,
): ResolvedMolecule | null {
  const key = slugify(ingredient);
  if (!key || !Object.prototype.hasOwnProperty.call(catalog, key)) return null;
  const record = catalog[key];
  if (!record.cid) return null;
  return {
    slug: key,
    // Preserve the existing ingredient label only for the same normalized name.
    name: prettyName(slugify(record.name) === key ? ingredient : record.name),
    cas: record.cas || '',
  };
}
