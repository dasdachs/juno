import { useState, useEffect, useCallback } from 'react';
import { liveQuery } from 'dexie';
import { differenceInCalendarDays } from 'date-fns';
import { db } from '../lib/db';
import {
  encryptCycleData,
  decryptCycleData,
  isUnlocked,
  toCycleTombstone,
} from '../lib/crypto';
import type { CycleData } from '../lib/types';
import { startOfDay } from '../lib/predictions';
import { insertIndependentCycle } from '../lib/periodHistory';

interface UseCyclesReturn {
  cycles: CycleData[];
  currentCycle: CycleData | null;
  isLoading: boolean;
  error: Error | null;
  startNewCycle: (date: number) => Promise<CycleData>;
  endPeriod: (date: number) => Promise<void>;
  updateCycle: (id: string, data: Partial<CycleData>) => Promise<void>;
  deleteCycle: (id: string) => Promise<void>;
  getCycle: (id: string) => Promise<CycleData | null>;
  refresh: () => Promise<void>;
}

export function useCycles(): UseCyclesReturn {
  const [cycles, setCycles] = useState<CycleData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const loadCycles = useCallback(async () => {
    if (!isUnlocked()) {
      setCycles([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Start dates exist only inside the ciphertext; order after decryption.
      const encryptedCycles = await db.cycles.toArray();
      const decryptedCycles = encryptedCycles
        .map((encrypted) => {
          try {
            return decryptCycleData(encrypted);
          } catch {
            // Skip cycles that can't be decrypted
            return null;
          }
        })
        .filter((cycle): cycle is CycleData => cycle !== null && !cycle.deletedAt)
        .sort((a, b) => a.startDate - b.startDate);

      // Backdating can place a logged cycle before an independently numbered
      // one. Keep display numbers increasing without overwriting imported data.
      if (decryptedCycles.some(cycle => cycle.derived?.start)) {
        for (let i = 1; i < decryptedCycles.length; i++) {
          const cycle = decryptedCycles[i];
          cycle.cycleNumber = Math.max(cycle.cycleNumber, decryptedCycles[i - 1].cycleNumber + 1);
        }
      }
      setCycles(decryptedCycles);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load cycles'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // A period saved in another hook instance must update cycle predictions too.
    const subscription = liveQuery(loadCycles).subscribe();
    return () => subscription.unsubscribe();
  }, [loadCycles]);

  const currentCycle = cycles.length > 0 ? cycles[cycles.length - 1] : null;

  const startNewCycle = useCallback(
    async (date: number): Promise<CycleData> => {
      if (!isUnlocked()) {
        throw new Error('Vault is locked');
      }

      const newCycle = await db.transaction('rw', db.records, db.cycles, () => insertIndependentCycle(date));
      await loadCycles();
      return newCycle;
    },
    [loadCycles]
  );

  const endPeriod = useCallback(
    async (date: number): Promise<void> => {
      if (!isUnlocked()) {
        throw new Error('Vault is locked');
      }

      if (!currentCycle) {
        throw new Error('No active cycle');
      }

      const normalizedDate = startOfDay(date);
      const periodLength = differenceInCalendarDays(normalizedDate, currentCycle.startDate) + 1;

      const updatedCycle: CycleData = {
        ...currentCycle,
        periodEndDate: normalizedDate,
        periodLength,
      };

      const encrypted = encryptCycleData(updatedCycle);
      await db.cycles.put(encrypted);

      await loadCycles();
    },
    [currentCycle, loadCycles]
  );

  const updateCycle = useCallback(
    async (id: string, data: Partial<CycleData>): Promise<void> => {
      if (!isUnlocked()) {
        throw new Error('Vault is locked');
      }

      const existingEncrypted = await db.cycles.get(id);
      if (!existingEncrypted) {
        throw new Error('Cycle not found');
      }

      const existing = decryptCycleData(existingEncrypted);
      const updated: CycleData = { ...existing, ...data };

      const encrypted = encryptCycleData(updated);
      await db.cycles.put(encrypted);

      await loadCycles();
    },
    [loadCycles]
  );

  const deleteCycle = useCallback(
    async (id: string): Promise<void> => {
      if (!isUnlocked()) {
        throw new Error('Vault is locked');
      }

      // Keep a content-free tombstone so a later backup merge or sync cannot
      // bring the deleted cycle back.
      await db.cycles.put(encryptCycleData(toCycleTombstone(id, Date.now())));
      await loadCycles();
    },
    [loadCycles]
  );

  const getCycle = useCallback(async (id: string): Promise<CycleData | null> => {
    if (!isUnlocked()) {
      return null;
    }

    const encrypted = await db.cycles.get(id);
    if (!encrypted) {
      return null;
    }

    return decryptCycleData(encrypted);
  }, []);

  return {
    cycles,
    currentCycle,
    isLoading,
    error,
    startNewCycle,
    endPeriod,
    updateCycle,
    deleteCycle,
    getCycle,
    refresh: loadCycles,
  };
}
