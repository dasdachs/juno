import { useMemo } from 'react';
import { useServices } from '../services/ServicesContext';
import { useObserved } from './useObserved';

export function useCycles() {
  const { data: cycles, isLoading, error } = useObserved(useServices().cycles);
  const failure = useMemo(() => {
    if (error === null) return null;
    return error instanceof Error ? error : new Error('Failed to load cycles');
  }, [error]);

  return { cycles, currentCycle: cycles.length > 0 ? cycles[cycles.length - 1] : null, isLoading, error: failure };
}
