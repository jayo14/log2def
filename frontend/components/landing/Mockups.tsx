// Illustrative product UI. Decorative: the text beside each one says the same thing.

export function ReviewCard() {
  return (
    <div className="lp-float lp-review">
      <div className="lp-row">
        <b>Week 3, page 4</b>
        <span className="lp-chip">1 to check</span>
      </div>
      <p className="lp-hand">
        Terminated cables on the <mark>patch p[?]</mark> and tested each one.
      </p>
      <div className="lp-fix">
        <span>patch panel</span>
        <i>Confirm</i>
      </div>
    </div>
  );
}

export function ReportSheet({ heading, text }: { heading: string; text: string }) {
  return (
    <div className="lp-sheet">
      <p className="lp-sheet-title">{heading}</p>
      <p>{text}</p>
      <span className="lp-line" />
      <span className="lp-line" />
      <span className="lp-line lp-short" />
    </div>
  );
}

function Capture() {
  return (
    <div className="lp-pages">
      {[
        ['Page 3', 'Mon: toured the server room. Tue: labelled ports.', ''],
        ['Page 4', 'Wed: terminated cables. Thu: mounted the switch.', ''],
        ['Page 5', 'Fri: wrote up the cable test results.', 'Blurry, retake'],
      ].map(([name, text, flag]) => (
        <div key={name} className={flag ? 'lp-page lp-blur' : 'lp-page'}>
          <p className="lp-hand">{text}</p>
          <span>{flag || name}</span>
        </div>
      ))}
    </div>
  );
}

function Details() {
  return (
    <div className="lp-float lp-details">
      {[
        ['Training started', '3 March', 'From logbook'],
        ['Department', 'Computer Science', 'From logbook'],
        ['Your unit', 'Network operations', 'You added'],
      ].map(([label, value, source]) => (
        <div key={label}>
          <small>{label}</small>
          <b>{value}</b>
          <span className={source === 'You added' ? 'lp-chip' : 'lp-chip lp-quiet'}>{source}</span>
        </div>
      ))}
    </div>
  );
}

function Download() {
  return (
    <div className="lp-export">
      <ReportSheet
        heading="3.2 Activities Performed"
        text="In the third week, I terminated network cables on the patch panel, tested each one, and mounted a new switch in the rack."
      />
      <div className="lp-files">
        <span>Word</span>
        <span>PDF</span>
      </div>
    </div>
  );
}

const VISUALS = [Capture, ReviewCard, Details, Download];

export function StepVisual({ index }: { index: number }) {
  const Visual = VISUALS[index];
  return <Visual />;
}
