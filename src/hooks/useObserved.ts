import { useEffect, useState } from 'react';
import type { Observe } from '../services/types';

const NONE: never[] = [];

/** A live list from a service. Loading lasts only until the first answer. */
export function useObserved<T>(source: { observe: Observe<T[]> }) {
  const [data, setData] = useState<T[] | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(
    () =>
      source.observe((next) => {
        setData(next);
        setError(null);
      }, setError),
    [source]
  );

  return { data: data ?? NONE, isLoading: data === null && error === null, error };
}
