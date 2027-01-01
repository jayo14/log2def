import Link from 'next/link';
import { GuidePage } from '@/components/guide/GuidePage';
import { CONTACT_EMAIL, PAGES, pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(PAGES.about);

export default function AboutPage() {
  return (
    <GuidePage
      page={PAGES.about}
      heading="About Log2Def"
      answer="Log2Def is an independent web app for Nigerian students on SIWES, the Students’ Industrial Work Experience Scheme. It reads a student’s logbook and drafts a four-chapter technical report from it, which the student checks, edits and downloads in Word and PDF."
      related={[PAGES.home, PAGES.format, PAGES.fromLogbook]}
    >
      <section>
        <h2>What does Log2Def do?</h2>
        <ul className="gd-list">
          <li>Reads photos, scans, PDFs, Word files and typed notes, up to 25 MB each.</li>
          <li>Highlights words it could not read, so you can correct them.</li>
          <li>Asks for company and training details your logbook does not include.</li>
          <li>Drafts the report and lets you edit every section.</li>
          <li>Exports Word and PDF files.</li>
        </ul>
      </section>
      <section>
        <h2>What does it not do?</h2>
        <ul className="gd-list">
          <li>It does not replace your department’s submission process or your supervisor’s review.</li>
          <li>It does not know your department’s own rules. Every report uses one layout, first built for LASUSTECH.</li>
          <li>It can make mistakes. Read the whole report before you submit it.</li>
        </ul>
      </section>
      <section>
        <h2>Is Log2Def connected to a university or the ITF?</h2>
        <p>
          No. Log2Def is not run or endorsed by LASUSTECH, any other university, or the Industrial Training Fund. For
          what it costs and how it works, see <Link href="/#price">pricing</Link> and{' '}
          <Link href="/#questions">common questions</Link>.
        </p>
      </section>
      <section>
        <h2>How do you contact Log2Def?</h2>
        <p>
          Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> about your account, a payment, or your data.
        </p>
      </section>
    </GuidePage>
  );
}
