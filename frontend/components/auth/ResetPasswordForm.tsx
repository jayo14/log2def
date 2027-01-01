'use client';

import { useState, type FormEvent } from 'react';
import { authApi } from '@/lib/api';
import { Field, FormError, PasswordRules, errorMessage, isValidPassword } from './fields';

interface ResetPasswordFormProps {
  /** Comes from the emailed link. Empty when the student pastes the code. */
  initialToken: string;
  onSignIn: () => void;
}

export function ResetPasswordForm({ initialToken, onSignIn }: ResetPasswordFormProps) {
  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setError('');
    if (!token.trim() || !isValidPassword(password) || password !== confirm) return;

    setLoading(true);
    try {
      await authApi.confirmPasswordReset({ token: token.trim(), password, password_confirm: confirm });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err, 'Could not update your password. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div>
        <h1>Password updated.</h1>
        <p className="lp-lede" role="status">
          Sign in with your new password to continue your report.
        </p>
        <button type="button" className="lp-btn lp-big" onClick={onSignIn}>
          Continue to sign in
        </button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit}>
      <h1>Choose a new password.</h1>
      <FormError>{error}</FormError>
      {!initialToken && (
        <Field
          label="Reset code"
          type="text"
          autoComplete="one-time-code"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          error={submitted && !token.trim() && 'Paste the code from your email.'}
        />
      )}
      <Field
        label="New password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={submitted && !isValidPassword(password) && 'Use at least 8 characters with a letter and a number.'}
      />
      <PasswordRules value={password} />
      <Field
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        error={submitted && password !== confirm && 'The passwords don’t match.'}
      />
      <button className="lp-btn lp-big" type="submit" disabled={loading}>
        {loading ? 'Updating…' : 'Update password'}
      </button>
      <p className="au-alt">
        <button type="button" className="au-link" onClick={onSignIn}>
          Back to sign in
        </button>
      </p>
    </form>
  );
}
