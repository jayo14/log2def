import { CHAPTERS, FAQS } from '@/components/landing/content';
import { CONTACT_EMAIL, DIGITAL_PRICE_NGN, PAGES, SITE_SUMMARY, absoluteUrl } from '@/lib/site';

const BODY = `# Log2Def

> ${SITE_SUMMARY}

Log2Def is an independent web app for students in Nigeria. It is not an official university or Industrial Training Fund (ITF) service. SIWES is the Students' Industrial Work Experience Scheme.

## Features

- Reads logbook photos, scans, PDFs, Word files and typed notes, up to 25 MB each
- Highlights words it could not read for the student to correct
- Asks for company and training details missing from the logbook
- Editor for every section, with autosave and version history
- Exports Word and PDF: A4, Times New Roman 12pt, 1.5 line spacing, 1 inch margins

## Report structure

${CHAPTERS.map((c) => `- Chapter ${c.tab}: ${c.title} (${c.sections.join(', ')})`).join('\n')}

## Price

- Building and reading a report: free
- Downloading it in Word and PDF: NGN ${DIGITAL_PRICE_NGN.toLocaleString('en')}

## Pages

${Object.values(PAGES)
  .map((p) => `- [${p.name}](${absoluteUrl(p.path)}): ${p.answers}`)
  .join('\n')}

## Contact

${CONTACT_EMAIL}

## Common questions

${FAQS.map(({ q, a }) => `### ${q}\n\n${a}`).join('\n\n')}
`;

export function GET() {
  return new Response(BODY, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
