import type { CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Familjen_Grotesk } from 'next/font/google';
import { AuthRedirect } from '@/components/landing/AuthRedirect';
import { ChapterTabs } from '@/components/landing/ChapterTabs';
import { DefenceSection } from '@/components/landing/DefenceSection';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { ReportSheet, ReviewCard } from '@/components/landing/Mockups';
import { CHAPTERS, FAQS } from '@/components/landing/content';
import studentPhoto from '@/public/landing/student-library.jpg';
import technicianPhoto from '@/public/landing/network-technician.jpg';
import writingPhoto from '@/public/landing/writing-logbook.jpg';
import './landing.css';

const display = Familjen_Grotesk({
  variable: '--font-display',
  subsets: ['latin'],
  display: 'swap',
});

const WORRY =
  'You did months of real work. Now it lives in rushed handwriting, and the report is still a blank page.'.split(' ');

export default function LandingPage() {
  return (
    <div className={`lp ${display.variable}`}>
      <AuthRedirect />

      <nav className="lp-nav" aria-label="Main">
        <Link href="/" className="lp-logo">
          <Image src="/icons/icon-72.png" alt="" width={32} height={32} />
          Log2Def
        </Link>
        <div className="lp-links">
          <a href="#how">How it works</a>
          <a href="#report">The report</a>
          <a href="#price">Price</a>
          <a href="#questions">Questions</a>
        </div>
        <Link href="/login" className="lp-signin">
          Sign in
        </Link>
        <Link href="/register" className="lp-btn">
          Get started
        </Link>
      </nav>

      <header className="lp-hero">
        <div className="lp-wrap lp-intro">
          <h1>
            From <em>logbook</em> <br />
            to finished report.
          </h1>
          <div>
            <p className="lp-lede">
              Photograph your SIWES logbook, check what was read, and get a four-chapter technical report.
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
        <HowItWorks />
      </section>

      <section className="lp-wrap lp-section" id="report">
        <h2>The chapters your coordinator expects.</h2>
        <p className="lp-lede">
          Built on the four-chapter LASUSTECH guideline, with the title page, certification and table of contents in
          front.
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
              <summary>{q}</summary>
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
        <div className="lp-foot">
          <span>Independent app, not an official LASUSTECH portal.</span>
          <span>
            <a href="#how">How it works</a>
            <a href="#price">Price</a>
            <Link href="/login">Sign in</Link>
          </span>
        </div>
        <div className="lp-wordmark" aria-hidden="true">
          Log2Def
        </div>
      </footer>
    </div>
  );
}
