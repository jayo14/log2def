'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { authApi } from '@/lib/api';
import { Field, FormError, errorMessage, isValidEmail } from './fields';

interface ForgotPasswordFormProps {
  onSignIn: () => void;
  onReset: () => void;
}

export function ForgotPasswordForm({ onSignIn, onReset }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const send = async () => {
    setError('');
    setLoading(true);
    try {
      await authApi.requestPasswordReset(email.trim());
      setSent(true);
      setWait(30);
    } catch (err) {
      setError(errorMessage(err, 'Could not send the reset link. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (isValidEmail(email)) send();
  };

  if (sent) {
    return (
      <div>
        <h1>Check your email.</h1>
        <p className="lp-lede" role="status">
          If an account exists for <b>{email.trim()}</b>, a reset link is on its way. Check spam if it does not show up.
        </p>
        <FormError>{error}</FormError>
        <button type="button" className="lp-btn lp-big" onClick={onReset}>
          Enter reset code
        </button>
        <button type="button" className="lp-btn lp-big au-quiet" disabled={wait > 0 || loading} onClick={send}>
          {wait > 0 ? `Send again in ${wait}s` : 'Send again'}
        </button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit}>
      <h1>Forgot your password?</h1>
      <p className="lp-lede">Enter the email you signed up with. We’ll send a link to choose a new one.</p>
      <FormError>{error}</FormError>
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={submitted && !isValidEmail(email) && 'Enter a valid email address.'}
      />
      <button className="lp-btn lp-big" type="submit" disabled={loading}>
        {loading ? 'Sending…' : 'Send reset link'}
      </button>
      <p className="au-alt">
        Remembered it?{' '}
        <button type="button" className="au-link" onClick={onSignIn}>
          Sign in
        </button>
      </p>
    </form>
  );
}
