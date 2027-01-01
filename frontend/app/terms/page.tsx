import Link from 'next/link';
import { GuidePage } from '@/components/guide/GuidePage';
import { CONTACT_EMAIL, PAGES, pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(PAGES.terms);

const Email = () => <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

export default function TermsPage() {
  return (
    <GuidePage
      page={PAGES.terms}
      heading="Terms of use"
      answer="By creating a Log2Def account, you agree to these terms. In short: use your own logbook, check the report before you submit it, and pay only when you want to download or print it. You are responsible for what you hand in."
      related={[PAGES.privacy, PAGES.about]}
    >
      <section>
        <h2>What does Log2Def provide?</h2>
        <p>
          Log2Def reads your SIWES logbook and drafts a technical report for you to check and edit. It is independent. It
          is not run or endorsed by any university or the Industrial Training Fund.
        </p>
      </section>
      <section>
        <h2>What are you responsible for?</h2>
        <ul className="gd-list">
          <li>Give accurate details, and keep your password private.</li>
          <li>Upload only your own logbook and files you are allowed to use.</li>
          <li>Do not use Log2Def to report work you did not do.</li>
          <li>Follow your school’s rules, including any rules on using AI.</li>
          <li>Read and correct the whole report before you submit it.</li>
          <li>Do not try to break into, overload or copy the service.</li>
        </ul>
      </section>
      <section>
        <h2>Who owns your work?</h2>
        <p>
          You keep the rights to your logbook, files and report. You allow us to store and process them, as the{' '}
          <Link href={PAGES.privacy.path}>privacy policy</Link> explains, so that we can provide the service.
        </p>
      </section>
      <section>
        <h2>What do you pay for?</h2>
        <p>
          Building and reading a report is free. A one-off payment of ₦2,000 unlocks the Word and PDF downloads for one
          report. Printing and spiral binding with LASUSTECH campus delivery costs ₦4,000. Prices can change, but not for
          an order you have already paid for.
        </p>
      </section>
      <section>
        <h2>What if something goes wrong with a payment?</h2>
        <p>
          If you paid and cannot download your report, were charged twice, or did not receive a printed order, email{' '}
          <Email /> with your order reference. We will fix the problem or discuss a refund. Nothing here removes your
          rights under Nigerian consumer law.
        </p>
      </section>
      <section>
        <h2>What do we not promise?</h2>
        <p>
          AI can misread handwriting and make mistakes. We do not promise that your school will accept the report, that
          you will get a particular grade, or that the service will always be available. As far as the law allows, we are
          not responsible for losses that come from submitting a report you did not check.
        </p>
      </section>
      <section>
        <h2>Can an account be closed?</h2>
        <p>
          You can ask us to close yours at any time. We may suspend an account that breaks these terms or puts other
          students’ data at risk.
        </p>
      </section>
      <section>
        <h2>Which law applies?</h2>
        <p>
          The laws of Nigeria apply. If we change these terms, we will update this page and the date at the top.
          Questions go to <Email />.
        </p>
      </section>
    </GuidePage>
  );
}
