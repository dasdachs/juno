import { useState } from 'react';
import { CenteredSheet, IconButton } from '../ui';
import { FLOW_INTENSITY_LABELS, type FlowIntensity } from '../../lib/types';

const FLOW_SCALE: FlowIntensity[] = ['spotting', 'light', 'medium', 'heavy', 'very_heavy'];

export function CalendarLegend() {
  const [isOpen, setOpen] = useState(false);

  return (
    <>
      <div className="calendar-legend" aria-label="Calendar key">
        <span className="legend-item"><span className="swatch-period" aria-hidden="true" />Period</span>
        <span className="legend-item"><span className="swatch-predicted" aria-hidden="true" />Estimate</span>
        <span className="legend-item"><span className="dot check-in-dot" aria-hidden="true" />Check-in</span>
        <IconButton icon="help_outline" label="About the calendar markers" onClick={() => setOpen(true)} />
      </div>
      <CenteredSheet isOpen={isOpen} title="A guide to your days" onClose={() => setOpen(false)}>
        <div className="stack calendar-guide">
          <p><strong>Filled circles</strong> are periods you have logged. The shade reflects your flow.</p>
          <div className="flow-guide">
            {FLOW_SCALE.map(intensity => (
              <span key={intensity}>
                <span className={`flow-sample flow-${intensity}`} aria-hidden="true" />
                {FLOW_INTENSITY_LABELS[intensity]}
              </span>
            ))}
          </div>
          <p><strong>Dashed circles</strong> are estimated period days, not confirmed dates. Cycles can vary.</p>
          <p><strong>A small dot</strong> means you logged a mood, symptom, intimacy or note, or that a cycle start was entered there. Open the day to see it.</p>
          <p><strong>An outer ring</strong> marks today. It stays visible alongside a period or estimate.</p>
          <p className="supporting">Using a keyboard? Tab to the days, then use the arrow keys to move and Enter to open a day.</p>
        </div>
      </CenteredSheet>
    </>
  );
}
