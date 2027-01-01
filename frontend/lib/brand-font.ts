import { Caveat, Familjen_Grotesk } from 'next/font/google';

const heading = Familjen_Grotesk({
  variable: '--font-display',
  subsets: ['latin'],
  display: 'swap',
});

const handwriting = Caveat({
  variable: '--font-caveat',
  subsets: ['latin'],
  weight: ['500'],
  display: 'swap',
});

/** Fonts for the public pages: headings and logbook handwriting. */
export const display = { variable: `${heading.variable} ${handwriting.variable}` };
