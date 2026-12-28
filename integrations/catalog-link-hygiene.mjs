/** Keep exact identity links intact; SEO aliases are not chemical equivalence. */
export function rewriteCanonicalApiLinks(html, duplicateTargets) {
  let relinked = 0;
  const output = html.replace(/<a\b[^>]*>/g, tag => {
    if (/\bdata-catalog-identity="exact"/.test(tag)) return tag;
    return tag.replace(/href="(\/(?:(?:fa|zh|tr|ru)\/)?api\/[^"#?]+)"/g, (match, route) => {
      if (!duplicateTargets.has(route)) return match;
      relinked++;
      return `href="${duplicateTargets.get(route)}"`;
    });
  });
  return { html: output, relinked };
}
