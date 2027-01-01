import type { Metadata } from 'next';

/**
 * The one public address search engines should index. Every canonical, sitemap
 * entry and structured data id is built from it, so change it only here.
 * The app also answers on log2def.vercel.app.
 */
export const SITE_URL = 'https://log2def.codegallantx.tech';

export const CONTACT_EMAIL = 'contact@codegallantx.tech';

export const SITE_SUMMARY =
  'Log2Def turns a SIWES logbook into an editable four-chapter technical report. Students photograph or upload their logbook, correct any words it could not read, answer a few questions about the company, and download the report in Word and PDF.';

export const DIGITAL_PRICE_NGN = 2000;

export interface PublicPage {
  path: string;
  /** Short name for links and breadcrumbs. */
  name: string;
  title: string;
  description: string;
  /** What the page answers, for llms.txt. */
  answers: string;
  published: string;
  modified: string;
}

/** Every page meant for search. Also drives the sitemap and llms.txt. */
export const PAGES = {
  home: {
    path: '/',
    name: 'Home',
    title: 'SIWES Report Generator: Logbook to Word & PDF | Log2Def',
    description:
      'Photograph your SIWES logbook, check what was read, and get an editable technical report. Free to build, ₦2,000 to download in Word and PDF.',
    answers: 'What Log2Def does, how it works, what the report contains, what it costs, and common questions.',
    published: '2026-12-01',
    modified: '2027-01-01',
  },
  format: {
    path: '/siwes-report-format',
    name: 'SIWES report format',
    title: 'SIWES Report Format: Chapters, Layout and Order | Log2Def',
    description:
      'See a four-chapter SIWES report format: what goes in each chapter, the order of the front pages, and the font, spacing and margins to use.',
    answers: 'Which chapters and front pages a SIWES technical report has, in what order, and how to lay it out.',
    published: '2027-01-01',
    modified: '2027-01-01',
  },
  fromLogbook: {
    path: '/siwes-report-from-logbook',
    name: 'Write a report from your logbook',
    title: 'How to Write a SIWES Report From Your Logbook | Log2Def',
    description:
      'Turn daily SIWES logbook notes into report chapters in six steps, with examples of short entries rewritten as clear technical sentences.',
    answers: 'How to turn daily logbook notes into report chapters, by hand or with Log2Def, with examples.',
    published: '2027-01-01',
    modified: '2027-01-01',
  },
  about: {
    path: '/about',
    name: 'About',
    title: 'About Log2Def: SIWES Reports for Nigerian Students',
    description:
      'Log2Def is an independent web app that helps Nigerian students turn a SIWES logbook into a technical report. See what it does and what it does not do.',
    answers: 'Who Log2Def is for, what it does, and its limits.',
    published: '2027-01-01',
    modified: '2027-01-01',
  },
  privacy: {
    path: '/privacy',
    name: 'Privacy policy',
    title: 'Privacy Policy: How Your Logbook Is Used | Log2Def',
    description:
      'What Log2Def collects from your SIWES logbook and account, which services process it, how long it is kept, and how to have it deleted.',
    answers: 'What data Log2Def collects, who processes it, and how to have it deleted.',
    published: '2027-01-01',
    modified: '2027-01-01',
  },
  terms: {
    path: '/terms',
    name: 'Terms of use',
    title: 'Terms of Use: Accounts, Payment and Reports | Log2Def',
    description:
      'The rules for using Log2Def: your account, your responsibility for the report you submit, what you pay for, and how to get help with a payment.',
    answers: 'The rules for using Log2Def, including payment and responsibility for the submitted report.',
    published: '2027-01-01',
    modified: '2027-01-01',
  },
} satisfies Record<string, PublicPage>;

export const absoluteUrl = (path: string) => (path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`);

const OG_IMAGE = { url: '/og-image.png', width: 1200, height: 630, alt: 'Log2Def, SIWES logbook to technical report' };

export function pageMetadata(page: PublicPage, type: 'website' | 'article' = 'website'): Metadata {
  const url = absoluteUrl(page.path);
  return {
    title: { absolute: page.title },
    description: page.description,
    alternates: { canonical: url },
    openGraph: {
      title: page.title,
      description: page.description,
      url,
      type,
      siteName: 'Log2Def',
      locale: 'en_NG',
      images: [OG_IMAGE],
    },
    twitter: { card: 'summary_large_image', title: page.title, description: page.description, images: [OG_IMAGE.url] },
  };
}

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

/** Organization and WebSite, referenced by every page's graph. */
export const SITE_GRAPH = [
  {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: 'Log2Def',
    url: absoluteUrl('/'),
    logo: { '@type': 'ImageObject', url: `${SITE_URL}/icons/icon-512.png`, width: 512, height: 512 },
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: CONTACT_EMAIL },
  },
  {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: 'Log2Def',
    url: absoluteUrl('/'),
    inLanguage: 'en-NG',
    publisher: { '@id': ORGANIZATION_ID },
  },
];

/** WebPage, plus a breadcrumb on every page below the homepage. */
export function pageGraph(page: PublicPage) {
  const url = absoluteUrl(page.path);
  const isHome = page.path === '/';
  const webPage = {
    '@type': page.path === '/about' ? 'AboutPage' : 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: page.title,
    description: page.description,
    inLanguage: 'en-NG',
    datePublished: page.published,
    dateModified: page.modified,
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': isHome ? `${SITE_URL}/#app` : ORGANIZATION_ID },
    breadcrumb: { '@id': `${url}#breadcrumb` },
  };
  const crumbs = isHome ? [PAGES.home] : [PAGES.home, page];
  return [
    webPage,
    {
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: crumbs.map((crumb, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: crumb.name,
        item: absoluteUrl(crumb.path),
      })),
    },
  ];
}

export function articleGraph(page: PublicPage, headline: string) {
  const url = absoluteUrl(page.path);
  return {
    '@type': 'Article',
    '@id': `${url}#article`,
    headline,
    description: page.description,
    datePublished: page.published,
    dateModified: page.modified,
    inLanguage: 'en-NG',
    author: { '@id': ORGANIZATION_ID },
    publisher: { '@id': ORGANIZATION_ID },
    mainEntityOfPage: { '@id': `${url}#webpage` },
  };
}
