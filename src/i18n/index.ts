export type Lang = 'en' | 'fa' | 'zh' | 'tr' | 'ru';
export const langs: Lang[] = ['en', 'fa', 'zh', 'tr', 'ru'];
/** Languages served under a path prefix (/fa, /zh, /tr, /ru). English has no prefix. */
export const prefixed: Lang[] = ['fa', 'zh', 'tr', 'ru'];
export const langNames: Record<Lang, string> = { en: 'English', fa: 'فارسی', zh: '中文', tr: 'Türkçe', ru: 'Русский' };
/** BCP-47 tags: html lang, hreflang, og:locale, number and date formatting. */
export const htmlLang: Record<Lang, string> = { en: 'en', fa: 'fa', zh: 'zh-Hans', tr: 'tr', ru: 'ru' };
export const hreflangOf: Record<Lang, string> = { en: 'en', fa: 'fa-IR', zh: 'zh-Hans', tr: 'tr-TR', ru: 'ru-RU' };
export const ogLocale: Record<Lang, string> = { en: 'en_GB', fa: 'fa_IR', zh: 'zh_CN', tr: 'tr_TR', ru: 'ru_RU' };
export const numLocale = (lang: Lang) => ({ en: 'en-US', fa: 'fa-IR', zh: 'zh-CN', tr: 'tr-TR', ru: 'ru-RU' })[lang];
export const dateLocale = (lang: Lang) => ({ en: 'en-GB', fa: 'fa-IR', zh: 'zh-CN', tr: 'tr-TR', ru: 'ru-RU' })[lang];

/** Language from a pathname: /fa/... → fa, /zh/... → zh, /tr/... → tr, /ru/... → ru, else en. */
const tidy = (p: string) => p.replace(/\.html$/, '').replace(/\/index$/, '');
export function langFromPath(pathname: string): Lang {
  const p = tidy(pathname);
  for (const l of prefixed) if (p === `/${l}` || p.startsWith(`/${l}/`)) return l;
  return 'en';
}
/** Strip the language prefix. */
export function stripLang(pathname: string): string {
  const p = tidy(pathname).replace(/\/$/, '') || '/';
  for (const l of prefixed) {
    if (p === `/${l}`) return '/';
    if (p.startsWith(`/${l}/`)) return p.slice(l.length + 1);
  }
  return p;
}
/** Localise an English path for a language. */
export function localePath(path: string, lang: Lang): string {
  if (lang === 'en') return path;
  if (path.startsWith('http') || path.startsWith('mailto:') || path.startsWith('tel:') || path.startsWith('#')) return path;
  const [p, hash] = path.split('#');
  const [base, query] = p.split('?');
  const out = base === '/' ? `/${lang}` : `/${lang}${base}`;
  return out + (query ? `?${query}` : '') + (hash ? `#${hash}` : '');
}
export const dir = (lang: Lang) => (lang === 'fa' ? 'rtl' : 'ltr');
/** Pick the value for a language from a per-language map, falling back to English. */
export function pick<T>(lang: Lang, map: Partial<Record<Lang, T>>, fallback?: T): T {
  return (map[lang] ?? map.en ?? fallback) as T;
}

import { zh } from './zh';
import { tr } from './tr';
import { ru } from './ru';

const base = {
  en: {
    siteName: 'Hanpars',
    skip: 'Skip to main content',
    openNav: 'Open navigation', closeNav: 'Close navigation',
    nav: { home: 'Home', products: 'Products', services: 'Services', company: 'Company', insights: 'Insights', contact: 'Contact', enquiry: 'Start an enquiry' },
    switchLabel: 'فارسی', switchTitle: 'نسخهٔ فارسی',
    groups: [
      { label: 'Products', items: [
        { label: 'Finished dosage forms', href: '/fdf', note: 'The registered portfolio and the reference list' },
        { label: 'Active pharmaceutical ingredients', href: '/api', note: 'A reference range of 1,582 substances' },
        { label: 'Excipients', href: '/excipient', note: 'Formulation materials by grade' },
        { label: 'Nutrition and supplements', href: '/nutrition', note: 'Supplement ingredients, by group' },
        { label: 'Chemical precursors', href: '/precursors', note: 'Starting materials, intermediates, reagents' },
        { label: 'Pharmaceutical supplies', href: '/supplies', note: 'Primary packaging, capsules, consumables' },
      ] },
      { label: 'Services', items: [
        { label: 'For foreign manufacturers', href: '/partners', note: 'Your licensed importer and partner in Iran' },
        { label: 'China to Iran: export guide', href: '/china-to-iran', note: 'How medicines and APIs from China enter Iran' },
        { label: 'Regulatory affairs', href: '/regulatory-affairs', note: 'Dossiers and registration in any market' },
        { label: 'Drug registration by country', href: '/regulatory-affairs/drug-registration', note: 'EU, UK, Iran, Türkiye, EAEU, GCC and more' },
        { label: 'CTD/eCTD dossiers', href: '/regulatory-affairs/ctd-dossier-impd', note: 'Writing, review and eCTD publishing' },
        { label: 'Finished Dosage Form CDMO', href: '/fdf-cdmo', note: 'Development and manufacturing projects' },
      ] },
      { label: 'Company', items: [
        { label: 'About Hanpars', href: '/about-us', note: 'Who we are, and what we are not' },
        { label: 'Import activity', href: '/import-activity', note: 'Our 2026 imports at a glance' },
        { label: 'How we work', href: '/culture', note: 'The habits behind every request' },
        { label: 'Markets and sourcing', href: '/markets', note: 'Iran at home, suppliers abroad' },
      ] },
      { label: 'Insights', items: [
        { label: 'Pharma news today', href: '/news', note: 'Six stories, refreshed every morning' },
        { label: 'Insights archive', href: '/blog-1', note: 'Our 2025 articles' },
      ] },
    ],
    footer: {
      intro: 'Haniya Parsan Darou Co. imports pharmaceutical ingredients and finished medicines for the Iranian market and supports their registration. Head office in Tehran; partner offices in Hangzhou and Istanbul; exclusive wholesaler’s office in Zhenjiang.',
      contact: 'Contact', send: 'Send an enquiry', news: 'Pharma news today', archive: 'Insights archive',
      rights: 'Haniya Parsan Darou Co. All rights reserved.',
      address: '3rd floor, No. 326, Zafar St, Africa Blvd, Tehran',
    },
    cta: {
      title: 'Tell us the product and the market. We will tell you the next step.',
      text: 'Send the molecule or ingredient, the specification and the destination. We reply from Tehran with the questions, the documents and the next step.',
      primary: 'Prepare a sourcing enquiry', secondary: 'Discuss regulatory or CDMO support',
      phone: 'Telephone', hours: 'office hours 09:00–17:00, Tehran', office: 'Office', email: 'Email',
      addressLong: 'Haniya Parsan Darou, 3rd floor, No. 326, Zafar Street, Africa Boulevard, Tehran 1968734974, Iran',
    },
    breadcrumbHome: 'Home',
    home: {
      title: 'Medicines and ingredients for Iran, sourced and registered by one team.',
      lede: 'Hanpars imports active ingredients, finished medicines, excipients and nutrition ingredients, and registers them with the IFDA. Based in Tehran, with suppliers in Türkiye, China, India and Europe.',
      primary: 'Prepare a sourcing enquiry', secondary: 'Regulatory affairs',
      heroAlt: 'Finished medicines supplied by Hanpars: tablets, injections and vials',
      entries: { fdf: 'Finished dosage forms', fdfText: (n: number, m: string) => `${n} registered emergency-import medicines and ${m} reference products.`, api: 'Active ingredients', apiText: (m: string) => `${m} substances in the reference range.`, exc: 'Excipients', excText: '1,240 excipients, by function and grade.', nut: 'Nutrition ingredients', nutText: 'Vitamins, minerals, botanicals and more: 295 supplement ingredients.' , pre: 'Chemical precursors', preText: 'Starting materials, intermediates and reagents for synthesis.', sup: 'Pharmaceutical supplies', supText: 'Primary packaging, empty capsules and production consumables.' },
      threeTitle: 'Three things we do, usually together.',
      threeLede: 'A supply agreement is only useful once the product is approved and on the shelf, so sourcing, registration and project coordination sit with the same people.',
      three: [
        { title: 'Import and sourcing', text: 'APIs, excipients and finished products from manufacturers we already work with, brought into Iran with the certificates and stability data the authority expects.', link: 'API reference range', href: '/api', link2: 'Finished dosage form reference range', href2: '/fdf#fdf-reference' },
        { title: 'Regulatory affairs', text: 'Strategy before the first study. Evidence built into the dossier. Approval secured. Authorisation maintained through every change.', link: 'What we cover', href: '/regulatory-affairs' },
        { title: 'Development partnerships', text: 'For finished dosage-form projects we coordinate development and manufacturing partners, with responsibilities written down at the start. We run the project; partners run the plant.', link: 'How a project begins', href: '/fdf-cdmo' },
      ],
      portfolioTitle: 'The Finished Dosage Form Portfolio',
      figRegistered: 'Urgent medicines registered with the IFDA', figAvailable: 'available in Iran', figLaunching: 'launching',
      portfolioText: 'Contrast media, anaesthetics, antibiotics, hormones, vaccines and biologics from manufacturers holding international GMP certification, distributed nationally through Iran’s main pharmaceutical distributors. Hanpars is a contracted supplier to the national Strategic Medicine Reserve.',
      portfolioPrimary: 'See the portfolio', portfolioSecondary: 'Represent your products in Iran',
      portfolioNote: (d: string) => `Status as of ${d}; confirm availability when you enquire.`,
      companyTitle: 'A trading company in Tehran that holds its own licences.',
      companyText: 'Hanpars is the marketing authorisation holder for the medicines it imports: the dossier, the IRC licence and pharmacovigilance are handled in-house. We source, register and coordinate; manufacturers manufacture, and the authority decides. Saying precisely who does what is how we keep projects moving.',
      companyAddress: 'Haniya Parsan Darou Co. · 3rd floor, No. 326, Zafar Street, Africa Boulevard, Tehran', companyHours: 'Office hours 09:00–17:00', about: 'About Hanpars', tehranAlt: 'Tehran beneath the snow-covered Alborz mountains',
      stepsTitle: 'How a request proceeds', stepsLede: 'A product name and a destination are enough to start.',
      steps: [
        { title: 'Tell us what you need', text: 'The product, the strength or grade, the quantity and where it is going.' },
        { title: 'We put it in context', text: 'Who can supply it, what the market will require, and what is realistic for timing.' },
        { title: 'We agree the scope', text: 'Who does what, in writing, with one contact at Hanpars accountable for it.' },
      ],
      archiveTitle: 'From the archive', archiveAll: 'All archived articles', newsTitle: 'In the news today', newsAll: 'All of today\'s stories',
      archiveNote: 'Dated editorial commentary, not a current forecast or regulatory advice.',
    },
    catalogue: {
      fdfTitle: 'Finished product reference list', apiTitle: 'API reference range', excTitle: 'Excipient reference list',
      entries: 'entries', inList: 'in the list', matching: 'matching your search',
      searchFdf: 'Search by name, strength or code', searchApi: 'Search by substance or CAS number', searchExc: 'Search by name, function or CAS number',
      product: 'Product', substance: 'Substance', ingredient: 'Excipient', function: 'Function', filterBy: 'Category', filterByClass: 'Therapeutic class', showAll: 'Show all', code: 'Code', cas: 'CAS number', enquiry: 'Enquiry', enquire: 'Enquire',
      noteExc: 'Excipients and formulation materials we can source on request, with principal function and CAS number where recorded; compiled from pharmacopoeial monographs (USP-NF, Ph. Eur.) and our own working list. Ready-to-use coating systems, flavours, colourants and capsule shells are listed as families and specified per enquiry. Not a statement of stock or guaranteed availability.',
      empty: 'Nothing in the list matches that. Try another name or code, or', askDirect: 'ask us directly',
      allAvailable: (n: string) => `Showing all ${n} entries`, showingTpl: 'Showing {a}–{b} of {n} entries', none: 'No matching entries',
      prev: 'Previous', next: 'Next',
      note: 'A reference list for enquiries, not a statement of stock, registration or guaranteed availability. Names and codes are kept exactly as in the original working list; specifications, documentation and commercial terms are discussed per request.',
      externalNote: 'Opens the external database in a new tab.',
    },
    portfolio: {
      title: 'The Hanpars portfolio', discuss: 'Discuss a product', skip: 'Skip to the full reference list',
      registered: 'Urgent Medicines registered', available: 'Available in Iran', launching: 'Launching', areas: 'Therapeutic areas',
      browse: 'Browse by therapeutic area', browseNote: (d: string) => `Dosage forms, strengths and WHO ATC codes as licensed. Status as of ${d}.`,
      search: 'Search by molecule, ATC code or strength', cards: 'Cards', table: 'Table', allAreas: 'All areas',
      count: (n: number, a: number) => `${n} molecules across ${a} therapeutic areas`, countFiltered: ' matching your filters', clear: 'Clear filters',
      molecule: 'molecule', molecules: 'molecules', discussProduct: 'Discuss this product',
      th: ['Molecule', 'ATC', 'Dosage form and strength', 'Therapeutic area', 'Origin', 'Status', 'Enquiry'],
      emptyTitle: 'No matching products', emptyText: 'Try another molecule, ATC code or therapeutic area.',
      statusNote: (d: string) => `Portfolio status reflects IFDA licensing and import scheduling as of ${d}. Dosage forms and strengths are as licensed by the IFDA; manufacturer details and certificates are available to healthcare institutions and partners on request. Confirm current availability and launch timing when enquiring.`,
      represent: 'Discuss representation in Iran', emailRa: 'Email the regulatory team',
      statusAvailable: 'Available in Iran', statusLaunching: 'Launching',
    },
    contact: {
      title: 'Tell us what you are looking for.', category: 'Contact',
      lede: 'A product to source, a dossier to file, a project to set up. Send the details here and the Tehran office replies by email, usually with a few questions and the next step.',
      action: 'Write to us', formTitle: 'Send an enquiry', formLede: 'Choose the kind of request and fill in what you know. Your message goes straight to the Hanpars office.',
      tabs: { sourcing: 'Product sourcing', regulatory: 'Regulatory affairs', cdmo: 'Finished dosage form CDMO project' },
      tabHints: { sourcing: 'APIs, finished medicines, excipients, supplement ingredients', regulatory: 'Dossiers, IFDA submissions, lifecycle', cdmo: 'Development and contract manufacturing' },
      typeLegend: 'What is it about?', step1: 'What you need', step2: 'How to reach you', optional: 'optional', timingChips: ['Urgent', 'Within 3 months', 'Planning ahead'],
      name: 'Your name', company: 'Company or institution', email: 'Email', phone: 'Telephone',
      product: 'Product or ingredient name', productPh: 'For example the INN, API or ingredient', spec: 'Specification, grade or strength', specPh: 'Grade, strength or pharmacopoeia',
      quantity: 'Quantity or project scale', quantityPh: 'With units', market: 'Target market or destination', marketPh: 'Where the product is going',
      timing: 'Timing', timingPh: 'When you need it', message: 'Documentation needs and other details', messagePh: 'Specifications, documents, dossier status, or the support you need.',
      send: 'Send the enquiry', sending: 'Sending…', orEmail: 'Or email', disclaimer: 'Please leave out confidential personal or medical information. Sending an enquiry does not confirm a quotation, availability or timeline.',
      asideTitle: 'Or reach us directly', asideText: 'The office is in Tehran. Calls and emails reach the same team that reads the form.',
      office: 'Office', hours: 'Hours', hoursText: '09:00–17:00, Tehran time', confirmVisit: 'Please confirm before visiting.',
      labels: {
        sourcing: { product: 'Product or ingredient name', specification: 'Specification, grade or strength', message: 'Documentation needs and other details', heading: 'Sourcing enquiry' },
        regulatory: { product: 'Product / API / finished dosage form', specification: 'Dossier format and current status', message: 'Regulatory support needed', heading: 'Regulatory affairs enquiry' },
        cdmo: { product: 'Product or project name', specification: 'Dosage form, strength and project stage', message: 'Development / manufacturing support needed', heading: 'Finished dosage form CDMO enquiry' },
      },
      notConnected: 'The form is not connected yet. Please email contact@hanpars.com for now.',
      sent: 'Thank you. Your enquiry has been sent to the Hanpars office; we reply by email.',
      failed: 'The message could not be sent. Please try again, or email contact@hanpars.com.',
    },
    insights: {
      title: 'Insights archive', category: 'Insights', action: 'Discuss a requirement',
      lede: 'Articles on the pharmaceutical market, sourcing and regulation that Hanpars published during 2025. They are kept here with their original dates, as context rather than current advice.',
      note: 'Figures, forecasts and regulatory references in these articles reflect the time they were written and have not been updated. Check current sources before relying on them.',
      count: (n: number) => `${n} archived articles`, search: 'Search by topic', empty: 'No articles match that topic.',
      articleCategory: 'Insights archive', published: (d: string, c: string) => `Published ${d} in ${c}.`, back: 'Back to the archive',
      articleNote: 'This article is kept with its original date and commentary. Market figures, forecasts and regulatory references reflect the time of writing and were not re-verified.',
      all: 'All archived articles', next: 'Next:', ctaTitle: 'Bring the conversation to your own product.',
      englishOnly: 'The archive articles are available in English.', newsLink: 'For current headlines, see Pharma news today.',
    },
    standard: {
      prepare: 'Prepare an enquiry', discussProject: 'Discuss a project', startConversation: 'Start a conversation',
      dbTitleExc: 'The excipient database', dbTitleNut: 'The nutrition database', dbText: 'Browse the existing reference, then come back with the ingredient and specification you need. It opens in a new tab.',
      cardsTitle: { precursors: 'What we source', supplies: 'What we source', 'fdf-cdmo': 'Dosage forms we take on', 'about-us': 'What that looks like in practice', culture: 'Three habits', markets: 'What to include in an enquiry' } as Record<string, string>,
      easyTitle: 'What makes an enquiry easy to answer',
      easy: ['The product, ingredient or INN name', 'Specification, grade, dosage form or strength', 'Quantity, destination market and timing', 'Documentation and certificate requirements, where relevant'],
      cdmoTitle: 'What we ask at the first meeting', cdmoLede: 'The activities and partners depend on the answers, so we start here.',
      cdmoSteps: [
        { title: 'The product', text: 'API, dosage form, strength and intended presentation.' },
        { title: 'The stage', text: 'Existing formulation, dossier, technical data and development status.' },
        { title: 'The market', text: 'Where it will be registered, and what that authority will require.' },
        { title: 'The support', text: 'Formulation, scale-up, technology transfer, or a defined partner activity.' },
      ],
      cdmoLink: 'How the regulatory requirements fit in',
      nextTitle: 'Where to go next',
      nextLinks: [
        { href: '/fdf', label: 'Finished dosage forms', note: 'Registered portfolio and reference list' },
        { href: '/api', label: 'Active ingredients', note: '1,582 substances' },
        { href: '/regulatory-affairs', label: 'Regulatory affairs', note: 'Dossiers and IFDA submissions' },
        { href: '/fdf-cdmo', label: 'Development projects', note: 'Partner-coordinated finished dosage form work' },
      ],
      ctaProduct: 'Tell us the product and the market. We will tell you the next step.', ctaCdmo: 'Tell us where the project stands.',
    },
    regulatory: {
      title: 'Regulatory affairs and drug registration', category: 'Services', action: 'Request an assessment', photoAlt: 'Glasses whose lens shows a global map of regulatory data streams',
      cover: 'What we cover', file: 'Where we file', intel: 'Regulatory intelligence and AI in regulatory work', principle: 'Our principle on AI',
      watch: 'What changed in the agencies', watchLede: (d: string) => `Regulatory watch, as of ${d}. Items are summarised from the agencies' own publications; follow the source for the full text.`,
      authorities: 'Authorities', routes: 'Submission routes we handle', format: 'Dossier format', source: 'Source',
    },
    claims: {
      title: 'Authorised EU nutrition and health claims', entries: 'authorised claims', summary: (n: string) => `${n} nutrients and substances`,
      search: 'Search by substance, claim or health relationship',
      substance: 'Nutrient, substance, food or category', claim: 'Authorised claim', relationship: 'Health relationship',
      note: 'Authorised claims from the EU Register of nutrition and health claims made on foods (Regulation (EC) No 1924/2006), as compiled; conditions of use apply to each claim. Check the register before relying on a claim.', source: 'EU Register',
    },
    news: {
      title: 'Pharma news today', category: 'Insights', action: 'Insights archive',
      lede: (d: string) => `What is moving in pharmaceuticals today, worldwide and in China. ${d}.`,
      ledeEmpty: 'What is moving in pharmaceuticals today, worldwide and in China.',
      globalTitle: 'Global pharmaceutical news', globalLede: 'Approvals, deals, supply and regulation.',
      chinaKicker: 'Trend in China', chinaTitle: 'Finished dosage form and API news from China', chinaLede: 'Finished dosage forms and active ingredients.',
      readAt: 'Read at', empty: 'The first digest will appear after the next scheduled update.',
      note: 'Updated every morning from trade and business media; company press releases are labelled as such and paid press-release sites are excluded. Headlines, summaries and images belong to the publishers named; the selection is not a Hanpars opinion.', archiveLink: 'Our own articles are in the Insights archive.',
    },
    supplements: {
      title: 'Supplement ingredients reference list', entries: 'ingredients', search: 'Search by ingredient, form or use', filterLabel: 'Filter by group', all: 'All',
      g: { vitamins: 'Vitamins', minerals: 'Minerals', lipids: 'Omega-3 and lipids', amino: 'Amino acids and proteins', gut: 'Probiotics, fibres and enzymes', botanicals: 'Botanicals and extracts', nutraceuticals: 'Nutraceuticals', blends: 'Blends and formats' },
      ingredient: 'Ingredient', category: 'Category', forms: 'Common forms and sources', use: 'Typical use',
      note: 'The main active ingredients used in pharmaceutical and food supplements, with the forms usually traded. A reference for enquiries, not a statement of stock; grade, standardisation, documentation and the regulatory status of each ingredient in the target market are confirmed per request.',
    },
    excipientCats: {
      title: 'Excipients by function', lede: 'Eighteen categories, each with the materials most often specified. Select one to filter the full list below.',
      seeAll: 'See all in the list', all: 'All', other: 'Other', inList: (n: string) => `${n} in list`,
    },
    molecule: {
      kicker: 'API reference', range: 'API reference range', cas: 'CAS number', formula: 'Molecular formula', mw: 'Molecular weight',
      enquire: 'Enquire about this API', back: 'Back to the reference range', structureCaption: '2D structure (PubChem)', noStructure: 'Structure not available',
      about: 'About this molecule', source: 'Source', identifiers: 'Identifiers', iupac: 'IUPAC name', otherCas: 'Other CAS numbers recorded', synonyms: 'Also known as',
      properties: 'Computed properties', hbd: 'H-bond donors', hba: 'H-bond acceptors', rotb: 'Rotatable bonds', propsNote: 'Computed by PubChem for the parent structure; grades, polymorphs and salts differ.',
      sourcing: 'What we need for an enquiry', sourcingPoints: ['Grade and pharmacopoeia (USP, Ph. Eur., BP, JP, in-house)', 'Quantity, packaging and destination market', 'Documents: CoA, DMF/CEP status, GMP certificate, stability'],
      related: 'Related entries in the range', note: 'Chemical data on this page is drawn from PubChem (National Library of Medicine) and is provided for identification only. Hanpars does not hold stock of every substance listed; availability, grade, documentation and regulatory status are confirmed per enquiry.',
      parentNote: (q: string) => `Structure and properties shown are for the parent compound (${q}); the salt or hydrate form in our list may differ in molecular weight and CAS number.`,
      ctaTitle: 'Tell us the grade, the quantity and the market.',
    },
    apiClasses: {
      title: 'APIs by therapeutic class', lede: 'The range grouped by ATC anatomical main group, with the molecules most often requested in each. Select a class to filter the list below.',
      inList: (n: string) => `${n} in list`, unclassified: 'Not yet classified',
    },
    product: {
      kicker: 'Finished product reference', registered: 'In the Hanpars portfolio', list: 'Finished product reference list', code: 'List code', salt: 'Salt form', class: 'Pharmacologic class',
      enquire: 'Enquire about this product', back: 'Back to the list', boxed: 'Boxed warning', what: 'What it is and how it works', moaClass: 'Mechanism class',
      indications: 'Indications', dosage: 'Dosage and administration (summary)', contra: 'Contraindications', warnings: 'Warnings and precautions', pregnancy: 'Pregnancy', storage: 'Storage and supply',
      source: 'Source', sourceNote: 'Summarised and shortened; the full label governs. Iranian registration, indications and labelling may differ.', editorialSource: 'Source: reference summary prepared from the EU SmPC/EPAR, BNF and WHO Model Formulary. The approved product information in Iran governs.',
      noInfo: 'Product information for this entry is being prepared. Ask us and we will send the current summary of product characteristics.',
      thisEntry: 'This entry', form: 'Dosage form', route: 'Route', strength: 'Strength', pack: 'Pack / volume', activeIngredient: 'Active ingredient',
      sourcing: 'What we need for an enquiry', sourcingPoints: ['Quantity and delivery schedule', 'Market and registration status (IRC, hospital tender, emergency import)', 'Documents: CPP/GMP, CoA, stability, artwork language'],
      otherForms: 'Other presentations of the same active ingredient', note: 'Reference information for professional sourcing and registration enquiries, not medical advice or a promotion. Drug information is condensed from US FDA prescribing information (public domain, via openFDA and DailyMed) and does not replace the product’s approved labelling in Iran. Availability, origin and documentation are confirmed per enquiry.',
      ctaTitle: 'Tell us the quantity, the market and the timing.',
    },
    notFound: { title: "That page isn't here.", text: 'The address may have changed, or it never led anywhere. The products, services and contact details are all a click away.', home: 'Back to the homepage', contact: 'Contact Hanpars' },
    dateLocale: 'en-GB',
  },
  fa: {
    siteName: 'هانیا پرسان دارو',
    skip: 'رفتن به محتوای اصلی',
    openNav: 'باز کردن منو', closeNav: 'بستن منو',
    nav: { home: 'خانه', products: 'محصولات', services: 'خدمات', company: 'شرکت', insights: 'مقالات', contact: 'تماس', enquiry: 'ثبت درخواست' },
    switchLabel: 'English', switchTitle: 'English version',
    groups: [
      { label: 'محصولات', items: [
        { label: 'فرآورده‌های دارویی (FDF)', href: '/fdf', note: 'سبد ثبت‌شده و فهرست مرجع' },
        { label: 'مواد مؤثرهٔ دارویی (API)', href: '/api', note: 'فهرست مرجع ۱٬۵۸۲ ماده' },
        { label: 'مواد جانبی (اکسیپیان)', href: '/excipient', note: 'مواد فرمولاسیون بر اساس گرید' },
        { label: 'مکمل‌ها', href: '/nutrition', note: 'مواد اولیهٔ مکمل، بر اساس گروه' },
        { label: 'پیش‌سازهای شیمیایی', href: '/precursors', note: 'مواد آغازین، حدواسط‌ها، معرف‌ها' },
        { label: 'ملزومات دارویی', href: '/supplies', note: 'بسته‌بندی اولیه، کپسول، اقلام مصرفی' },
      ] },
      { label: 'خدمات', items: [
        { label: 'امور رگولاتوری', href: '/regulatory-affairs', note: 'پرونده، ثبت دارو در ایران و کشورهای دیگر، تمدید و تغییرات' },
        { label: 'ثبت دارو در کشورهای مختلف', href: '/regulatory-affairs/drug-registration', note: 'اروپا، بریتانیا، ترکیه، اوراسیا، خلیج فارس و…' },
        { label: 'تهیهٔ پروندهٔ CTD/eCTD', href: '/regulatory-affairs/ctd-dossier-impd', note: 'نگارش، بازبینی و انتشار eCTD' },
        { label: 'تولید قراردادی (CDMO)', href: '/fdf-cdmo', note: 'پروژه‌های توسعه و تولید' },
      ] },
      { label: 'شرکت', items: [
        { label: 'دربارهٔ هانیا پرسان دارو', href: '/about-us', note: 'کیستیم و چه نیستیم' },
        { label: 'گزارش فعالیت', href: '/import-activity', note: 'نگاهی به واردات ۲۰۲۶' },
        { label: 'شیوهٔ کار ما', href: '/culture', note: 'اصول پشت هر درخواست' },
        { label: 'بازارها و تأمین', href: '/markets', note: 'بازار ایران، تأمین‌کنندگان خارجی' },
      ] },
      { label: 'مقالات', items: [
        { label: 'اخبار امروز دارو', href: '/news', note: 'از رسانه‌های دارویی ایران، هر دو ساعت به‌روز' },
        { label: 'آرشیو مقالات', href: '/blog-1', note: 'مقالات ۲۰۲۵ ما' },
      ] },
    ],
    footer: {
      intro: 'شرکت هانیا پرسان دارو واردکنندهٔ مواد اولیه و فرآورده‌های دارویی برای بازار ایران است. دفتر مرکزی ما در تهران است و دفتر شرکای نزدیک ما در هانگژو و استانبول و دفتر عمده‌فروش انحصاری ما در ژن‌جیانگ قرار دارند.',
      contact: 'تماس', send: 'ثبت درخواست', news: 'اخبار امروز دارو', archive: 'آرشیو مقالات',
      rights: 'شرکت هانیا پرسان دارو. تمامی حقوق محفوظ است.',
      address: 'تهران، بلوار آفریقا، خیابان ظفر، پلاک ۳۲۶، طبقهٔ سوم',
    },
    cta: {
      title: 'محصول و بازار را به ما بگویید؛ قدم بعدی را ما می‌گوییم.',
      text: 'نام مولکول یا مادهٔ اولیه، مشخصات فنی و مقصد را بفرستید. از دفتر هانیا پرسان دارو با پرسش‌های لازم، فهرست مدارک و مسیر پیش رو در کنار شما هستیم و پاسخ می‌دهیم.',
      primary: 'ثبت درخواست تأمین', secondary: 'مشاورهٔ رگولاتوری یا CDMO',
      phone: 'تلفن', hours: 'ساعت کاری ۰۹:۰۰ تا ۱۷:۰۰، تهران', office: 'دفتر', email: 'ایمیل',
      addressLong: 'هانیا پرسان دارو، تهران، بلوار آفریقا، خیابان ظفر، پلاک ۳۲۶، طبقهٔ سوم، کد پستی ۱۹۶۸۷۳۴۹۷۴',
    },
    breadcrumbHome: 'خانه',
    home: {
      title: 'تامین فرآورده‌های دارویی و مواد اولیه دارویی\nهمه با هم فقط با یک تیم!',
      lede: 'شرکت هانیا پرسان دارو طیف گسترده‌ای از مواد مؤثره، فرآورده‌های دارویی، مواد جانبی و ملزومات و مکمل را وارد می‌کند و آن‌ها را در سازمان غذا و دارو به ثبت می‌رساند. مستقر در تهران است و با همکاری تعداد زیادی از تأمین‌کنندگان در ترکیه، چین، هند و اروپا، در تلاش است راه‌حلی برای کاهش کمبودهای دارویی کشور ارائه دهد.',
      primary: 'ثبت درخواست تأمین', secondary: 'امور رگولاتوری',
      heroAlt: 'فرآورده‌های دارویی تأمین‌شده توسط هانیا پرسان دارو: قرص، تزریقی و ویال',
      entries: { fdf: 'فرآورده‌های دارویی', fdfText: (n: number, m: string) => `${n} داروی فوریتی و ${m} محصول در فهرست مرجع.`, api: 'مواد مؤثره', apiText: (m: string) => `${m} ماده در فهرست مرجع.`, exc: 'مواد جانبی', excText: '۱٬۲۴۰ مادهٔ جانبی، بر اساس کاربرد و گرید.', nut: 'مکمل‌ها', nutText: 'ویتامین‌ها، مواد معدنی، گیاهی و بیشتر: ۲۹۵ مادهٔ مکمل.' , pre: 'پیش‌سازهای شیمیایی', preText: 'مواد آغازین، حدواسط‌ها و معرف‌های سنتز دارویی.', sup: 'ملزومات دارویی', supText: 'بسته‌بندی اولیه، کپسول خالی و اقلام مصرفی تولید.' },
      threeTitle: 'سه خدمتی که ارائه می‌دهیم؛ معمولاً هر سه با هم',
      threeLede: 'قرارداد تأمین فرآورده‌های دارویی و مواد اولیهٔ دارویی تنها زمانی ارزش دارد که محصول تأیید شود و به قفسهٔ داروخانه برسد؛ به همین دلیل تأمین، ثبت و هماهنگی پروژه نزد یک تیم است: تیم هانیا پرسان دارو.',
      three: [
        { title: 'واردات و تأمین', text: 'مواد مؤثره، مواد جانبی و فرآورده‌های دارویی از تولیدکنندگانی که با آن‌ها کار می‌کنیم، همراه با گواهی‌ها و داده‌های پایداری مورد انتظار سازمان غذا و دارو، به ایران وارد می‌شود.', link: 'فهرست مرجع مواد مؤثره', href: '/api', link2: 'فهرست مرجع فرآورده‌های دارویی', href2: '/fdf#fdf-reference' },
        { title: 'امور رگولاتوری', text: 'تدوین راهبرد رگولاتوری پیش از آغاز کار، گردآوری شواهد در پرونده، اخذ تأییدیهٔ سازمان غذا و دارو و حفظ اعتبار پروانه در هر تغییر.', link: 'آنچه پوشش می‌دهیم', href: '/regulatory-affairs' },
        { title: 'همکاری در توسعه و تولید', text: 'در پروژه‌های فرآوردهٔ دارویی، شرکای توسعه و تولید را هماهنگ می‌کنیم و مسئولیت‌ها از ابتدا مکتوب می‌شود. پروژه را ما اداره می‌کنیم؛ کارخانه را شرکا.', link: 'یک پروژه چگونه آغاز می‌شود', href: '/fdf-cdmo' },
      ],
      portfolioTitle: 'سبد داروهای بیمارستانی و تخصصی',
      figRegistered: 'داروی فوریتی', figAvailable: 'موجود در ایران', figLaunching: 'در آستانهٔ عرضه',
      portfolioText: 'داروهای حاجب، داروهای بیهوشی، داروهای مغز و اعصاب، آنتی‌بیوتیک‌ها، هورمون‌ها و انواع واکسن و داروهای بیولوژیک از تولیدکنندگان دارای گواهی GMP بین‌المللی، با توزیع سراسری از طریق پخش‌های دارویی اصلی کشور. همچنین هانیا پرسان دارو تأمین‌کنندهٔ طرف قرارداد ذخایر راهبردی دارویی کشور است.',
      portfolioPrimary: 'مشاهدهٔ سبد محصولات', portfolioSecondary: 'نمایندگی محصولات شما در ایران',
      portfolioNote: (d: string) => `وضعیت تا ${d}؛ هنگام استعلام، موجود بودن کالا را جویا شوید.`,
      companyTitle: 'شرکت بازرگانی دارویی در تهران.',
      companyText: 'شرکت هانیا پرسان دارو دارندهٔ مجوزها و پروانهٔ داروهای وارداتی، مواد اولیهٔ دارویی و ملزومات دارویی است. تمام مراحل تشکیل پرونده، اخذ کد IRC و فارماکوویژیلانس در خود شرکت انجام می‌شود. تخصص ما تأمین، ثبت و هماهنگی برای عرضهٔ داروهای باکیفیت است.',
      companyAddress: 'شرکت هانیا پرسان دارو · تهران، بلوار آفریقا، خیابان ظفر، پلاک ۳۲۶، طبقهٔ سوم', companyHours: 'ساعت کاری ۰۹:۰۰ تا ۱۷:۰۰', about: 'دربارهٔ هانیا پرسان دارو', tehranAlt: 'تهران در دامنهٔ البرز برفی',
      stepsTitle: 'مسیر رسیدگی به درخواست شما', stepsLede: '',
      steps: [
        { title: 'ثبت درخواست', text: 'نام محصول، دوز یا گرید، مقدار مورد نیاز و مقصد را برای ما بفرستید.' },
        { title: 'بررسی و ارزیابی', text: 'تأمین‌کنندهٔ مناسب، الزامات سازمان غذا و دارو و زمان‌بندی واقع‌بینانه را بررسی می‌کنیم.' },
        { title: 'توافق و اجرا', text: 'شرح کار و مسئولیت‌ها مکتوب می‌شود و یک کارشناس مسئول، درخواست شما را پیگیری می‌کند.' },
      ],
      archiveTitle: 'از آرشیو', archiveAll: 'همهٔ مقالات آرشیو', newsTitle: 'در خبرهای امروز', newsAll: 'همهٔ خبرهای امروز',
      archiveNote: 'یادداشت‌های تحلیلی با تاریخ انتشار؛ نه پیش‌بینی فعلی بازار و نه توصیهٔ رگولاتوری. مقالات به زبان انگلیسی هستند.',
    },
    catalogue: {
      fdfTitle: 'فهرست مرجع فرآورده‌های دارویی', apiTitle: 'فهرست مرجع مواد مؤثره', excTitle: 'فهرست مرجع مواد جانبی',
      entries: 'مورد', inList: 'در فهرست', matching: 'مطابق جست‌وجوی شما',
      searchFdf: 'جست‌وجو بر اساس نام، دوز یا کد', searchApi: 'جست‌وجو بر اساس نام ماده یا شمارهٔ CAS', searchExc: 'جست‌وجو بر اساس نام، کاربرد یا شمارهٔ CAS',
      product: 'محصول', substance: 'ماده', ingredient: 'مادهٔ جانبی', function: 'کاربرد', filterBy: 'دسته', filterByClass: 'گروه درمانی', showAll: 'نمایش همه', code: 'کد', cas: 'شمارهٔ CAS', enquiry: 'استعلام', enquire: 'استعلام',
      noteExc: 'مواد جانبی و مواد فرمولاسیونی که می‌توانیم به درخواست شما تأمین کنیم، همراه با کاربرد اصلی و شمارهٔ CAS در مواردی که ثبت شده است؛ گردآوری‌شده از مونوگراف‌های فارماکوپه‌ای (USP-NF، Ph. Eur.) و فهرست کاری خودمان. سامانه‌های پوشش آماده، طعم‌دهنده‌ها، رنگ‌دهنده‌ها و پوستهٔ کپسول به صورت خانواده فهرست شده و در هر استعلام مشخص می‌شوند. این فهرست به معنای اعلام موجودی یا تضمین تأمین نیست.',
      empty: 'موردی مطابق با جست‌وجوی شما نیست. نام یا کد دیگری را امتحان کنید، یا', askDirect: 'مستقیماً از ما بپرسید',
      allAvailable: (n: string) => `همهٔ ${n} مورد اصلی در دسترس است`, showingTpl: 'نمایش {a} تا {b} از {n} مورد', none: 'موردی یافت نشد',
      prev: 'قبلی', next: 'بعدی',
      note: 'این فهرست صرفاً مرجع استعلام است و به معنای موجودی، ثبت یا تضمین تأمین نیست. نام‌ها و کدها مطابق فهرست اصلی درج شده‌اند؛ مشخصات، مستندات و شرایط تجاری هر درخواست به‌صورت جداگانه بررسی می‌شود.',
      externalNote: 'بانک اطلاعات خارجی در برگهٔ جدید باز می‌شود.',
    },
    portfolio: {
      title: 'سبد محصولات هانیا پرسان دارو', discuss: 'استعلام محصول', skip: 'مشاهدهٔ فهرست مرجع',
      registered: 'داروی فوریتی ثبت‌شده', available: 'موجود در ایران', launching: 'در آستانهٔ عرضه', areas: 'حوزهٔ درمانی',
      browse: 'مرور بر اساس حوزهٔ درمانی', browseNote: (d: string) => `شکل دارویی، دوز و کد ATC مطابق پروانه. وضعیت تا ${d}.`,
      search: 'جست‌وجو بر اساس مولکول، کد ATC یا دوز', cards: 'کارت', table: 'جدول', allAreas: 'همهٔ حوزه‌ها',
      count: (n: number, a: number) => `${n} مولکول در ${a} حوزهٔ درمانی`, countFiltered: ' مطابق فیلتر شما', clear: 'حذف فیلترها',
      molecule: 'مولکول', molecules: 'مولکول', discussProduct: 'استعلام این محصول',
      th: ['مولکول', 'ATC', 'شکل دارویی و دوز', 'حوزهٔ درمانی', 'کشور مبدأ', 'وضعیت', 'استعلام'],
      emptyTitle: 'محصولی یافت نشد', emptyText: 'مولکول، کد ATC یا حوزهٔ درمانی دیگری را امتحان کنید.',
      statusNote: (d: string) => `وضعیت سبد بر اساس پروانهٔ سازمان غذا و دارو و برنامهٔ واردات تا ${d} است. شکل دارویی و دوز مطابق پروانه است؛ مشخصات تولیدکننده و گواهی‌ها در صورت درخواست در اختیار مراکز درمانی و شرکا قرار می‌گیرد. هنگام استعلام، موجود بودن و زمان عرضه را جویا شوید.`,
      represent: 'گفت‌وگو دربارهٔ نمایندگی در ایران', emailRa: 'ایمیل به تیم رگولاتوری',
      statusAvailable: 'موجود در ایران', statusLaunching: 'در آستانهٔ عرضه',
    },
    contact: {
      title: 'به چه محصول یا خدمتی نیاز دارید؟', category: 'تماس',
      lede: 'برای تأمین محصول، ثبت پرونده یا راه‌اندازی پروژه، جزئیات را همین‌جا برای ما بفرستید. همکاران ما در دفتر تهران از طریق ایمیل پاسخ می‌دهند و معمولاً با طرح چند پرسش، گام بعدی را مشخص می‌کنند.',
      action: 'برای ما بنویسید', formTitle: 'ثبت درخواست', formLede: 'نوع درخواست را انتخاب کنید و آنچه می‌دانید را بنویسید. پیام شما مستقیماً به دفتر هانیا پرسان دارو می‌رسد.',
      tabs: { sourcing: 'تأمین محصول', regulatory: 'امور رگولاتوری', cdmo: 'پروژهٔ CDMO' },
      tabHints: { sourcing: 'مواد اولیه، فرآوردهٔ دارویی، اکسیپیان و مواد اولیهٔ مکمل', regulatory: 'پرونده، ثبت در سازمان غذا و دارو، تمدید و تغییرات پروانه', cdmo: 'توسعه و تولید قراردادی' },
      typeLegend: 'درخواست شما دربارهٔ چیست؟', step1: 'چه نیاز دارید', step2: 'راه تماس با شما', optional: 'اختیاری', timingChips: ['فوری', 'تا ۳ ماه آینده', 'برنامه‌ریزی برای آینده'],
      name: 'نام شما', company: 'شرکت یا مرکز', email: 'ایمیل', phone: 'تلفن',
      product: 'نام محصول یا مادهٔ اولیه', productPh: 'برای مثال نام ژنریک، API یا مادهٔ اولیه', spec: 'مشخصات، گرید یا دوز', specPh: 'گرید، دوز یا فارماکوپه',
      quantity: 'مقدار یا مقیاس پروژه', quantityPh: 'با ذکر واحد', market: 'بازار هدف یا مقصد', marketPh: 'کشور یا بازار مقصد محصول',
      timing: 'زمان‌بندی', timingPh: 'چه زمانی نیاز دارید', message: 'نیازهای مستندات و سایر جزئیات', messagePh: 'مشخصات، مدارک، وضعیت پرونده یا پشتیبانی مورد نیاز.',
      send: 'ارسال درخواست', sending: 'در حال ارسال…', orEmail: 'یا ایمیل به', disclaimer: 'لطفاً اطلاعات محرمانهٔ شخصی یا پزشکی را درج نکنید. ارسال درخواست به معنای تأیید قیمت، موجودی یا زمان‌بندی نیست.',
      asideTitle: 'یا مستقیماً با ما در تماس باشید', asideText: 'دفتر در تهران است. تماس‌ها و ایمیل‌ها به همان تیمی می‌رسد که فرم را می‌خواند.',
      office: 'دفتر', hours: 'ساعت کاری', hoursText: '۰۹:۰۰ تا ۱۷:۰۰ به وقت تهران', confirmVisit: 'پیش از مراجعه هماهنگ بفرمایید.',
      labels: {
        sourcing: { product: 'نام محصول یا مادهٔ اولیه', specification: 'مشخصات، گرید یا دوز', message: 'نیازهای مستندات و سایر جزئیات', heading: 'درخواست تأمین' },
        regulatory: { product: 'محصول / API / FDF', specification: 'قالب پرونده و وضعیت فعلی', message: 'پشتیبانی رگولاتوری مورد نیاز', heading: 'درخواست امور رگولاتوری' },
        cdmo: { product: 'نام محصول یا پروژه', specification: 'شکل دارویی، دوز و مرحلهٔ پروژه', message: 'پشتیبانی توسعه / تولید مورد نیاز', heading: 'درخواست CDMO' },
      },
      notConnected: 'فرم هنوز متصل نشده است. فعلاً درخواست خود را به نشانی contact@hanpars.com ایمیل کنید.',
      sent: 'سپاسگزاریم. درخواست شما به دفتر هانیا پرسان دارو ارسال شد؛ از طریق ایمیل پاسخ می‌دهیم.',
      failed: 'پیام ارسال نشد. لطفاً دوباره تلاش کنید یا درخواست خود را به نشانی contact@hanpars.com ایمیل کنید.',
    },
    insights: {
      title: 'آرشیو مقالات', category: 'مقالات', action: 'طرح یک درخواست',
      lede: 'مقالاتی دربارهٔ بازار دارو، تأمین و رگولاتوری که هانیا پرسان دارو در سال ۲۰۲۵ منتشر کرده است. این مقالات به زبان انگلیسی و با تاریخ اصلی خود نگه‌داری می‌شوند؛ صرفاً برای آگاهی از پیشینه، نه به‌عنوان توصیهٔ به‌روز.',
      note: 'ارقام، پیش‌بینی‌ها و ارجاع‌های رگولاتوری این مقالات مربوط به زمان نگارش است و به‌روز نشده‌اند. پیش از استناد، منابع فعلی را بررسی کنید.',
      count: (n: number) => `${n} مقالهٔ آرشیوشده`, search: 'جست‌وجوی موضوع', empty: 'مقاله‌ای با این موضوع یافت نشد.',
      articleCategory: 'آرشیو مقالات', published: (d: string, c: string) => `منتشرشده در ${d}، دستهٔ ${c}.`, back: 'بازگشت به آرشیو',
      articleNote: 'این مقاله با تاریخ و متن اصلی خود (به انگلیسی) نگه‌داری می‌شود. ارقام بازار، پیش‌بینی‌ها و ارجاع‌های رگولاتوری مربوط به زمان نگارش است و بازبینی نشده‌اند.',
      all: 'همهٔ مقالات آرشیو', next: 'بعدی:', ctaTitle: 'دربارهٔ محصول خودتان با ما گفت‌وگو کنید.',
      englishOnly: 'مقالات آرشیو به زبان انگلیسی در دسترس هستند.', newsLink: 'برای تیترهای روز، «اخبار امروز دارو» را ببینید.',
    },
    standard: {
      prepare: 'ثبت درخواست', discussProject: 'گفت‌وگو دربارهٔ پروژه', startConversation: 'شروع گفت‌وگو',
      dbTitleExc: 'بانک اطلاعات مواد جانبی', dbTitleNut: 'بانک اطلاعات تغذیه', dbText: 'مرجع موجود را مرور کنید و سپس با مادهٔ اولیه و مشخصات مورد نیاز بازگردید. در برگهٔ جدید باز می‌شود.',
      cardsTitle: { precursors: 'چه چیزهایی تأمین می‌کنیم', supplies: 'چه چیزهایی تأمین می‌کنیم', 'fdf-cdmo': 'شکل‌های دارویی که می‌پذیریم', 'about-us': 'در عمل چه می‌کنیم؟', culture: 'سه اصل کاری', markets: 'در استعلام چه اطلاعاتی بیاورید' } as Record<string, string>,
      easyTitle: 'برای پاسخ سریع‌تر به استعلام شما',
      easy: ['نام محصول، مادهٔ مؤثره یا نام ژنریک', 'مشخصات فنی، گرید، شکل دارویی یا دوز', 'مقدار مورد نیاز، بازار مقصد و زمان‌بندی', 'مستندات و گواهی‌های مورد نیاز (در صورت لزوم)'],
      cdmoTitle: 'در جلسهٔ اول چه می‌پرسیم', cdmoLede: 'فعالیت‌ها و شرکا به پاسخ‌ها بستگی دارد؛ پس از اینجا شروع می‌کنیم.',
      cdmoSteps: [
        { title: 'محصول', text: 'مادهٔ مؤثره، شکل دارویی، دوز و شکل عرضهٔ مورد نظر.' },
        { title: 'مرحله', text: 'فرمولاسیون موجود، پرونده، داده‌های فنی و وضعیت توسعه.' },
        { title: 'بازار', text: 'کشور محل ثبت و الزامات مرجع رگولاتوری آن.' },
        { title: 'پشتیبانی', text: 'فرمولاسیون، افزایش مقیاس، انتقال فناوری یا فعالیت مشخصی از یک شریک.' },
      ],
      cdmoLink: 'جایگاه الزامات رگولاتوری در این مسیر',
      nextTitle: 'قدم بعدی',
      nextLinks: [
        { href: '/fdf', label: 'فرآورده‌های دارویی', note: 'سبد ثبت‌شده و فهرست مرجع' },
        { href: '/api', label: 'مواد مؤثره', note: '۱٬۵۸۲ ماده' },
        { href: '/regulatory-affairs', label: 'امور رگولاتوری', note: 'پرونده و ثبت در سازمان غذا و دارو' },
        { href: '/fdf-cdmo', label: 'پروژه‌های توسعه', note: 'کار FDF با هماهنگی شرکا' },
      ],
      ctaProduct: 'محصول و بازار را به ما بگویید؛ قدم بعدی را ما می‌گوییم.', ctaCdmo: 'بگویید پروژه در چه مرحله‌ای است.',
    },
    regulatory: {
      title: 'امور رگولاتوری و ثبت دارو', category: 'خدمات', action: 'درخواست ارزیابی', photoAlt: 'عینکی که روی شیشهٔ آن نقشهٔ جهانی جریان داده‌های رگولاتوری نمایش داده می‌شود',
      cover: 'آنچه پوشش می‌دهیم', file: 'مراجعی که در آن‌ها ثبت می‌کنیم', intel: 'پایش رگولاتوری و کاربرد هوش مصنوعی در امور رگولاتوری', principle: 'اصل ما دربارهٔ هوش مصنوعی',
      watch: 'تازه‌های مراجع رگولاتوری', watchLede: (d: string) => `پایش رگولاتوری، تا ${d}. موارد از انتشارات خود سازمان‌ها خلاصه شده‌اند؛ متن کامل را در منبع ببینید.`,
      authorities: 'مراجع', routes: 'مسیرهای ثبتی که پوشش می‌دهیم', format: 'قالب پرونده', source: 'منبع',
    },
    claims: {
      title: 'ادعاهای تغذیه‌ای و سلامت مجاز در اتحادیهٔ اروپا', entries: 'ادعای مجاز', summary: (n: string) => `${n} مادهٔ مغذی و سایر مواد`,
      search: 'جست‌وجو بر اساس ماده، ادعا یا رابطهٔ سلامت',
      substance: 'مادهٔ مغذی، ماده، غذا یا دسته', claim: 'ادعای مجاز', relationship: 'رابطهٔ سلامت',
      note: 'ادعاهای مجاز برگرفته از فهرست رسمی (Register) ادعاهای تغذیه‌ای و سلامت اتحادیهٔ اروپا (مقررات (EC) شمارهٔ 1924/2006)؛ هر ادعا شرایط استفادهٔ خاص خود را دارد. پیش از استناد، فهرست رسمی را بررسی کنید.', source: 'فهرست رسمی اتحادیهٔ اروپا',
    },
    news: {
      title: 'اخبار امروز دارو', category: 'مقالات', action: 'آرشیو مقالات',
      lede: (d: string) => `تازه‌ترین اخبار صنعت دارو و بازار داروی ایران از رسانه‌های تخصصی فارسی‌زبان. آخرین خبر: ${d}.`,
      ledeEmpty: 'تازه‌ترین اخبار صنعت دارو و بازار داروی ایران از رسانه‌های تخصصی فارسی‌زبان.',
      globalTitle: 'اخبار داروی ایران', globalLede: 'تأمین، قیمت‌گذاری، کمبودها و تصمیم‌های سازمان غذا و دارو.',
      chinaKicker: 'روند در چین', chinaTitle: 'اخبار فرآورده‌های دارویی و مواد مؤثرهٔ چین', chinaLede: 'فرآورده‌های دارویی و مواد مؤثره.',
      readAt: 'مطالعه در', empty: 'نخستین گزیدهٔ خبری پس از به‌روزرسانی زمان‌بندی‌شدهٔ بعدی نمایش داده می‌شود.',
      note: 'هر چهار ساعت به‌صورت خودکار به‌روز می‌شود. تیترها، خلاصه‌ها و تصاویر متعلق به رسانه‌های نام‌برده است و انتخاب خبرها به‌منزلهٔ تأیید یا نظر هانیا پرسان دارو نیست.', archiveLink: 'مقالات خود ما در آرشیو مقالات است.',
    },
    supplements: {
      title: 'فهرست مرجع مواد اولیهٔ مکمل', entries: 'ماده', search: 'جست‌وجو بر اساس نام، شکل یا کاربرد', filterLabel: 'فیلتر گروه', all: 'همه',
      g: { vitamins: 'ویتامین‌ها', minerals: 'مواد معدنی', lipids: 'امگا-۳ و چربی‌ها', amino: 'اسیدهای آمینه و پروتئین‌ها', gut: 'پروبیوتیک، فیبر و آنزیم', botanicals: 'گیاهان دارویی و عصاره‌ها', nutraceuticals: 'نوتراسوتیکال', blends: 'ترکیب‌ها و فرم‌ها' },
      ingredient: 'ماده', category: 'دسته', forms: 'شکل‌ها و منابع رایج', use: 'کاربرد معمول',
      note: 'مواد اولیه اصلی مکمل‌های دارویی، غذایی و ورزشی، همراه با تمام مستندات و گواهی های استاندارد به تمام شکل‌هایی که در بازار عرضه می‌شوند. با ما در تماس باشید: گرید، استاندارد، مستندات و وضعیت رگولاتوری هر ماده در بازار هدف برای هر درخواست به صورت اختصاصی تأیید می‌شود.',
    },
    excipientCats: {
      title: 'مواد جانبی بر اساس کاربرد', lede: 'هجده دسته، هر یک همراه با پرکاربردترین مواد آن. برای فیلتر کردن فهرست کامل، یکی را انتخاب کنید.',
      seeAll: 'همه در فهرست', all: 'همه', other: 'سایر', inList: (n: string) => `${n} مورد در فهرست`,
    },
    molecule: {
      kicker: 'مرجع مواد مؤثره', range: 'فهرست مرجع مواد مؤثره', cas: 'شمارهٔ CAS', formula: 'فرمول مولکولی', mw: 'وزن مولکولی',
      enquire: 'استعلام این ماده', back: 'بازگشت به فهرست مرجع', structureCaption: 'ساختار دوبعدی (PubChem)', noStructure: 'ساختار در دسترس نیست',
      about: 'دربارهٔ این مولکول', source: 'منبع', identifiers: 'شناسه‌ها', iupac: 'نام IUPAC', otherCas: 'سایر شماره‌های CAS ثبت‌شده', synonyms: 'نام‌های دیگر',
      properties: 'ویژگی‌های محاسبه‌شده', hbd: 'دهندهٔ پیوند هیدروژنی', hba: 'گیرندهٔ پیوند هیدروژنی', rotb: 'پیوندهای قابل چرخش', propsNote: 'محاسبه‌شده توسط PubChem برای ساختار مادر؛ گریدها، پلی‌مورف‌ها و نمک‌ها متفاوت‌اند.',
      sourcing: 'آنچه برای استعلام نیاز داریم', sourcingPoints: ['گرید و فارماکوپه (USP، Ph. Eur.، BP، JP، استاندارد اختصاصی سازنده)', 'مقدار، بسته‌بندی و بازار مقصد', 'مستندات: CoA، وضعیت DMF/CEP، گواهی GMP، پایداری'],
      related: 'موارد مرتبط در فهرست', note: 'داده‌های شیمیایی این صفحه از PubChem (کتابخانهٔ ملی پزشکی آمریکا) گرفته شده و فقط برای شناسایی است. هانیا پرسان دارو موجودی همهٔ مواد فهرست را ندارد؛ موجودی، گرید، مستندات و وضعیت رگولاتوری برای هر استعلام تأیید می‌شود.',
      parentNote: (q: string) => `ساختار و ویژگی‌های نمایش‌داده‌شده مربوط به ترکیب مادر (${q}) است؛ شکل نمک یا هیدرات موجود در فهرست ما ممکن است وزن مولکولی و شمارهٔ CAS متفاوتی داشته باشد.`,
      ctaTitle: 'گرید، مقدار و بازار را به ما بگویید.',
    },
    apiClasses: {
      title: 'مواد مؤثره بر اساس گروه درمانی', lede: 'فهرست بر اساس گروه اصلی ATC، همراه با مولکول‌هایی که در هر گروه بیش از همه درخواست می‌شوند. برای فیلتر کردن فهرست زیر، یک گروه را انتخاب کنید.',
      inList: (n: string) => `${n} مورد در فهرست`, unclassified: 'هنوز طبقه‌بندی‌نشده',
    },
    product: {
      kicker: 'مرجع فرآورده‌های دارویی', registered: 'در سبد هانیا پرسان دارو', list: 'فهرست مرجع فرآورده‌های دارویی', code: 'کد فهرست', salt: 'شکل نمک', class: 'دستهٔ فارماکولوژیک',
      enquire: 'استعلام این محصول', back: 'بازگشت به فهرست', boxed: 'هشدار کادر سیاه (Boxed Warning)', what: 'چیست و چگونه اثر می‌کند', moaClass: 'گروه بر اساس مکانیسم اثر',
      indications: 'موارد مصرف', dosage: 'مقدار و نحوهٔ مصرف (خلاصه)', contra: 'موارد منع مصرف', warnings: 'هشدارها و احتیاط‌ها', pregnancy: 'مصرف در بارداری', storage: 'شرایط نگهداری و نحوهٔ عرضه',
      source: 'منبع', editorialSource: 'منبع: خلاصهٔ مرجع تهیه‌شده بر پایهٔ SmPC/EPAR اروپا، BNF و فرمولاری الگوی WHO. اطلاعات تأییدشدهٔ محصول در ایران ملاک است.', sourceNote: 'خلاصه و کوتاه‌شده؛ متن کامل بروشور ملاک است. ثبت، موارد مصرف و برچسب‌گذاری در ایران ممکن است متفاوت باشد.',
      noInfo: 'اطلاعات این محصول در حال آماده‌سازی است. از ما بپرسید تا خلاصهٔ ویژگی‌های محصول را برایتان بفرستیم.',
      thisEntry: 'این مورد', form: 'شکل دارویی', route: 'راه مصرف', strength: 'دوز', pack: 'بسته / حجم', activeIngredient: 'مادهٔ مؤثره',
      sourcing: 'آنچه برای استعلام نیاز داریم', sourcingPoints: ['مقدار و برنامهٔ تحویل', 'بازار و وضعیت ثبت (IRC، مناقصهٔ بیمارستانی، واردات فوریتی)', 'مستندات: CPP/GMP، CoA، پایداری، زبان بسته‌بندی'],
      otherForms: 'سایر اشکال همین مادهٔ مؤثره', note: ['اطلاعات مرجع رگولاتوری برای استعلام‌های حرفه‌ای تأمین و ثبت است، نه توصیهٔ پزشکی یا تبلیغ!', 'اطلاعات دارویی فوق از برچسب‌های رسمی FDA آمریکا (در دسترس عموم، از طریق openFDA و DailyMed) خلاصه شده و جایگزین برچسب تأییدشدهٔ محصول در ایران نیست.', 'موجودی، مبدأ و مستندات برای هر استعلام جداگانه تأیید می‌شود.'] as string | string[],
      ctaTitle: 'مقدار، بازار و زمان‌بندی را به ما بگویید.',
    },
    notFound: { title: 'صفحهٔ مورد نظر یافت نشد.', text: 'نشانی شاید تغییر کرده یا هرگز وجود نداشته است. محصولات، خدمات و راه‌های تماس یک کلیک فاصله دارند.', home: 'بازگشت به صفحهٔ اصلی', contact: 'تماس با هانیا پرسان دارو' },
    dateLocale: 'fa-IR',
  },
};
export type UI = typeof base.en;
export const ui: Record<Lang, UI> = { en: base.en, fa: base.fa as UI, zh, tr, ru };
export const t = (lang: Lang): UI => ui[lang];
