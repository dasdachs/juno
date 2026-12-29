import { useState } from 'react';
import { useDateFormat } from '../../contexts/DateFormatContext';
import { useProfile } from '../../hooks/useProfile';
import type { DateFormatStyle } from '../../lib/dateFormat';
import { logger } from '../../lib/logger';
import { useSetupSteps, type SetupStep } from './useSetupSteps';

export type { SetupStep };

export interface SetupData {
  birthYear?: number;
  averageCycleLength?: number;
  averagePeriodLength?: number;
  weekStartsOn: 0 | 1;
  dateFormat?: DateFormatStyle;
  lastPeriodStart?: number;
}

/** Wizard state for first-run profile setup: current step, answers and submission. */
export function useProfileSetup(onComplete: () => void) {
  const { createProfile } = useProfile();
  const { dateFormat, setDateFormat } = useDateFormat();
  const { currentStep, progress, goNext, goPrevious } = useSetupSteps();
  const [setupData, setSetupData] = useState<SetupData>({
    weekStartsOn: 1,
    averageCycleLength: 28,
    averagePeriodLength: 5,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const goBack = () => {
    setError(undefined);
    goPrevious();
  };

  const handleComplete = async (lastPeriodStart: number | undefined) => {
    setIsSubmitting(true);
    setError(undefined);
    if (lastPeriodStart === undefined) {
      setSetupData(data => ({ ...data, lastPeriodStart: undefined }));
    }
    try {
      if (setupData.dateFormat) {
        await setDateFormat(setupData.dateFormat);
      }
      await createProfile({
        birthYear: setupData.birthYear,
        averageCycleLength: setupData.averageCycleLength,
        averagePeriodLength: setupData.averagePeriodLength,
        weekStartsOn: setupData.weekStartsOn,
      }, lastPeriodStart);
    } catch (error) {
      logger.error('Failed to complete setup:', error);
      setError("We couldn't save your setup. Please try again.");
      return;
    } finally {
      setIsSubmitting(false);
    }
    onComplete();
  };

  return {
    currentStep, setupData, setSetupData, isSubmitting, error, progress, goNext, goBack, handleComplete,
    dateFormat: setupData.dateFormat ?? dateFormat,
  };
}
