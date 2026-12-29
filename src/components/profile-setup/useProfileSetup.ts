import { useState } from 'react';
import { useDateFormat } from '../../contexts/DateFormatContext';
import { useProfile } from '../../hooks/useProfile';
import type { DateFormatStyle } from '../../lib/dateFormat';
import { logger } from '../../lib/logger';

export type SetupStep = 'welcome' | 'birth-year' | 'cycle-length' | 'period-length' | 'week-start' | 'last-period';

export interface SetupData {
  birthYear?: number;
  averageCycleLength?: number;
  averagePeriodLength?: number;
  weekStartsOn: 0 | 1;
  dateFormat?: DateFormatStyle;
  lastPeriodStart?: number;
}

const steps: SetupStep[] = ['welcome', 'birth-year', 'cycle-length', 'period-length', 'week-start', 'last-period'];

/** Wizard state for first-run profile setup: current step, answers and submission. */
export function useProfileSetup(onComplete: () => void) {
  const { createProfile } = useProfile();
  const { dateFormat, setDateFormat } = useDateFormat();
  const [currentStep, setCurrentStep] = useState<SetupStep>('welcome');
  const [setupData, setSetupData] = useState<SetupData>({
    weekStartsOn: 1,
    averageCycleLength: 28,
    averagePeriodLength: 5,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const currentStepIndex = steps.indexOf(currentStep);
  const progress = ((currentStepIndex + 1) / steps.length) * 100;

  const goNext = () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      setCurrentStep(steps[nextIndex]);
    }
  };

  const goBack = () => {
    setError(undefined);
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStep(steps[prevIndex]);
    }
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
