import type { Metadata } from 'next';
import { ICON_FONT_URL } from '@/lib/icon-font';

export const metadata: Metadata = {
  title: 'Report Projects',
  description: 'SIWES technical report projects on Log2Def.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function ProjectsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <link rel="stylesheet" href={ICON_FONT_URL} precedence="default" />
      {children}
    </>
  );
}
