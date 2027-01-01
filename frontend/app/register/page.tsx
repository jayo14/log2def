'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/AuthShell';
import {
  Field,
  FormError,
  PasswordRules,
  errorMessage,
  isValidEmail,
  isValidPassword,
} from '@/components/auth/fields';
import { ReviewCard } from '@/components/landing/Mockups';
import { useAuth } from '@/lib/auth-context';
import writingPhoto from '@/public/landing/writing-logbook.jpg';

const SCHOOLS = ['LASUSTECH', 'Another Nigerian university', 'Polytechnic or college'];

export default function RegisterPage() {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [school, setSchool] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setError('');
    if (!fullName.trim() || !school || !isValidEmail(email) || !isValidPassword(password) || !agreed) return;

    setLoading(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        preferred_university: school,
        password,
        password_confirm: password,
      });
    } catch (err) {
      setError(errorMessage(err, 'Could not create your account. Check your details and try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell photo={writingPhoto} photoAlt="A student writing by hand in a notebook" overlay={<ReviewCard />}>
      <form noValidate onSubmit={submit}>
        <h1>Start your report.</h1>
        <p className="lp-lede">Free to build. Pay when you download.</p>
        <FormError>{error}</FormError>
        <Field
          label="Full name"
          type="text"
          placeholder="As it appears on your logbook"
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={submitted && !fullName.trim() && 'Enter your full name.'}
        />
        <div className="au-field">
          <div className="au-label">
            <label htmlFor="school">School</label>
          </div>
          <div className="au-input au-select">
            <select
              id="school"
              value={school}
              aria-invalid={submitted && !school}
              aria-describedby={submitted && !school ? 'school-error' : undefined}
              onChange={(e) => setSchool(e.target.value)}
            >
              <option value="" disabled>
                Choose your school
              </option>
              {SCHOOLS.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          {submitted && !school && (
            <p className="au-error" id="school-error">
              Choose your school.
            </p>
          )}
        </div>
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
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={submitted && !isValidPassword(password) && 'Use at least 8 characters with a letter and a number.'}
        />
        <PasswordRules value={password} />
        <label className="au-check">
          <input
            type="checkbox"
            checked={agreed}
            aria-invalid={submitted && !agreed}
            aria-describedby={submitted && !agreed ? 'agree-error' : undefined}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          <span>
            I agree to the{' '}
            <Link href="/terms" target="_blank">
              terms
            </Link>{' '}
            and{' '}
            <Link href="/privacy" target="_blank">
              privacy policy
            </Link>
            , and I’ll verify all generated content before submission.
          </span>
        </label>
        {submitted && !agreed && (
          <p className="au-error" id="agree-error">
            Tick the box to continue.
          </p>
        )}
        <button className="lp-btn lp-big" type="submit" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </button>
        <p className="au-alt">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
