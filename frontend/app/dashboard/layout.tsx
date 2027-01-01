import type { Metadata } from 'next';
import { ICON_FONT_URL } from '@/lib/icon-font';

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Your SIWES logbooks and technical reports.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function DashboardLayout({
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
