'use client';

import { useEffect } from 'react';
import { useFeatureFlags } from '@/lib/feature-flags';

/** Shown only when the backend has defence preparation switched on. */
export function DefenceSection() {
  const enabled = useFeatureFlags((state) => state.flags.defence_preparation);
  const fetchFlags = useFeatureFlags((state) => state.fetchFlags);

  useEffect(() => {
    fetchFlags();
  }, [fetchFlags]);

  if (!enabled) return null;

  return (
    <section className="lp-wrap lp-section" id="defence">
      <h2>Practise your defence.</h2>
      <p className="lp-lede">
        Answer questions about your tasks, tools and challenges, drawn from your own report.
      </p>
    </section>
  );
}
