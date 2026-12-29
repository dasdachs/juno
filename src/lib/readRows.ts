import { isUnlocked } from '../vault';

/** Decrypts what it can and counts the damaged rows it had to skip. */
export function readRows<E, T>(rows: E[], decrypt: (row: E) => T): { items: T[]; unreadable: number } {
  let unreadable = 0;
  const items = rows.flatMap((row) => {
    try {
      return [decrypt(row)];
    } catch (error) {
      // A locked vault is not a damaged row
      if (!isUnlocked()) throw error;
      unreadable++;
      return [];
    }
  });
  return { items, unreadable };
}
