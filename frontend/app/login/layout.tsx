import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Sign In to Your SIWES Report Projects',
  description:
    'Sign in to Log2Def to pick up your SIWES technical report where you left it, correct logbook entries, edit chapters and download your files.',
  alternates: { canonical: absoluteUrl('/login') },
  robots: { index: false, follow: true },
};

export default function LoginLayout({ children }: { children: ReactNode }) {
  return children;
}
