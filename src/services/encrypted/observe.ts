import { isUnlocked, liveQuery } from '../../vault';
import type { Observe } from '../types';

type Result<T> = { data: T } | { error: unknown };

/** Runs `query` again whenever a table it read changes. Empty while locked. */
export function observeRows<T>(query: () => Promise<T[]>): Observe<T[]> {
  return (onData, onError) => {
    // The error travels as a value, so that every failure reaches onError:
    // liveQuery drops some of them.
    const subscription = liveQuery(async (): Promise<Result<T[]>> => {
      try {
        return { data: isUnlocked() ? await query() : [] };
      } catch (error) {
        return { error };
      }
    }).subscribe((result) => ('data' in result ? onData(result.data) : onError(result.error)));
    return () => subscription.unsubscribe();
  };
}

/** Decrypts what it can: one damaged row must not hide all the others. */
export function readable<E, T>(rows: E[], decrypt: (row: E) => T): T[] {
  return rows.flatMap((row) => {
    try {
      return [decrypt(row)];
    } catch {
      return [];
    }
  });
}
