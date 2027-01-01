import Link from 'next/link';
import { GuidePage } from '@/components/guide/GuidePage';
import { PAGES, pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(PAGES.fromLogbook, 'article');

const STEPS = [
  ['Put your entries in order', 'Arrange them by week and mark any gaps or words you cannot read while you still remember the work.'],
  ['Group what you did', 'Sort entries into duties, activities, skills, tools, challenges and solutions. These become the sections of chapter three.'],
  ['Turn notes into sentences', 'Say what you did, what you used and what came of it. Write in the past tense.'],
  ['Collect the company facts', 'Find out what the company does, when it started, its main departments and who you reported to. These fill chapter two.'],
  ['Pair each challenge with its solution', 'Name one real problem, then say how it was handled. Only use problems you actually met.'],
  ['Write the closing chapter last', 'Summarise the training, draw a conclusion and recommend what would have made it better.'],
];

const EXAMPLES = [
  [
    'Wed: terminated cables, tested.',
    'I terminated network cables on the patch panel and tested each one before it was put into use.',
  ],
  [
    'Mounted switch w/ supervisor.',
    'I assisted my supervisor in mounting a new network switch in the server rack.',
  ],
  [
    'Port 12 no link. Changed cable.',
    'Port 12 showed no connection. I replaced the cable, and the connection was restored.',
  ],
];

export default function FromLogbookPage() {
  return (
    <GuidePage
      page={PAGES.fromLogbook}
      heading="How do you write a SIWES report from your logbook?"
      answer="Put your logbook entries in order, group them by type, and rewrite each short note as a full sentence saying what you did, what you used and what happened. Those groups become chapter three. Then add the company details for chapter two and finish with a summary, conclusion and recommendations."
      glance={[
        'Your logbook supplies chapter three, the part examiners can check against your training.',
        'Chapter two needs facts your logbook may not hold, so ask at the company early.',
        'Do not add tools, tasks or results that are not in your logbook.',
      ]}
      article
      related={[PAGES.format, PAGES.home]}
    >
      <section>
        <h2>What are the steps?</h2>
        <p>Work through these in order. Chapter three comes first, because the other chapters depend on it.</p>
        <ol className="gd-steps">
          {STEPS.map(([name, text]) => (
            <li key={name}>
              <b>{name}.</b> {text}
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2>How do you turn a logbook note into a report sentence?</h2>
        <p>
          Keep the facts and add only the words that make them clear. These examples are made up to show the change in
          style.
        </p>
        <div className="gd-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Logbook note</th>
                <th scope="col">Report sentence</th>
              </tr>
            </thead>
            <tbody>
              {EXAMPLES.map(([note, sentence]) => (
                <tr key={note}>
                  <td className="lp-hand">{note}</td>
                  <td>{sentence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2>Can Log2Def do this for you?</h2>
        <p>
          Yes. Photograph or upload your logbook and Log2Def reads the entries, highlights words it could not make out,
          and asks for the company details that are missing. It then drafts all four chapters for you to edit. Building
          and reading the report is free. Downloading it in Word and PDF costs ₦2,000.
        </p>
        <p>
          You still need to check everything. See <Link href="/#how">how Log2Def works</Link>, or the{' '}
          <Link href={PAGES.format.path}>SIWES report format</Link> it follows.
        </p>
      </section>
    </GuidePage>
  );
}
