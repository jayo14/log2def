import { GuidePage } from '@/components/guide/GuidePage';
import { CONTACT_EMAIL, PAGES, pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(PAGES.privacy);

const SERVICES = [
  ['Google Gemini', 'Reads your logbook pages and helps draft the report', 'Page images, logbook text and report details'],
  ['Cloud hosting, database and file storage', 'Runs the site and stores your account, files and reports', 'Everything you add'],
  ['Squad', 'Takes payments', 'Your email, the amount and your payment details'],
  ['Resend', 'Sends password reset emails', 'Your email address'],
  ['Telegram', 'Tells our team about a new payment or delivery', 'Your name, order, phone number and delivery address, if given'],
  ['Google Fonts', 'Supplies icons for the site', 'Your IP address and browser details'],
];

const Email = () => <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

export default function PrivacyPage() {
  return (
    <GuidePage
      page={PAGES.privacy}
      heading="Privacy policy"
      answer="Log2Def collects the details, logbook pages and answers you give it so it can build your report. Outside services, including Google Gemini, process some of that data for us. We do not sell it. You can ask us to send you a copy or delete it at any time."
      related={[PAGES.terms, PAGES.about]}
    >
      <section>
        <h2>What do we collect?</h2>
        <ul className="gd-list">
          <li>
            <b>Account:</b> your name, email, school and a protected form of your password.
          </li>
          <li>
            <b>Report details:</b> matric number, department, training dates, company details and supervisors’ names.
          </li>
          <li>
            <b>Logbook and files:</b> the pages and images you upload, including any signatures or stamps on them, and
            the text read from them.
          </li>
          <li>
            <b>Reports:</b> drafts, your edits, earlier versions and exported files.
          </li>
          <li>
            <b>Payments:</b> amount, status and reference. For printed delivery, also your name, phone number and
            address. Squad handles your card details. We do not store your full card number.
          </li>
          <li>
            <b>Use of the app:</b> which report steps you open, finish or skip.
          </li>
        </ul>
        <p>Your logbook may name other people. Only upload details you are allowed to share.</p>
      </section>
      <section>
        <h2>Why do we use it?</h2>
        <p>
          To provide the service you signed up for: to build your report, take payment, deliver orders, reset passwords
          and answer you. We also use it to keep the service secure and to see where students get stuck.
        </p>
      </section>
      <section>
        <h2>Who else processes it?</h2>
        <p>
          These services receive only what their job needs. Some are outside Nigeria, so your data may be processed in
          other countries.
        </p>
        <div className="gd-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">What it does</th>
                <th scope="col">What it receives</th>
              </tr>
            </thead>
            <tbody>
              {SERVICES.map(([name, purpose, data]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{purpose}</td>
                  <td>{data}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>We may also share data when the law requires it.</p>
      </section>
      <section>
        <h2>What is stored on your device?</h2>
        <p>
          Your browser keeps you signed in, remembers your current report, and holds logbook pages that are waiting to
          upload. We do not use advertising cookies. Signing out removes your sign-in details from the device.
        </p>
      </section>
      <section>
        <h2>How long do we keep it?</h2>
        <p>
          We keep your data until you delete it or ask us to. Deleting a report in the app also deletes its uploaded and
          exported files. Files from reports deleted before January 2027 may still be in storage. Email <Email /> to
          have those, or your whole account, deleted. We keep payment records, including delivery details, after a
          report or account is deleted, so we can handle refunds and keep accounts.
        </p>
      </section>
      <section>
        <h2>What are your rights?</h2>
        <p>
          You can ask to see, correct, move or delete your data, or object to how we use it. Email <Email /> from the
          address on your account. You can also complain to the Nigeria Data Protection Commission.
        </p>
      </section>
      <section>
        <h2>What if this policy changes?</h2>
        <p>We will update this page and the date at the top.</p>
      </section>
    </GuidePage>
  );
}
