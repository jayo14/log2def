import { useState } from 'react';
import { COLLEGES, INSTITUTIONS, OTHER, isLasustech } from '../constants';

interface SchoolFieldProps {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
}

/** Picks LASUSTECH, or lets the student type any other school. Never saves the word "Other". */
export function InstitutionField({ id, label, value, onChange }: SchoolFieldProps) {
  const typed = value !== '' && !INSTITUTIONS.includes(value);
  const [choseOther, setChoseOther] = useState(false);
  const other = choseOther || typed || value === OTHER;

  return (
    <>
      <select
        id={id}
        aria-label={label}
        value={other ? OTHER : value}
        onChange={(e) => {
          const choice = e.target.value;
          setChoseOther(choice === OTHER);
          onChange(choice === OTHER ? '' : choice);
        }}
      >
        <option value="" disabled>
          Choose your school
        </option>
        {INSTITUTIONS.map((name) => (
          <option key={name} value={name}>
            {name === OTHER ? 'Another school' : name}
          </option>
        ))}
      </select>
      {other && (
        <input
          type="text"
          aria-label="Name of your school"
          placeholder="Full name of your school"
          style={{ marginTop: '8px' }}
          value={value === OTHER ? '' : value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </>
  );
}

/** LASUSTECH students choose from its colleges. Everyone else types their own. */
export function CollegeField({ id, label, value, onChange, institution }: SchoolFieldProps & { institution: string }) {
  if (!isLasustech(institution)) {
    return (
      <input
        id={id}
        aria-label={label}
        type="text"
        placeholder="Faculty or college"
        value={value === OTHER ? '' : value}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  return (
    <select id={id} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="" disabled>
        Choose your college
      </option>
      {value && !COLLEGES.includes(value) && <option value={value}>{value}</option>}
      {COLLEGES.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  );
}
