import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Create Account',
  description:
    'Create a Log2Def account and turn your SIWES logbook photos into an editable technical report.',
  alternates: {
    canonical: '/register',
  },
  openGraph: {
    title: 'Create an Account on Log2Def — SIWES Report Platform',
    description:
      'Turn handwritten logbook pages into structured technical reports conforming to institutional guidelines.',
    url: '/register',
  },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
