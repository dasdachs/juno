import { useState } from 'react';

export type SetupStep = 'welcome' | 'birth-year' | 'cycle-length' | 'period-length' | 'week-start' | 'last-period';

const steps: SetupStep[] = ['welcome', 'birth-year', 'cycle-length', 'period-length', 'week-start', 'last-period'];

/** Where the setup wizard is, and how far along. */
export function useSetupSteps() {
  const [index, setIndex] = useState(0);

  return {
    currentStep: steps[index],
    progress: ((index + 1) / steps.length) * 100,
    goNext: () => setIndex(Math.min(index + 1, steps.length - 1)),
    goPrevious: () => setIndex(Math.max(index - 1, 0)),
  };
}
