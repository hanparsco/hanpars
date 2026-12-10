/** schema.org Article for the Insights pages (10 Dec 2026): headline, dates, image, publisher and author (the company). */
import { hreflangOf, type Lang } from '../i18n';
export function articleSchema(article: { slug: string; title: string; date?: string; image?: string; category?: string }, lang: Lang, title: string, description: string) {
  const d = article.date ? new Date(article.date) : null;
  const iso = d && !isNaN(+d) ? d.toISOString().slice(0, 10) : undefined;
  const path = (lang === 'en' ? '' : '/' + lang) + '/insights/' + article.slug;
  return {
    '@context': 'https://schema.org', '@type': 'Article', headline: title.slice(0, 110), description,
    inLanguage: hreflangOf[lang], datePublished: iso, dateModified: iso,
    image: article.image || 'https://hanpars.com/brand/hanpars-logo-transparent.png',
    articleSection: article.category || undefined,
    mainEntityOfPage: 'https://hanpars.com' + path,
    author: { '@id': 'https://hanpars.com/#organization' }, publisher: { '@id': 'https://hanpars.com/#organization' },
  };
}
