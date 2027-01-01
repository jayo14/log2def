'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { CHAPTERS } from './content';
import { ReportSheet } from './Mockups';

export function ChapterTabs() {
  // Chapter three is the student's own work, so it opens first.
  const [active, setActive] = useState(2);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent) => {
    const last = CHAPTERS.length - 1;
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="lp-chapters">
      <div className="lp-tabs" role="tablist" aria-label="Report chapters" onKeyDown={onKeyDown}>
        {CHAPTERS.map((item, i) => (
          <button
            key={item.tab}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`chapter-tab-${i}`}
            aria-controls={`chapter-panel-${i}`}
            aria-selected={i === active}
            aria-label={`Chapter ${item.tab}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
          >
            {item.tab}
          </button>
        ))}
      </div>
      {/* Every chapter is rendered, so crawlers that do not run scripts can read them all. */}
      {CHAPTERS.map((chapter, i) => (
        <div
          key={chapter.tab}
          className="lp-swap"
          role="tabpanel"
          id={`chapter-panel-${i}`}
          aria-labelledby={`chapter-tab-${i}`}
          tabIndex={0}
          hidden={i !== active}
        >
          <h3>{chapter.title}</h3>
          <ul>
            {chapter.sections.map((section) => (
              <li key={section}>{section}</li>
            ))}
          </ul>
          <ReportSheet {...chapter.sample} />
        </div>
      ))}
      <small>Illustrative example</small>
    </div>
  );
}
