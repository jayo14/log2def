'use client';

import { useEffect, useRef, useState } from 'react';
import { STEPS } from './content';
import { StepVisual } from './Mockups';

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const items = Array.from(listRef.current?.children ?? []);
    const observer = new IntersectionObserver(
      () => {
        // The last step to cross mid-screen, so fast scrolling never leaves a stale panel.
        const middle = window.innerHeight / 2;
        const passed = items.filter((item) => item.getBoundingClientRect().top <= middle).length;
        setActive(Math.max(0, passed - 1));
      },
      { rootMargin: '-50% 0px -50% 0px' }
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="lp-how">
      <div className="lp-panel" aria-hidden="true">
        {STEPS.map((step, i) => (
          <div key={step.title} className={i === active ? 'lp-pane lp-on' : 'lp-pane'}>
            <StepVisual index={i} />
          </div>
        ))}
        <small>Illustrative example</small>
      </div>
      <ol className="lp-steps" ref={listRef}>
        {STEPS.map((step, i) => (
          <li key={step.title} className={i === active ? 'lp-on' : undefined}>
            <span className="lp-num">{i + 1}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
            <div className="lp-inline" aria-hidden="true">
              <StepVisual index={i} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
