import type { ReactNode } from 'react';
import Link from 'next/link';
import { FooterLinks } from '@/components/site/FooterLinks';
import { JsonLd } from '@/components/site/JsonLd';
import { SiteNav } from '@/components/site/SiteNav';
import { display } from '@/lib/brand-font';
import { PAGES, articleGraph, pageGraph, type PublicPage } from '@/lib/site';
import '@/app/brand.css';
import '@/app/guide.css';

interface GuidePageProps {
  page: PublicPage;
  heading: string;
  /** Direct answer to the page's main question, shown first. */
  answer: string;
  glance?: string[];
  article?: boolean;
  related: PublicPage[];
  children: ReactNode;
}

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));

export function GuidePage({ page, heading, answer, glance, article, related, children }: GuidePageProps) {
  return (
    <div className={`lp gd ${display.variable}`}>
      <JsonLd graph={[...pageGraph(page), ...(article ? [articleGraph(page, heading)] : [])]} />
      <SiteNav />
      <article className="gd-body">
        <nav className="gd-crumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/">{PAGES.home.name}</Link>
            </li>
            <li aria-current="page">{page.name}</li>
          </ol>
        </nav>
        <header>
          <h1>{heading}</h1>
          <p className="lp-lede">{answer}</p>
          <p className="gd-date">
            By Log2Def. Last updated <time dateTime={page.modified}>{formatDate(page.modified)}</time>.
          </p>
        </header>
        {glance && (
          <aside className="gd-glance" aria-labelledby="glance">
            <h2 id="glance">At a glance</h2>
            <ul>
              {glance.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </aside>
        )}
        {children}
        <section className="gd-related" aria-labelledby="related">
          <h2 id="related">Read next</h2>
          <ul>
            {related.map((item) => (
              <li key={item.path}>
                <Link href={item.path}>
                  {item.path === '/' ? 'How Log2Def builds a SIWES report' : item.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </article>
      <footer className="gd-close">
        <p className="gd-cta">Have your logbook ready?</p>
        <Link href="/register" className="lp-btn lp-big lp-mark">
          Start your report
        </Link>
        <FooterLinks />
      </footer>
    </div>
  );
}
