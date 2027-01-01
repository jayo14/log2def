import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In',
  description:
    'Sign in to Log2Def to continue your SIWES technical report.',
  alternates: {
    canonical: '/login',
  },
  openGraph: {
    title: 'Sign In to Log2Def — SIWES Technical Report Platform',
    description:
      'Pick up your SIWES technical report where you left it.',
    url: '/login',
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
