'use client';

import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** Shown, and announced, only when set. */
  error?: string | false;
  /** Sits opposite the label, such as a link. */
  aside?: ReactNode;
}

export function Field({ label, error, aside, type, ...input }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className="au-field">
      <div className="au-label">
        <label htmlFor={id}>{label}</label>
        {aside}
      </div>
      <div className="au-input">
        <input
          {...input}
          id={id}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible(!visible)}
          >
            {visible ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {error && (
        <p className="au-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

export function PasswordRules({ value }: { value: string }) {
  const rules: [string, boolean][] = [
    ['8 characters', value.length >= 8],
    ['A letter', /[a-z]/i.test(value)],
    ['A number', /\d/.test(value)],
  ];
  return (
    <ul className="au-rules" aria-label="Password needs">
      {rules.map(([label, met]) => (
        <li key={label} className={met ? 'au-met' : undefined}>
          {label}
          {met && <span className="sr-only"> (done)</span>}
        </li>
      ))}
    </ul>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return (
    <div role="alert">{children ? <p className="au-alert">{children}</p> : null}</div>
  );
}

export const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const isValidPassword = (value: string) =>
  value.length >= 8 && /[a-z]/i.test(value) && /\d/.test(value);

export const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;
