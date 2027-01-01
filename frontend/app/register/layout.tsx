import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Create Your Free SIWES Report Account',
  description:
    'Create a Log2Def account and turn your SIWES logbook into an editable technical report. Free to build and read. Pay ₦2,000 when you download.',
  alternates: { canonical: absoluteUrl('/register') },
  robots: { index: false, follow: true },
};

export default function RegisterLayout({ children }: { children: ReactNode }) {
  return children;
}
