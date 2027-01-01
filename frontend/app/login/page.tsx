'use client';

import { useEffect, useState } from 'react';
import { AuthShell } from '@/components/auth/AuthShell';
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm';
import { SignInForm } from '@/components/auth/SignInForm';
import { CHAPTERS } from '@/components/landing/content';
import { ReportSheet } from '@/components/landing/Mockups';
import studentPhoto from '@/public/landing/student-library.jpg';

type View = 'signin' | 'forgot' | 'reset';

/** Reads the view from #forgot, #reset, ?view= or the emailed ?token= link. */
function readLocation(): { view: View; token: string } {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token') ?? '';
  const name = window.location.hash.replace(/^#\/?/, '') || params.get('view');
  if (token || name === 'reset') return { view: 'reset', token };
  return { view: name === 'forgot' ? 'forgot' : 'signin', token: '' };
}

export default function LoginPage() {
  const [{ view, token }, setState] = useState<{ view: View; token: string }>({ view: 'signin', token: '' });

  useEffect(() => {
    const sync = () => setState(readLocation());
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  // Replaces the whole URL, so a used reset token does not linger in it.
  const go = (next: View) => {
    window.history.pushState(null, '', next === 'signin' ? '/login' : `/login#${next}`);
    setState({ view: next, token: '' });
  };

  return (
    <AuthShell
      photo={studentPhoto}
      photoAlt="A smiling student in a library"
      overlay={<ReportSheet {...CHAPTERS[2].sample} />}
    >
      {view === 'signin' && <SignInForm onForgot={() => go('forgot')} />}
      {view === 'forgot' && <ForgotPasswordForm onSignIn={() => go('signin')} onReset={() => go('reset')} />}
      {view === 'reset' && <ResetPasswordForm key={token} initialToken={token} onSignIn={() => go('signin')} />}
    </AuthShell>
  );
}
