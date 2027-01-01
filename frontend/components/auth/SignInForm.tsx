'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Field, FormError, errorMessage, isValidEmail } from './fields';

export function SignInForm({ onForgot }: { onForgot: () => void }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setError('');
    if (!isValidEmail(email) || !password.trim()) return;

    setLoading(true);
    try {
      await login({ username: email.trim(), password });
    } catch (err) {
      setError(errorMessage(err, 'Sign in failed. Check your email and password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form noValidate onSubmit={submit}>
      <h1>Welcome back.</h1>
      <p className="lp-lede">Pick up your report where you left it.</p>
      <FormError>{error}</FormError>
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={submitted && !isValidEmail(email) && 'Enter a valid email address.'}
      />
      <Field
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={submitted && !password.trim() && 'Enter your password.'}
        aside={
          <button type="button" className="au-link" onClick={onForgot}>
            Forgot password?
          </button>
        }
      />
      <button className="lp-btn lp-big" type="submit" disabled={loading}>
        {loading ? 'Signing in…' : 'Sign in'}
      </button>
      <p className="au-alt">
        New to Log2Def? <Link href="/register">Create an account</Link>
      </p>
    </form>
  );
}
