import { useCallback, useMemo } from 'react';
import { useServices } from '../services/ServicesContext';
import { isSameDay } from '../lib/predictions';
import type { RecordType } from '../lib/types';
import { useObserved } from './useObserved';

export function useRecords({ type }: { type?: RecordType } = {}) {
  const { data, isLoading, error } = useObserved(useServices().records);
  const records = useMemo(
    () => (type ? data.filter((record) => record.type === type) : data),
    [data, type]
  );
  const getRecordsByDate = useCallback(
    (date: number) => records.filter((record) => isSameDay(record.data.date, date)),
    [records]
  );

  let message: string | null = null;
  if (error !== null) message = error instanceof Error ? error.message : 'Failed to load records';

  return { records, isLoading, error: message, getRecordsByDate };
}
