import type { CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AuthRedirect } from '@/components/landing/AuthRedirect';
import { ChapterTabs } from '@/components/landing/ChapterTabs';
import { DefenceSection } from '@/components/landing/DefenceSection';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { ReportSheet, ReviewCard } from '@/components/landing/Mockups';
import { CHAPTERS, FAQS } from '@/components/landing/content';
import studentPhoto from '@/public/landing/student-library.jpg';
import technicianPhoto from '@/public/landing/network-technician.jpg';
import writingPhoto from '@/public/landing/writing-logbook.jpg';
import { FooterLinks } from '@/components/site/FooterLinks';
import { JsonLd } from '@/components/site/JsonLd';
import { SiteNav } from '@/components/site/SiteNav';
import { display } from '@/lib/brand-font';
import { DIGITAL_PRICE_NGN, PAGES, SITE_URL, absoluteUrl, pageGraph, pageMetadata } from '@/lib/site';
import './brand.css';
import './landing.css';

export const metadata = pageMetadata(PAGES.home);

// Everything below also appears in the visible page.
const APP_SCHEMA = {
  '@type': 'SoftwareApplication',
  '@id': `${SITE_URL}/#app`,
  name: 'Log2Def',
  url: absoluteUrl('/'),
  description: PAGES.home.description,
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Web browser',
  publisher: { '@id': `${SITE_URL}/#organization` },
  offers: {
    '@type': 'Offer',
    name: 'Digital report',
    price: DIGITAL_PRICE_NGN,
    priceCurrency: 'NGN',
    url: `${SITE_URL}/#price`,
  },
};

const FAQ_SCHEMA = {
  '@type': 'FAQPage',
  '@id': `${SITE_URL}/#faq`,
  isPartOf: { '@id': `${SITE_URL}/#webpage` },
  mainEntity: FAQS.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
};

const WORRY =
  'You did months of real work. Now it lives in rushed handwriting, and the report is still a blank page.'.split(' ');

export default function LandingPage() {
  return (
    <div className={`lp ${display.variable}`}>
      <JsonLd graph={[...pageGraph(PAGES.home), APP_SCHEMA, FAQ_SCHEMA]} />
      <AuthRedirect />

      <SiteNav />

      <header className="lp-hero">
        <div className="lp-wrap lp-intro">
          <h1>
            From <em>logbook</em> <br />
            to SIWES report.
          </h1>
          <div>
            <p className="lp-lede">
              Photograph your SIWES logbook, check what was read, and get a four-chapter technical report, whatever your university.
            </p>
            <Link href="/register" className="lp-btn lp-big">
              Start your report
            </Link>
          </div>
        </div>
        <div className="lp-photo">
          <Image
            src={writingPhoto}
            alt="A student writing by hand in a notebook"
            fill
            preload
            fetchPriority="high"
            sizes="100vw"
            placeholder="blur"
          />
          <div className="lp-overlay" aria-hidden="true">
            <ReviewCard />
            <ReportSheet {...CHAPTERS[2].sample} />
          </div>
          <small>Illustrative example</small>
        </div>
      </header>

      <section className="lp-wrap lp-formats" aria-label="Supported files">
        <p>
          <span>Bring</span> <b>Phone photos</b> <b>Scans</b> <b>PDF</b> <b>Word</b> <b>Typed notes</b>
        </p>
        <p>
          <span>Take away</span> <b>Word</b> <b>PDF</b>
        </p>
      </section>

      <section className="lp-wrap lp-worry">
        <p>
          {WORRY.map((word, i) => (
            <span key={i} style={{ '--i': i / WORRY.length } as CSSProperties}>
              {word}{' '}
            </span>
          ))}
        </p>
      </section>

      <section className="lp-wrap lp-section" id="how">
        <h2>Four steps, mostly checking.</h2>
        <p className="lp-lede">
          Log2Def turns a SIWES logbook into a technical report by reading your pages, asking about anything missing,
          and drafting each chapter from what you confirm. You check its reading before it writes, and you can edit
          every section after.
        </p>
        <HowItWorks />
      </section>

      <section className="lp-wrap lp-section" id="report">
        <h2>Every chapter, from your own work.</h2>
        <p className="lp-lede">
          A four-chapter SIWES report, with the title page, certification and table of contents in front. Need a
          different layout? Change it in Word. See the full{' '}
          <Link href={PAGES.format.path}>SIWES report format</Link>, or{' '}
          <Link href={PAGES.fromLogbook.path}>how to write it from your logbook</Link>.
        </p>
        <div className="lp-report">
          <ChapterTabs />
          <div className="lp-side">
            <Image
              src={technicianPhoto}
              alt="A technician fitting network equipment into a rack"
              fill
              sizes="(max-width: 900px) 100vw, 40vw"
              placeholder="blur"
            />
          </div>
        </div>
      </section>

      <DefenceSection />

      <section className="lp-wrap lp-section" id="price">
        <h2>Read it first. Pay to download.</h2>
        <p className="lp-lede">
          Building and reading your report is free. Downloading it costs ₦2,000, which covers both the Word and PDF
          files.
        </p>
        <div className="lp-prices">
          <div className="lp-price lp-dark">
            <h3>Digital report</h3>
            <p className="lp-amount">₦2,000</p>
            <ul>
              <li>Word file you can edit</li>
              <li>PDF ready to print</li>
              <li>Card or bank transfer</li>
            </ul>
            <Link href="/register" className="lp-btn lp-big lp-mark">
              Start your report
            </Link>
          </div>
          <div className="lp-price">
            <h3>Printed and bound</h3>
            <p className="lp-amount">₦4,000</p>
            <ul>
              <li>Printed with spiral binding</li>
              <li>Dropped off on LASUSTECH campus</li>
              <li>Ordered from your finished report</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="lp-wrap lp-section lp-questions" id="questions">
        <h2>Questions, answered plainly.</h2>
        <div>
          {FAQS.map(({ q, a }, i) => (
            <details key={q} name="faq" open={i === 0}>
              <summary>
                <h3>{q}</h3>
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="lp-close">
        <div className="lp-close-top">
          <div>
            <h2>Your work is done. Write it up.</h2>
            <Link href="/register" className="lp-btn lp-big lp-mark">
              Start your report
            </Link>
          </div>
          <div className="lp-close-photo">
            <Image
              src={studentPhoto}
              alt="A smiling student in a library"
              fill
              sizes="(max-width: 900px) 100vw, 45vw"
              placeholder="blur"
            />
          </div>
        </div>
        <FooterLinks />
        <div className="lp-wordmark" aria-hidden="true">
          Log2Def
        </div>
      </footer>
    </div>
  );
}
