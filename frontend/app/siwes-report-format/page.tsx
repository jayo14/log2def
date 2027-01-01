import Link from 'next/link';
import { GuidePage } from '@/components/guide/GuidePage';
import { CHAPTERS } from '@/components/landing/content';
import { PAGES, pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(PAGES.format, 'article');

const NUMBERS = ['One', 'Two', 'Three', 'Four'];

// Mirrors formatting_spec in backend/api/templates/lasustech_cs_v2.json.
const LAYOUT = [
  ['Paper', 'A4'],
  ['Font', 'Times New Roman, 12pt'],
  ['Line spacing', '1.5'],
  ['Alignment', 'Justified'],
  ['Margins', '2.54 cm (1 inch) on every side'],
  ['Chapter headings', 'Bold, capitals, centred'],
  ['Front page numbers', 'Roman numerals: i, ii, iii'],
  ['Chapter page numbers', 'Ordinary numbers, starting again at 1'],
];

const FRONT = [
  ['Title page', 'Your name, matric number, department, company and training dates.'],
  ['Certification', 'States that you completed the training, with your name, matric number, company and duration.'],
  ['Dedication', 'Optional.'],
  ['Acknowledgement', 'Optional. Thank the people who helped you.'],
  ['Abstract', 'Optional. A short summary of the whole report.'],
  ['Table of contents', 'Every heading with its page number.'],
];

export default function FormatPage() {
  return (
    <GuidePage
      page={PAGES.format}
      heading="What is the format of a SIWES report?"
      answer="A SIWES technical report has front pages, numbered chapters, then references and appendices. In the four-chapter format, chapter one introduces SIWES, chapter two describes the company, chapter three covers the work you did, and chapter four closes with a summary, conclusion and recommendations. Schools differ, so check your department’s guide first."
      glance={[
        'Front pages come first: title page, certification and table of contents.',
        'Chapter three is the heart of the report, because it is your own work.',
        'Common layout: A4, Times New Roman 12pt, 1.5 line spacing.',
        'Some departments ask for a different number of chapters or a wider left margin for binding.',
      ]}
      article
      related={[PAGES.fromLogbook, PAGES.home]}
    >
      <section>
        <h2>What goes in each chapter?</h2>
        <p>
          Each chapter answers one question: what SIWES is, where you trained, what you did, and what you learned from
          it. This is the structure Log2Def uses. It was first built for LASUSTECH.
        </p>
        <div className="gd-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Chapter</th>
                <th scope="col">Covers</th>
                <th scope="col">Sections</th>
              </tr>
            </thead>
            <tbody>
              {CHAPTERS.map((chapter, i) => (
                <tr key={chapter.tab}>
                  <th scope="row">{NUMBERS[i]}</th>
                  <td>{chapter.title}</td>
                  <td>{chapter.sections.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2>What order do the front pages go in?</h2>
        <p>Put them before chapter one, in this order. Leave out the optional ones if your department does not ask.</p>
        <ol className="gd-steps">
          {FRONT.map(([name, text]) => (
            <li key={name}>
              <b>{name}.</b> {text}
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2>What font, spacing and margins should you use?</h2>
        <p>
          These are the settings in every report Log2Def exports. If your department gives different ones, follow your
          department.
        </p>
        <div className="gd-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Setting</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {LAYOUT.map(([name, value]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2>How do you fill chapter three?</h2>
        <p>
          Start from your logbook, not from memory. Group your entries into duties, activities, skills, tools,
          challenges and solutions, then write each group in full sentences. See{' '}
          <Link href={PAGES.fromLogbook.path}>how to write a SIWES report from your logbook</Link> for the steps and
          examples.
        </p>
      </section>
    </GuidePage>
  );
}
